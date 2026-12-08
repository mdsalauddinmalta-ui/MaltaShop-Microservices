const express = require('express');
const {Pool} = require('pg');
const {connect, StringCodec} = require('nats');
const db = new Pool({connectionString: process.env.DATABASE_URL});
const sc = StringCodec();
const app = express(); app.use(express.json());
const sleep = ms => new Promise(r=>setTimeout(r,ms));
async function start(){
 const nc = await connect({servers:process.env.NATS_URL,waitOnFirstConnect:true,maxReconnectAttempts:-1});
 const js = nc.jetstream(); const jsm = await nc.jetstreamManager();
 try {await jsm.streams.info('ORDERS');} catch(e){try{await jsm.streams.add({name:'ORDERS',subjects:['orders.created']});}catch(e){await jsm.streams.info('ORDERS');}}
 await db.query('CREATE TABLE IF NOT EXISTS orders (id text PRIMARY KEY, sku text NOT NULL, correlation text NOT NULL, sent boolean DEFAULT false)');
 app.get('/health',async(req,res)=>{try{await db.query('SELECT 1');res.sendStatus(200);}catch(e){res.sendStatus(503);}});
 app.post('/orders',async(req,res)=>{try{
 const {id,sku}=req.body; if(typeof id!=='string'||!id||typeof sku!=='string'||!sku)return res.sendStatus(400);
 const correlation=req.get('x-correlation-id')||id;
 await db.query('INSERT INTO orders(id,sku,correlation) VALUES($1,$2,$3) ON CONFLICT DO NOTHING',[id,sku,correlation]);
 const {rows:[row]}=await db.query('SELECT * FROM orders WHERE id=$1',[id]);
 if(row.sku!==sku)return res.sendStatus(409);
 res.status(202).json({id,status:'PENDING',correlation:row.correlation});
 }catch(e){res.sendStatus(503);}});
 app.listen(3000);
 while(true){try{const {rows}=await db.query('SELECT * FROM orders WHERE NOT sent');for(const row of rows){await js.publish('orders.created',sc.encode(JSON.stringify(row)),{msgID:row.id});await db.query('UPDATE orders SET sent=true WHERE id=$1',[row.id]);console.log(JSON.stringify({event:'published',id:row.id,correlation:row.correlation}));}}catch(e){console.error(e.message);}await sleep(1000);}
}
start().catch(e=>{console.error(e);process.exit(1);});
