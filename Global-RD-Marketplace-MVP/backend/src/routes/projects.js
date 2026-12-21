const router = require('express').Router();
const { pool, redis } = require('../config/db');
const { auth } = require('../middleware/auth');
const { logActivity } = require('../utils/activity');

router.get('/', async (req, res) => {
  try {
    const cached = await redis.get('projects:all');
    if (cached) return res.json({ projects: JSON.parse(cached), cached: true });
  } catch {}
  const { rows } = await pool.query(`SELECT p.*, u.name AS owner_name,
    (SELECT COUNT(*) FROM bids b WHERE b.project_id=p.id) AS bid_count
    FROM projects p JOIN users u ON u.id=p.owner_id ORDER BY p.created_at DESC LIMIT 100`);
  try { await redis.set('projects:all', JSON.stringify(rows), 'EX', 30); } catch {}
  res.json({ projects: rows, cached: false });
});
router.post('/', auth, async (req, res) => {
  const { title, description, category, budget } = req.body;
  if (!title || !description) return res.status(400).json({ message: 'Title and description are required' });
  const { rows } = await pool.query(
    'INSERT INTO projects(owner_id,title,description,category,budget) VALUES($1,$2,$3,$4,$5) RETURNING *',
    [req.user.id, title.trim(), description.trim(), category || 'Software', Math.max(0, Number(budget) || 0)]);
  try { await redis.del('projects:all'); } catch {}
  await logActivity(req.user.id, 'project_created', `Created project: ${title}`);
  res.status(201).json({ project: rows[0] });
});
router.get('/:id', async (req, res) => {
  const { rows } = await pool.query(`SELECT p.*,u.name AS owner_name FROM projects p JOIN users u ON u.id=p.owner_id WHERE p.id=$1`, [req.params.id]);
  if (!rows[0]) return res.status(404).json({ message: 'Project not found' });
  const bids = await pool.query('SELECT b.id,b.amount,b.proposal,b.status,b.created_at,u.id AS bidder_id,u.name AS bidder_name FROM bids b JOIN users u ON u.id=b.bidder_id WHERE b.project_id=$1 ORDER BY b.created_at DESC', [req.params.id]);
  const milestones = await pool.query('SELECT * FROM milestones WHERE project_id=$1 ORDER BY id', [req.params.id]);
  res.json({ project: rows[0], bids: bids.rows, milestones: milestones.rows });
});
router.post('/:id/bids', auth, async (req, res) => {
  const { amount, proposal } = req.body;
  if (!amount || Number(amount) <= 0 || !proposal) return res.status(400).json({ message: 'Valid amount and proposal required' });
  try {
    const p = await pool.query('SELECT owner_id,status FROM projects WHERE id=$1', [req.params.id]);
    if (!p.rows[0] || p.rows[0].status !== 'open') return res.status(404).json({ message: 'Open project not found' });
    if (p.rows[0].owner_id === req.user.id) return res.status(400).json({ message: 'You cannot bid on your own project' });
    const { rows } = await pool.query('INSERT INTO bids(project_id,bidder_id,amount,proposal) VALUES($1,$2,$3,$4) RETURNING *', [req.params.id, req.user.id, amount, proposal]);
    try { await redis.del('projects:all'); } catch {}
    res.status(201).json({ bid: rows[0] });
  } catch (e) { res.status(e.code === '23505' ? 409 : 500).json({ message: e.code === '23505' ? 'You already submitted a bid' : 'Could not submit bid' }); }
});
router.post('/:id/bids/:bidId/accept', auth, async (req, res) => {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const p = await client.query('SELECT * FROM projects WHERE id=$1 FOR UPDATE', [req.params.id]);
    if (!p.rows[0] || p.rows[0].owner_id !== req.user.id) throw new Error('Only project owner can accept a bid');
    const b = await client.query('SELECT * FROM bids WHERE id=$1 AND project_id=$2', [req.params.bidId, req.params.id]);
    if (!b.rows[0]) throw new Error('Bid not found');
    await client.query("UPDATE bids SET status=CASE WHEN id=$1 THEN 'accepted' ELSE 'rejected' END WHERE project_id=$2", [req.params.bidId, req.params.id]);
    await client.query("UPDATE projects SET status='in_progress' WHERE id=$1", [req.params.id]);
    await client.query('COMMIT');
    try { await redis.del('projects:all'); } catch {}
    res.json({ message: 'Bid accepted. Escrow can now be simulated through milestones.' });
  } catch (e) { await client.query('ROLLBACK'); res.status(400).json({ message: e.message }); }
  finally { client.release(); }
});
router.post('/:id/milestones', auth, async (req, res) => {
  const p = await pool.query('SELECT owner_id,status FROM projects WHERE id=$1', [req.params.id]);
  if (!p.rows[0] || p.rows[0].owner_id !== req.user.id) return res.status(403).json({ message: 'Only project owner can add milestones' });
  const { title, description, amount } = req.body;
  if (!title) return res.status(400).json({ message: 'Milestone title required' });
  const { rows } = await pool.query('INSERT INTO milestones(project_id,title,description,amount) VALUES($1,$2,$3,$4) RETURNING *', [req.params.id,title,description || '',Math.max(0,Number(amount)||0)]);
  res.status(201).json({ milestone: rows[0] });
});
router.patch('/:id/milestones/:milestoneId', auth, async (req, res) => {
  const p = await pool.query('SELECT owner_id FROM projects WHERE id=$1', [req.params.id]);
  const m = await pool.query('SELECT * FROM milestones WHERE id=$1 AND project_id=$2', [req.params.milestoneId,req.params.id]);
  if (!p.rows[0] || !m.rows[0] || (p.rows[0].owner_id !== req.user.id && req.user.role !== 'admin')) return res.status(403).json({ message: 'Not allowed' });
  const status = req.body.status;
  if (!['pending','submitted','approved','released'].includes(status)) return res.status(400).json({ message: 'Invalid milestone status' });
  const { rows } = await pool.query('UPDATE milestones SET status=$1 WHERE id=$2 RETURNING *', [status,req.params.milestoneId]);
  res.json({ milestone: rows[0] });
});
module.exports = router;
