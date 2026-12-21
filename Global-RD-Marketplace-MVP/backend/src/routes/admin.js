const router=require('express').Router();
const {pool}=require('../config/db');
const {auth,allow}=require('../middleware/auth');
router.get('/stats',auth,allow('admin'),async(req,res)=>{
 const [users,projects,bids,squads]=await Promise.all([
  pool.query('SELECT COUNT(*)::int AS count FROM users'),
  pool.query('SELECT COUNT(*)::int AS count FROM projects'),
  pool.query('SELECT COUNT(*)::int AS count FROM bids'),
  pool.query('SELECT COUNT(*)::int AS count FROM squads')
 ]);
 res.json({users:users.rows[0].count,projects:projects.rows[0].count,bids:bids.rows[0].count,squads:squads.rows[0].count});
});
module.exports=router;
