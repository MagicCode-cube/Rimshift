'use strict';
const assert=require('node:assert/strict'),{once}=require('node:events'),{WebSocket}=require('ws');
process.env.RIMSHIFT_GRACE_MS='600';
const server=require('../server.cjs');
const sockets=[];
const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));
async function until(check,label){
 for(let n=0;n<180;n++){if(check())return;await sleep(5)}
 throw Error('Timed out: '+label);
}
async function connect(m){
 const ws=new WebSocket('ws://127.0.0.1:'+server.address().port+'/match');
 sockets.push(ws);
 ws.on('message',(data,binary)=>{
   if(binary)return;
   const msg=JSON.parse(data);ws[msg.type+'Msg']=msg;
   if(msg.type==='round'||msg.type==='watch'||msg.type==='roster')ws.turn=msg.turn;
 });
 ws.emitGame=(type,payload={})=>ws.send(JSON.stringify({type,turn:ws.turn,...payload}));
 await once(ws,'open');ws.send(JSON.stringify(m));
 await until(()=>ws.rosterMsg||ws.errorMsg||ws.busyMsg,'join');
 return ws;
}
const ids=p=>p.rosterMsg.members.map(m=>m.id);
const ready=p=>p.emitGame('ready',{phase:'room',on:true});
(async()=>{
 server.listen(0,'127.0.0.1');await once(server,'listening');
 try{
 const a=await connect({type:'create',name:'A'}),code=a.ticketMsg.code;
 const join=name=>connect({type:'join',name,code});
 const recover=p=>connect({...p.ticketMsg,type:'rejoin'});
 assert.match((await join('a')).errorMsg.message,/同名/);
 assert((await join('  ')).errorMsg);
 const seats=[a,await join('B'),await join('C'),await join('D'),await join('E'),await join('F')];
 for(let game=0;game<12;game++){
   const [first,second,viewer]=seats;
   const turn=first.turn;
   assert.deepEqual(ids(first),seats.map(p=>p.rosterMsg.self));
   ready(viewer);ready(first);
   second.emitGame('ready',{phase:'room',on:true,turn:turn-1});
   await until(()=>first.rosterMsg.members[0].ready,'first ready');
   assert.equal(first.rosterMsg.phase,'room');
   assert(!first.rosterMsg.members[2].ready);
   ready(second);
   await until(()=>seats.every(p=>p.turn===turn+1),'start');
   let winner=game%2;
   for(let n=0;n<7+winner;n++){
     seats[n%2].emitGame('next',{points:n%2===winner?3:0});
     await until(()=>seats.every(p=>p.turn===turn+n+2),'possession');
   }
   seats.push(...seats.splice(1-winner,1));
   assert(seats.every(p=>p.rosterMsg.phase==='room'&&p.rosterMsg.members.every(m=>!m.ready)));
 }
 console.log('12 consecutive six-seat rounds, alternating winners, spectator and stale readiness rejected');
 let [x,y,z]=seats;
 ready(x);ready(y);await until(()=>z.rosterMsg.phase==='live','playing');
 const current=x.turn;
 assert((await recover(x)).busyMsg);assert.equal(x.rosterMsg.phase,'live');
 z.terminate();await until(()=>!x.rosterMsg.members[2].online,'spectator offline');
 const restored=await recover(z);
 assert.equal(restored.rosterMsg.self,z.rosterMsg.self);
 assert.equal(x.turn,current);assert.equal(x.rosterMsg.phase,'live');
 x.emitGame('pause');await until(()=>y.rosterMsg.phase==='paused','pause');
 y.terminate();await until(()=>x.rosterMsg.continuing,'wait for player');
 ready(x);
 await until(()=>ids(x).length===5,'grace expiry');
 assert.equal(ids(x)[1],restored.rosterMsg.self);
 assert(!x.rosterMsg.members[0].ready);
 assert((await recover(y)).errorMsg);
 x.emitGame('yield');await until(()=>ids(x).at(-1)===x.rosterMsg.self,'yield');
 console.log('Spectator recovery, paused disconnect, expired ticket, promotion and yield OK');
 const alone=await connect({type:'create',name:'Solo'});
 alone.terminate();await sleep(800);
 assert((await recover(alone)).errorMsg);
 console.log('Last seat expires, empty room reclaimed OK');
 }finally{for(const p of sockets)p.terminate();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
