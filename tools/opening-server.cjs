'use strict';
const assert=require('node:assert/strict'),{once}=require('node:events'),{WebSocket}=require('ws');
const server=require('../server.cjs'),sockets=[];
const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));
async function until(check,label){
 for(let n=0;n<1200;n++){if(check())return;await sleep(10)}
 throw Error('Timed out: '+label)
}
async function seat(request){
 const ws=new WebSocket('ws://127.0.0.1:'+server.address().port+'/match');
 sockets.push(ws);
 ws.on('message',raw=>{const m=JSON.parse(raw);ws[m.type]=m});
 ws.act=(type,values={})=>ws.send(JSON.stringify({type,turn:ws.roster?.turn,...values}));
 await once(ws,'open');ws.send(JSON.stringify(request));
 await until(()=>ws.roster,'seat');
 return ws
}
(async()=>{
 server.listen(0,'127.0.0.1');await once(server,'listening');
 try{
   const a=await seat({type:'create',name:'A',court:'baita'});
   const code=a.ticket.code;
   let b=await seat({type:'join',name:'B',code});
   const v=await seat({type:'join',name:'V',code});
   const all=check=>[a,b,v].every(ws=>check(ws.roster));
   const phase=name=>until(()=>all(r=>r.phase===name),name);
   const ready=(ws,phase='pick')=>ws.act('ready',{phase,on:true});
   async function expire(one,disconnect){
     const x=await seat({type:'create',name:'X',court:'bay'});
     let y=await seat({type:'join',name:'Y',code:x.ticket.code});
     ready(x,'room');ready(y,'room');
     await until(()=>x.roster.phase==='coin'&&y.roster.phase==='coin','choice countdown');
     assert(x.roster.remaining>9500&&x.roster.remaining<=10000);
     if(one){
       y.act('coin',{face:0});await until(()=>x.roster.faces[1]===0,'one choice')
     }
     if(disconnect){
       y.terminate();await until(()=>x.roster.remaining===0,'expired offline');
       assert.equal(x.roster.phase,'coin');assert.deepEqual(x.roster.faces,[null,0]);
       y=await seat({...y.ticket,type:'rejoin'})
     }
     await until(()=>x.roster.phase==='flip'&&y.roster.phase==='flip','auto selection');
     const {faces,owner,landed}=x.roster;
     if(one)assert.deepEqual(faces,[1,0]);
     assert.deepEqual(faces.slice().sort(),[0,1]);assert.equal(faces[owner],landed);
     x.act('cancel');await until(()=>y.roster.phase==='room','cancel');
     assert(!y.roster.remaining)
   }
   const deadlines=Promise.all([expire(false,false),expire(true,false),expire(true,true)]);
   ready(a,'room');ready(b,'room');await phase('coin');
   v.act('coin',{face:1});b.act('coin',{face:42});
   a.act('coin',{face:0});await until(()=>all(r=>r.faces[0]===0),'claim');
   b.act('coin',{face:0});
   await phase('flip');
   const {landed,owner}=a.roster;
   assert(all(r=>r.faces.join()==='0,0'&&r.owner===owner&&r.landed===landed));
   assert([0,1].includes(owner)&&[0,1].includes(landed));
   assert(a.roster.remaining>3800&&a.roster.remaining<=4000);
   b.terminate();await until(()=>!a.roster.members[1].online,'flip disconnect');
   b=await seat({...b.ticket,type:'rejoin'});
   assert.equal(b.roster.landed,landed);assert.equal(b.roster.phase,'flip');
   assert(b.roster.remaining<a.roster.remaining+1);
   assert(!b.watch&&!v.watch);
   await phase('pick');
   assert(all(r=>r.owner===owner&&r.remaining===0));
   v.act('pick',{spot:12});a.act('pick',{spot:28});b.act('pick',{spot:-2});
   a.act('pick',{spot:27});b.act('pick',{spot:26});
   await until(()=>all(r=>r.picks.join()==='27,26'),'simultaneous selections');
   ready(a);ready(b);b.act('pick',{spot:-1});
   await until(()=>all(r=>r.picks[1]===-1),'wildcard');
   ready(a);await until(()=>all(r=>r.members[0].ready),'first confirmation');
   const stale=b.roster.turn;
   a.act('pick',{spot:24});
   await until(()=>all(r=>r.picks[0]===24),'change');
   assert(all(r=>!r.members[0].ready));
   b.act('ready',{phase:'pick',on:true,turn:stale});
   b.terminate();await until(()=>!a.roster.members[1].online,'pick disconnect');
   b=await seat({...b.ticket,type:'rejoin'});
   await phase('pick');assert.deepEqual(b.roster.picks,[24,-1]);
   assert.equal(b.roster.owner,owner);
   ready(a);ready(b);
   await until(()=>a.round&&b.round&&v.watch,'kickoff');
   assert(all(r=>r.phase==='live'&&r.spot===24));
   assert.equal(a.round.attack,owner===0);assert.equal(b.round.attack,owner===1);
   assert.equal(v.watch.owner,owner);
   await deadlines;
   console.log('Same side, 10s autofill, expired offline choice, reconnect during flip and pick, consensus, spectator and kickoff passed');
 }finally{for(const ws of sockets)ws.terminate();server.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
