const router = require('express').Router();
const { pool } = require('../config/db');
const { auth } = require('../middleware/auth');
const Message = require('../models/Message');

router.get('/', auth, async (req,res) => {
 const { rows } = await pool.query(`SELECT s.*,u.name AS owner_name, COUNT(sm.user_id)::int AS member_count,
 EXISTS(SELECT 1 FROM squad_members x WHERE x.squad_id=s.id AND x.user_id=$1) AS joined
 FROM squads s JOIN users u ON u.id=s.owner_id LEFT JOIN squad_members sm ON sm.squad_id=s.id
 GROUP BY s.id,u.name ORDER BY s.created_at DESC`,[req.user.id]);
 res.json({ squads: rows });
});
router.post('/', auth, async (req,res) => {
 const { name,description }=req.body;
 if(!name) return res.status(400).json({message:'Squad name required'});
 const client=await pool.connect();
 try {
  await client.query('BEGIN');
  const s=await client.query('INSERT INTO squads(name,description,owner_id) VALUES($1,$2,$3) RETURNING *',[name,description||'',req.user.id]);
  await client.query('INSERT INTO squad_members(squad_id,user_id) VALUES($1,$2)',[s.rows[0].id,req.user.id]);
  await client.query('COMMIT'); res.status(201).json({squad:s.rows[0]});
 } catch(e){await client.query('ROLLBACK');res.status(500).json({message:'Could not create squad'});} finally{client.release();}
});
router.post('/:id/join', auth, async (req,res) => {
 try { await pool.query('INSERT INTO squad_members(squad_id,user_id) VALUES($1,$2) ON CONFLICT DO NOTHING',[req.params.id,req.user.id]); res.json({message:'Joined squad'}); }
 catch {res.status(404).json({message:'Squad not found'});}
});
router.get('/:id/messages', auth, async (req,res) => {
 const member=await pool.query('SELECT 1 FROM squad_members WHERE squad_id=$1 AND user_id=$2',[req.params.id,req.user.id]);
 if(!member.rowCount) return res.status(403).json({message:'Join this squad to view chat'});
 const messages=await Message.find({squadId:Number(req.params.id)}).sort({createdAt:1}).limit(100).lean();
 res.json({messages});
});
module.exports=router;
