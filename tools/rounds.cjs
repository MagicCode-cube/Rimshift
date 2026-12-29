'use strict';
const assert=require('node:assert/strict'),{once}=require('node:events'),{WebSocket}=require('ws');
process.env.RIMSHIFT_GRACE_MS='600';
// Deterministic first possession for tie-break fixtures only.
const crypto=require('node:crypto'),draw=crypto.randomInt;
crypto.randomInt=(...args)=>args.length===1&&args[0]===2?0:draw(...args);
const server=require('../server.cjs');
crypto.randomInt=draw;
const timer=global.setTimeout;
global.setTimeout=(fn,ms,...args)=>timer(fn,ms===4000?12:ms,...args);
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
async function open(a,b){
 const both=phase=>[a,b].every(p=>p.rosterMsg.phase===phase);
 await until(()=>both('coin'),'coin');
 a.emitGame('coin',{face:0});b.emitGame('coin',{face:1});
 if(a.rosterMsg.court==='baita'){
   await until(()=>both('pick'),'pick');
   for(const p of [a,b])p.emitGame('pick',{spot:-1});
   await until(()=>[a,b].every(p=>p.rosterMsg.picks.every(v=>v===-1)),'random');
   for(const p of [a,b])p.emitGame('ready',{phase:'pick',on:true})
 }
 await until(()=>both('live')&&[a,b].every(p=>p.turn===p.rosterMsg.turn+1),'start')
}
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
   await open(first,second);
   const initial=first.turn;
   await until(()=>seats.every(p=>p.turn===initial),'start');
   let winner=game%2;
   for(let n=0;n<7+winner;n++){
     seats[n%2].emitGame('next',{points:n%2===winner?3:0});
     await until(()=>seats.every(p=>p.turn===initial+n+1),'possession');
   }
   seats.push(...seats.splice(1-winner,1));
   assert(seats.every(p=>p.rosterMsg.phase==='room'&&p.rosterMsg.members.every(m=>!m.ready)));
 }
 console.log('12 consecutive six-seat rounds, alternating winners, spectator and stale readiness rejected');
 let [x,y,z]=seats;
 ready(x);ready(y);await open(x,y);await until(()=>z.rosterMsg.phase==='live','playing');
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
 // Isolated two-player rooms keep standings tests independent of the queue.
 // Match 2 ties the win count. Score, defensive stops, highlights, then
 // incumbency must break ties in that order.
 async function series(reason){
   const a=await connect({type:'create',name:'Blue',court:'baita'});
   const b=await connect({type:'join',name:'Gold',code:a.ticketMsg.code});
   let lastSpot;
   assert.equal(a.rosterMsg.champion,null);
   async function play(winner,loserPoints,stop,style){
     const [first,second]=ids(a).map(id=>id===a.rosterMsg.self?a:b);
     ready(first);ready(second);
     await open(first,second);
     const spot=first.rosterMsg.spot;
     assert(spot>=0&&spot<=27&&spot!==lastSpot);lastSpot=spot;
     let baskets=0;
     for(let k=0;baskets<4;k++){
       const p=k%2?second:first,turn=p.turn;
       const pts=p===winner?3:loserPoints.shift()||0;
       if(!pts&&stop){
         const data=Array(31).fill(0);data[19]=stop;stop=0;
         p.emitGame('state',{data})
       }
       if(p===winner&&style&&!baskets){
         const data=Array(31).fill(0);
         data[7]=8;p.emitGame('state',{data,motion:[0,.37,.31,0,0]});
         data[7]=7.6;data[10]=.31;p.emitGame('state',{data});
         data[7]=7.1;data[13]=1;p.emitGame('state',{data,motion:[4,0,0,2,0]})
       }
       if(p===winner)baskets++;
       p.emitGame('next',{points:pts});p.emitGame('next',{points:pts});
       await until(()=>a.turn===turn+1&&b.turn===turn+1,'settled once');
       assert.equal(a.rosterMsg.spot,spot)
     }
   }
   await play(a,[3,3,3],0,reason==='defense');
   assert.equal(a.rosterMsg.champion,1);
   await play(b,reason==='points'?[3,3]:[3,3,3],reason==='defense'?6:0,reason==='style');
   assert.equal(a.rosterMsg.champion,reason==='tie'?1:2);
   const stats=a.rosterMsg.members.find(p=>p.id===2);
   assert.equal(stats.wins,1);assert.equal(stats.total,21);
   assert.equal(stats.steals,Number(reason==='defense'));assert.equal(stats.plays,Number(reason==='style'));
   assert.deepEqual(a.rosterMsg.ranking,b.rosterMsg.ranking);
   b.emitGame('leave');await until(()=>ids(a).length===1,'leave');
   assert.equal(a.rosterMsg.champion,1);
   a.emitGame('leave')
 }
 for(const reason of ['points','defense','style','tie'])await series(reason);
 console.log('Site rotation, deduplication, all standings tie breaks and crown transfer OK');
 }finally{global.setTimeout=timer;for(const p of sockets)p.terminate();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
