const ui=require('./room-ui.cjs');
const {chromium}=require('playwright');
const assert=require('node:assert/strict'),fs=require('node:fs');
const {once}=require('node:events'),{WebSocket}=require('ws');
const server=require('./first-seat.cjs');
const errors=[],extra=[];
const run=(p,s)=>p.evaluate(s=>window.qa(s),s);
const wait=(p,s)=>p.waitForFunction(s=>window.qa(s),s,{timeout:20000});
(async()=>{
 server.listen(0,'127.0.0.1');await once(server,'listening');
 const url='http://127.0.0.1:'+server.address().port;
 const browser=await chromium.launch({channel:'msedge',args:['--enable-unsafe-swiftshader',
   '--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream',
   '--disable-background-timer-throttling','--disable-renderer-backgrounding']});
 try{
   const pages=await Promise.all([1,2,3].map(async(_,index)=>{
     const p=await browser.newPage({viewport:{width:800,height:540}});
     p.on('pageerror',e=>{errors.push(e.message);console.error(e)});
     await p.addInitScript(()=>{
       const connect=AudioNode.prototype.connect;
       AudioNode.prototype.connect=function(...args){
         if(this instanceof AudioWorkletNode){
           window.meter=this.context.createAnalyser();connect.call(this,meter);
           const post=this.port.postMessage.bind(this.port);
           window.talkers=new Set();
           this.port.postMessage=(data,...rest)=>{
             if(data.id)talkers.add(data.id);
             return post(data,...rest)
           }
         }
         return connect.apply(this,args)
       };
       window.heard=()=>{
         const samples=new Float32Array(meter.fftSize);
         meter.getFloatTimeDomainData(samples);return samples.some(v=>Math.abs(v)>.001);
       };
     });
     await p.route('**/game.js',route=>route.fulfill({contentType:'text/javascript',
       body:fs.readFileSync(require.resolve('../src/game.js'),'utf8').replace('warm().then(', 'window.qa=s=>eval(s);warm().then(')}));
     await p.goto(url);await p.waitForFunction(()=>window.ready);await ui.profile(p,'球员'+index);await p.click('#online');return p;
   }));
   const [a,b,c]=pages;
   await a.click('#create');await a.waitForSelector('#invite:visible');
   const code=await a.textContent('#invite');
   for(const p of [b,c]){
     await p.fill('#code',code);await p.click('#join');if(p===b)await ui.start(a,b);await wait(p,"screen==='game'");
   }
   await wait(c,"spectator.active && document.querySelectorAll('.courtTag').length===2");
   await c.keyboard.down('e');await wait(c,'camera.position.y>5.5');await c.keyboard.up('e');
   await c.keyboard.press('r');await wait(c,'camera.position.y===5.2');
   if(process.env.WHEEL_SHOT)await c.screenshot({path:process.env.WHEEL_SHOT});
   await c.keyboard.press('Escape');await wait(c,"screen==='watchMenu'");
   await run(c,"net.send('pause');net.send('next',{points:3});net.send('state',{data:Array(31).fill(30)})");
   await c.click('#resume');await wait(a,"screen==='game'&&clock<11.9");
   assert(await run(a,'attack&&ai.x<1&&score[0]===0'));
   await a.keyboard.press('Escape');await wait(c,"$('#target').textContent==='场上暂停'");
   await a.click('#resume');await b.click('#resume');await wait(a,"screen==='game'");
   console.log('Free camera, spectator isolation and two-player pause OK');
   for(const p of pages){await wait(p,'!!window.meter');await p.keyboard.press('v')}
   await Promise.all(pages.map(p=>wait(p,'talkers.size===2&&heard()')));
   await c.keyboard.press('m');await wait(c,'!heard()');
   await c.keyboard.press('m');await wait(c,'heard()');
   console.log('Three simultaneous mics, spectator mute and unmute OK');
   await a.keyboard.press('Escape');await wait(b,"screen==='pause'");
   for(let i=4;i<=6;i++){
     const ws=new WebSocket(url.replace('http','ws')+'/match');
     extra.push(ws);await once(ws,'open');
     const snapshot=new Promise(resolve=>ws.on('message',(raw,binary)=>{
       if(binary)return;
       const m=JSON.parse(raw);
       if(m.type==='watch')resolve(m)
     }));
     ws.send(JSON.stringify({type:'join',code,name:'席位'+i}));
     const m=await snapshot;
     assert(m.paused&&m.states.every(data=>data?.length===31));
     await wait(c,'net.room.ids.length==='+i);
   }
   await a.click('#resume');await b.click('#resume');await wait(a,"screen==='game'");
   console.log('Mid-pause join with both snapshots OK');
   // Advance possessions through the real server. Seat 2 wins 12-0.
   for(let k=0;k<4;k++){
     await wait(a,'attack&&score[1]==='+k*3);
     await run(a,"net.send('next',{points:0})");
     await wait(b,'attack&&score[0]==='+k*3);
     await run(b,"net.send('next',{points:3})");
   }
   await wait(c,"screen==='room'");await ui.start(b,c);
   await wait(c,"!spectator.active&&!attack&&net.room.ids.join()==='2,3,4,5,6,1'");
   await wait(a,"spectator.active&&net.room.mics.length===3");
   await wait(b,'attack&&score[0]===0&&score[1]===0');
   // Seat 1 retains the court on the following win.
   for(let k=0;k<4;k++){
     await wait(b,'attack&&score[0]==='+k*3);
     await run(b,"net.send('next',{points:3})");
     if(k<3){
       await wait(c,'attack&&score[1]==='+(k+1)*3);
       await run(c,"net.send('next',{points:0})");
     }
   }
   await wait(c,"screen==='room'&&net.room.ids.join()==='2,4,5,6,1,3'");
   assert.equal(await c.isVisible('#readyUp'),false);
   await b.click('#readyUp');
   await wait(b,"net.room.members[0].ready");
   extra[0].send(JSON.stringify({type:'ready',phase:'room',on:true,turn:await run(b,'net.room.turn')}));
   await b.click('[data-face="0"]');
   extra[0].send(JSON.stringify({type:'coin',face:1,turn:await run(b,'net.room.turn')}));
   await wait(c,"spectator.active&&screen==='game'");
   console.log('Consecutive win retains seat and cycles FIFO OK');
   for(const ws of extra)ws.send(JSON.stringify({type:'leave'}));
   await wait(a,"screen==='room'&&net.room.ids.join()==='2,1,3'");
   await ui.start(b,a);
   await wait(c,"spectator.active");
   await b.keyboard.press('Escape');await b.click('#back');await b.click('#quit');
   await wait(a,"screen==='room'&&net.room.ids.join()==='1,3'");
   await ui.start(a,c);await wait(a,'attack&&net.room.mics.length===2');
   await b.waitForSelector('#menu:visible');
   await b.click('#online');await b.fill('#code',code);await b.click('#join');
   await wait(b,'spectator.active');await b.keyboard.press('Escape');
   await b.click('#back');await b.click('#quit');await b.waitForSelector('#menu:visible');
   await wait(a,"screen==='game'&&net.room.ids.length===2");
   assert.deepEqual(errors,[]);
   console.log('6-person FIFO rotation, losing host spectates, disconnect and promotion OK');
 }finally{for(const ws of extra)ws.terminate();await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>server.close());
