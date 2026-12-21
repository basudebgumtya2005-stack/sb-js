const router = require('express').Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { pool } = require('../config/db');
const { auth } = require('../middleware/auth');

router.post('/register', async (req, res) => {
  try {
    const { name, email, password, role = 'buyer' } = req.body;
    if (!name || !email || !password || password.length < 8) return res.status(400).json({ message: 'Name, email and password (8+ characters) are required' });
    if (!['buyer','seller','researcher'].includes(role)) return res.status(400).json({ message: 'Invalid role' });
    const hash = await bcrypt.hash(password, 12);
    const { rows } = await pool.query('INSERT INTO users(name,email,password_hash,role) VALUES($1,$2,$3,$4) RETURNING id,name,email,role,bio,skills', [name.trim(), email.toLowerCase().trim(), hash, role]);
    const user = rows[0], token = jwt.sign({ id: user.id, role: user.role, name: user.name }, process.env.JWT_SECRET, { expiresIn: '7d' });
    res.status(201).json({ user, token });
  } catch (e) { res.status(e.code === '23505' ? 409 : 500).json({ message: e.code === '23505' ? 'Email already registered' : 'Registration failed' }); }
});
router.post('/login', async (req, res) => {
  const { email, password } = req.body;
  const { rows } = await pool.query('SELECT * FROM users WHERE email=$1', [(email || '').toLowerCase().trim()]);
  if (!rows[0] || !(await bcrypt.compare(password || '', rows[0].password_hash))) return res.status(401).json({ message: 'Invalid email or password' });
  const u = rows[0], user = { id: u.id, name: u.name, email: u.email, role: u.role, bio: u.bio, skills: u.skills };
  const token = jwt.sign({ id: u.id, role: u.role, name: u.name }, process.env.JWT_SECRET, { expiresIn: '7d' });
  res.json({ user, token });
});
router.get('/me', auth, async (req, res) => {
  const { rows } = await pool.query('SELECT id,name,email,role,bio,skills,created_at FROM users WHERE id=$1', [req.user.id]);
  res.json({ user: rows[0] });
});
module.exports = router;
