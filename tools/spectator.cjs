'use strict';
const {chromium}=require('playwright'),assert=require('node:assert/strict'),fs=require('node:fs');
const {once}=require('node:events'),{WebSocket}=require('ws');
const server=require('./first-seat.cjs'),ui=require('./room-ui.cjs'),sockets=[],errors=[];
const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms));
async function seat(type,name,code){
 const ws=new WebSocket('ws://127.0.0.1:'+server.address().port+'/match');
 sockets.push(ws);
 ws.on('message',raw=>{
   const m=JSON.parse(raw);if(m.type==='roster'&&m.phase==='coin'&&m.faces[sockets.indexOf(ws)]==null)ws.send(JSON.stringify({type:'coin',turn:m.turn,face:sockets.indexOf(ws)}));if(m.type==='ticket')ws.code=m.code;
   if(m.type==='roster'||m.type==='round')ws.turn=m.turn;
 });
 ws.emitGame=(type,payload)=>ws.send(JSON.stringify({type,turn:ws.turn,...payload}));
 await once(ws,'open');ws.emitGame(type,{name,code});
 for(let i=0;i<100&&ws.turn==null;i++)await sleep(10);
 assert(ws.code);return ws
}
function frame(x,z,yaw){
 const data=Array(31).fill(0);
 Object.assign(data,{0:x,1:z,7:10,8:-1,11:.5,12:1,30:yaw});return data
}
(async()=>{
 server.listen(0,'127.0.0.1');await once(server,'listening');
 const browser=await chromium.launch({channel:'msedge',args:['--enable-unsafe-swiftshader']});
 try{
 const a=await seat('create','落日'),b=await seat('join','海风',a.code);
 for(const s of sockets)s.emitGame('ready',{on:true,phase:'room'});
 const p=await browser.newPage({viewport:{width:1280,height:720}});
 p.on('pageerror',e=>{errors.push(e.message);console.error(e)});
 await p.route('**/game.js',r=>r.fulfill({contentType:'text/javascript',body:fs.readFileSync(require.resolve('../src/game.js'),'utf8').replace('warm().then(', 'window.qa=s=>eval(s);warm().then(')}));
 await p.goto('http://127.0.0.1:'+server.address().port);await p.waitForFunction(()=>window.ready);
 await ui.profile(p,'场边');await p.click('#online');await p.fill('#code',a.code);await p.click('#join');
 await p.waitForSelector('#watchHud:visible');
 const wait=text=>p.waitForFunction(text=>!watchCall.hidden&&watchCall.textContent.includes(text),text,{timeout:5000});
 const shot=async name=>{if(process.env.WATCH_SHOTS)await p.screenshot({path:'shots/watch-'+name+'.jpg'})};
 const test=await p.evaluate(()=>{
   const d=Array(31).fill(0);d[11]=.9;d[30]=3.1;d[13]=1;
   const tr=watchTrack(d,null,85),n=d.slice();
   Object.assign(n,{0:4,11:.1,14:6,19:1,20:3,30:-3.1});tr.push(n,null,100);
   return tr.sample(50).data
 });
 assert(test[0]===2&&test[14]===3&&test[19]===0&&test[20]===0&&Math.abs(test[30]-Math.PI)<.001&&test[11]<.01);
 const h=frame(0,7.11,0),d=frame(.18,4.7,Math.PI);
 const send=(motion=[0,0,0,0,0])=>a.emitGame('state',{data:h,motion});
 b.emitGame('state',{data:d});send();await sleep(400);await shot('start');
 assert.equal(await p.textContent('#watchHud b'),'转播跟拍');
 await p.keyboard.press('f');await p.waitForFunction(()=>document.querySelector('#watchHud b').textContent==='自由观战');
 await p.keyboard.press('f');await p.waitForFunction(()=>document.querySelector('#watchHud b').textContent==='转播跟拍');
 send([0,.48,0,0,0]);await wait('假动作');
 send([0,0,.3,0,0]);await wait('后撤步');
 h[10]=.36;h[3]=-4;
 await sleep(800);
 for(let i=0;i<12;i++){h[1]-=.15;send();await sleep(30)}
 assert(await p.evaluate(()=>window.qa("scene.getObjectByName('Kinetic brushwork').visible")));
 await shot('dash');
 Object.assign(h,{3:0,8:.68,9:1,10:0,13:1,14:0,15:2.6,16:5,17:.1});
 for(let i=0;i<13;i++){h[15]+=.14;h[16]-=.22;h[17]+=.03;h[18]=h[17]/.73;send([0,0,0,3,0]);await sleep(30)}
 await wait('三分出手');await shot('shot');
 Object.assign(h,{15:3.04,16:0,19:1,20:3,21:1});
 send();await wait('命中  +3');assert.equal(await p.textContent('#you'),'03');
 assert(await p.isVisible('#ink'));await shot('goal');
 a.emitGame('next',{points:3});await p.waitForFunction(()=>document.querySelector('#target').textContent.includes('海风'));
 const other=frame(0,3,0);Object.assign(other,{13:1,15:2.5,16:2.6,17:.15,19:5,21:1,23:2.5,24:2.6});
 a.emitGame('state',{data:frame(.2,2,Math.PI)});b.emitGame('state',{data:other});
 await wait('落日　封盖');await shot('block');
 b.emitGame('next',{points:0});await p.waitForFunction(()=>document.querySelector('#target').textContent.includes('落日'));
 const steal=frame(0,5,0);Object.assign(steal,{19:7,21:.6});
 b.emitGame('state',{data:d});a.emitGame('state',{data:steal});await wait('海风　切球抢断');
 assert.equal(await p.textContent('#you'),'03');assert.deepEqual(errors,[]);
 console.log('Spectator interpolation, camera, action cues, trails, score, block, steal and turn cleanup OK');
 }finally{for(const s of sockets)s.terminate();await browser.close();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
