const {chromium}=require('playwright'),assert=require('node:assert/strict'),{once}=require('node:events');
const server=require('./first-seat.cjs'),ui=require('./room-ui.cjs');
const errors=[];
(async()=>{
 server.listen(0,'127.0.0.1');await once(server,'listening');
 const url='http://127.0.0.1:'+server.address().port;
 const browser=await chromium.launch({channel:'msedge',args:['--enable-unsafe-swiftshader','--disable-renderer-backgrounding']});
 try{
 const pages=await Promise.all(['海风','落日'].map(async name=>{
   const p=await browser.newPage({viewport:{width:960,height:640}});
   p.setDefaultTimeout(16000);
   p.on('pageerror',e=>errors.push(e.message));
   await p.addInitScript(()=>{
     const WS=window.WebSocket;
     window.WebSocket=class extends WS{constructor(...args){super(...args);window.connectionSocket=this;this.addEventListener('message',e=>{if(typeof e.data==='string'){const m=JSON.parse(e.data);if(m.type==='round')window.ballTurn=m.turn}})}};
   });
   await p.goto(url);await p.waitForSelector('#profile[open]');
   await p.keyboard.press('Escape');assert(await p.isVisible('#profile'));
   await p.fill('#username','   ');await p.click('#saveProfile');assert(await p.isVisible('#profile'));
   if(name==='海风'&&process.env.PROFILE_SHOT)await p.screenshot({path:process.env.PROFILE_SHOT});
   await ui.profile(p,name);await p.click('#online');return p;
 }));
 const [a,b]=pages;
 await a.click('#create');await a.waitForSelector('#invite:visible');
 const code=await a.textContent('#invite');
 await b.fill('#code',code);await b.click('#join');await b.waitForSelector('#club:visible');
 assert.match(await b.textContent('#members'),/海风.*落日/);
 await b.click('#readyUp');await b.getByText('取消准备',{exact:true}).waitFor();
 await b.click('#readyUp');await b.getByText('准备开赛',{exact:true}).waitFor();
 if(process.env.ROOM_SHOT)await a.screenshot({path:process.env.ROOM_SHOT});
 await ui.start(a,b);
 await a.waitForFunction(()=>document.querySelector('#cpu').nextSibling.textContent==='落日');
 assert.equal(await b.textContent('.playerName'),'落日');
 // Commit one possession, then make the original owner lose transport.
 await a.evaluate(()=>connectionSocket.send(JSON.stringify({type:'next',turn:window.ballTurn,points:2})));
 await b.waitForFunction(()=>document.querySelector('#cpu').textContent==='02');
 await a.context().setOffline(true);await a.evaluate(()=>connectionSocket.close());
 await b.waitForSelector('#club:visible');
 await b.waitForFunction(()=>document.querySelector('#members').textContent.includes('掉线'));
 await a.waitForSelector('#lobby:visible');
 await a.context().setOffline(false);
 await a.waitForSelector('#club:visible');
 assert.equal(await a.textContent('#invite'),code);
 assert.match(await a.textContent('#summary'),/2 : 0/);
 await ui.start(a,b);
 assert.equal(await b.textContent('#possession'),'进攻');
 assert.equal(await a.textContent('#you'),'02');
 console.log('Profile validation, names, cancel-ready, transport loss, score and possession recovery OK');
 await b.reload();await b.waitForSelector('#club:visible');
 assert.equal(await b.textContent('#invite'),code);
 assert.equal(await b.locator('#members strong').count(),2);
 await ui.start(a,b);
 await b.keyboard.press('Escape');await a.waitForSelector('#overlay:visible');
 await a.click('#resume');await a.getByRole('button',{name:'取消准备'}).waitFor();
 await a.click('#resume');await b.click('#resume');await a.getByText('继续比赛',{exact:true}).waitFor();
 await a.click('#resume');await a.waitForSelector('#hud:visible');
 await b.keyboard.press('Escape');await b.click('#back');await b.click('#quit');
 await a.waitForSelector('#club:visible');assert.equal(await a.textContent('#invite'),code);
 await b.click('#online');await b.fill('#code',code);await b.click('#join');await b.waitForSelector('#club:visible');
 await ui.start(a,b);
 assert.deepEqual(errors,[]);console.log('Refresh, pause consent, deliberate exit, same room re-entry OK');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>server.close());

