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
 await db.query('CREATE TABLE IF NOT EXISTS requests (id text PRIMARY KEY, sku text NOT NULL, correlation text NOT NULL)');
 try{await jsm.consumers.info('ORDERS','inventory');}catch(e){await jsm.consumers.add('ORDERS',{durable_name:'inventory',ack_policy:'explicit'});}
 const consumer=await js.consumers.get('ORDERS','inventory');
 app.get('/health',async(req,res)=>{try{await db.query('SELECT 1');res.sendStatus(200);}catch(e){res.sendStatus(503);}});
 app.get('/requests/:id',async(req,res)=>{try{const {rows}=await db.query('SELECT * FROM requests WHERE id=$1',[req.params.id]);if(!rows.length)return res.sendStatus(404);res.json(rows[0]);}catch(e){res.sendStatus(503);}});
 app.listen(3000);
 const messages=await consumer.consume();
 for await(const msg of messages){try{const row=JSON.parse(sc.decode(msg.data));await db.query('INSERT INTO requests VALUES($1,$2,$3) ON CONFLICT DO NOTHING',[row.id,row.sku,row.correlation]);console.log(JSON.stringify({event:'consumed',id:row.id,correlation:row.correlation}));msg.ack();}catch(e){console.error(e.message);msg.nak(5000);}}
}
start().catch(e=>{console.error(e);process.exit(1);});
