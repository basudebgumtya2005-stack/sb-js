require('dotenv').config();
const express=require('express');
const http=require('http');
const cors=require('cors');
const helmet=require('helmet');
const rateLimit=require('express-rate-limit');
const {Server}=require('socket.io');
const jwt=require('jsonwebtoken');
const {connectDatabases,pool,redis}=require('./config/db');
const Message=require('./models/Message');
const authRoutes=require('./routes/auth');
const projectRoutes=require('./routes/projects');
const squadRoutes=require('./routes/squads');
const adminRoutes=require('./routes/admin');
const {auth}=require('./middleware/auth');
const {verifyHmac}=require('./middleware/hmac');

const app=express(),server=http.createServer(app);
const io=new Server(server,{cors:{origin:process.env.CLIENT_ORIGIN||'http://localhost:3000',methods:['GET','POST']}});
app.use(helmet());
app.use(cors({origin:process.env.CLIENT_ORIGIN||'http://localhost:3000'}));
app.use(express.json({limit:'1mb'}));
app.use(rateLimit({windowMs:15*60*1000,max:300,standardHeaders:true,legacyHeaders:false}));
app.get('/api/health',(req,res)=>res.json({status:'ok',service:'Global R&D Marketplace API'}));
app.use('/api/auth',authRoutes);
app.use('/api/projects',projectRoutes);
app.use('/api/squads',squadRoutes);
app.use('/api/admin',adminRoutes);
// Example signed server-to-server endpoint; browser apps must not contain HMAC_SECRET.
app.post('/api/integrity/check',verifyHmac,(req,res)=>res.json({verified:true}));
app.get('/api/activity',auth,async(req,res)=>{
 const Activity=require('./models/Activity');
 const items=await Activity.find({userId:req.user.id}).sort({createdAt:-1}).limit(30).lean();
 res.json({activities:items});
});

io.use((socket,next)=>{
 try {
  const token=socket.handshake.auth?.token;
  if(!token) return next(new Error('Authentication required'));
  socket.user=jwt.verify(token,process.env.JWT_SECRET); next();
 } catch {next(new Error('Invalid token'));}
});
io.on('connection',socket=>{
 socket.on('squad:join',async({squadId})=>{
  const member=await pool.query('SELECT 1 FROM squad_members WHERE squad_id=$1 AND user_id=$2',[squadId,socket.user.id]);
  if(member.rowCount) socket.join(`squad:${squadId}`);
 });
 socket.on('squad:message',async({squadId,text})=>{
  if(typeof text!=='string'||!text.trim()||text.length>2000)return;
  const member=await pool.query('SELECT 1 FROM squad_members WHERE squad_id=$1 AND user_id=$2',[squadId,socket.user.id]);
  if(!member.rowCount)return;
  const msg=await Message.create({squadId:Number(squadId),senderId:socket.user.id,senderName:socket.user.name,text:text.trim()});
  io.to(`squad:${squadId}`).emit('squad:message',msg);
 });
});
const port=process.env.PORT||4000;
connectDatabases().then(()=>server.listen(port,()=>console.log(`API listening on ${port}`)))
.catch(err=>{console.error('Database startup failed:',err.message);process.exit(1);});
