const ui=require('./room-ui.cjs');
const {chromium}=require(process.env.PW_PATH||'playwright');
const assert=require('node:assert/strict'),server=require('./first-seat.cjs');
const errors=[];
const court=process.argv[2]==='baita'?'baita':process.env.NET_JITTER?'vale':'bay';
(async()=>{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const browser=await chromium.launch({channel:'msedge',args:['--enable-unsafe-swiftshader','--disable-background-timer-throttling','--disable-renderer-backgrounding']});
 try{
 const pages=await Promise.all([0,1].map(async(_,index)=>{
   const p=await browser.newPage({viewport:{width:800,height:540}});
   p.on('pageerror',e=>{console.error(e);errors.push(e.message)});
   await p.route('**/game.js',route=>route.fulfill({contentType:'text/javascript',body:require('node:fs').readFileSync(require.resolve('../src/game.js'),'utf8').replace('warm().then(', 'window.qa=s=>eval(s);warm().then(')}));
   if(process.env.NET_JITTER){
     // Simulate variable uplink delay while preserving TCP ordering. No
     // interception of voice, connection setup or the room protocol.
     await p.addInitScript(()=>{
       const send=WebSocket.prototype.send;
       let prev=0,k=0;window.stateStats={count:0,size:0};
       WebSocket.prototype.send=function(data){
         if(typeof data!=='string')return send.call(this,data);
         const m=JSON.parse(data);
         if(m.type!=='state')return send.call(this,data);
         stateStats.count++;stateStats.size+=data.length;
         const now=performance.now();
         const delivery=prev=Math.max(prev,now+23+((k++*17)%19)+(k%13===0?35:0));
         setTimeout(()=>{if(this.readyState===1)send.call(this,data)},delivery-now)
       }
     })
   }
   await p.goto('http://127.0.0.1:'+server.address().port);
   await p.waitForFunction(()=>window.ready);
   await ui.profile(p,'球员'+index);
   if(index){await p.click('#editProfile');await p.click('#avatars label:nth-of-type(5)');await p.click('#saveProfile')}
   await p.click('#online');
   return p;
 }));
 const [a,b]=pages,run=(p,s)=>p.evaluate(s=>window.qa(s),s);
 const wait=(p,s)=>p.waitForFunction(s=>window.qa(s),s,{timeout:20000});
 if(court!=='bay'){
   await a.click('#lobbyCourt');await a.click('#mapSelect [data-court='+court+']');
   await a.waitForSelector('#mapSelect',{state:'hidden'});
 }
 await a.click('#create');await a.waitForSelector('#invite:visible');
 await b.fill('#code',await a.textContent('#invite'));await b.click('#join');await b.waitForSelector('#club:visible');await ui.start(a,b);
 await Promise.all([wait(a,"screen==='game'&&attack"),wait(b,"screen==='game'&&!attack")]);
 for(const p of pages)assert.equal(await run(p,'coast.id'),court);
 assert.equal(await run(a,'rival.skin'),4);
 assert.equal(await run(b,'rival.skin'),2);
 await wait(a,"!!document.querySelector('#roomInfo').dataset.ping");
 console.log('joined, remote skins and ping verified');
 await a.evaluate(()=>{
   const samples=window.linkFrames=[];let last;
   function sample(now){
     const live=window.qa("screen==='game'&&net.active");
     if(live&&last&&now>last)samples.push(now-last);
     last=live?now:null;
     if(live||window.qa('net.active'))requestAnimationFrame(sample)
   }
   requestAnimationFrame(sample)
 });
 await b.keyboard.down('KeyD');await wait(a,'ai.x<-.4');await b.keyboard.up('KeyD');
 await run(a,"primary();charge=.68;lift()");
 await wait(b,'air');await wait(b,'score[1]===3');
 await wait(b,'attack');await wait(a,'!attack');
 console.log('shot and switch');
 await a.keyboard.press('Escape');await wait(b,"screen==='pause'");
 await a.click('#resume');await b.click('#resume');await wait(b,"screen==='game'");
 await run(b,'clock=.01');await wait(a,'attack');
 console.log('pause and timeout');
 await run(b,'me.set(0,0,5.75);primary()');
 await wait(a,'aiJump>.18&&aiJump<.59&&dist()<1.46');
 await run(a,'primary();charge=.68;lift()');
 await wait(b,'blocks===1');await wait(b,'attack');
 await run(a,'skill()');await wait(b,'aiGuard>.63');
 await run(b,"keys.add('KeyW');skill();keys.clear()");
 await wait(a,'stops===1');await wait(a,'attack');
 console.log('block and steal');
 await run(b,'me.set(0,0,5.72)');
 await b.keyboard.down('Space');
 await wait(a,'remoteRaised>.85&&heat>.08&&contestStrength()>.65');
 await wait(b,'heat>.04');
 await b.keyboard.up('Space');
 await run(b,'pokeBall()');
 await wait(a,'remoteReach>0||outcome===7');
 // Pin the bounce during the active window so renderer timing cannot choose the outcome.
 await wait(a,'(remoteReach>0&&(beat=.96),outcome===7)');
 await wait(b,'stops===1');
 await wait(b,'attack');
 await run(b,'clock=.01');await wait(a,'attack');
 console.log('hands up, pressure and poke');
 for(let k=0;k<3;k++){
   await wait(a,'attack&&clock<11.8');
   await run(a,'primary();charge=.68;lift()');
   if(k<2){
     await wait(b,'attack');await run(b,'clock=.01');
   }
 }
 await Promise.all(pages.map(p=>wait(p,"screen==='room'")));
 assert.match(await a.textContent('#summary'),/12 : 0/);
 await ui.start(a,b);
 await wait(a,"screen==='game'&&attack&&score[0]===0");
 if(process.env.NET_JITTER)console.log('Simulated uplink delay passed',await a.evaluate(()=>[stateStats,Math.round(stateStats.size/stateStats.count)+' B / state']));
 const perf=await a.evaluate(()=>{
   const d=linkFrames.sort((a,b)=>a-b),p=x=>+d[Math.floor(x*d.length)].toFixed(2);
   return {frames:d.length,median:p(.5),p95:p(.95),p99:p(.99),over33ms:d.filter(t=>t>33.34).length}
 });
 console.log('Online RAF intervals (ms)',perf);
 console.log('victory and replay');
 await run(a,"panel('pause')");await a.click('#back');
 await a.click('#stay');assert(await a.isVisible('#overlay'));
 await a.click('#back');await a.click('#quit');await b.waitForSelector('#club:visible');
 await a.waitForSelector('#menu:visible');
 assert.match(await b.textContent('#summary'),/已离开/);
 await b.click('#quitRoom');await b.click('#quit');await b.click('#practice');await wait(b,'training&&!net.active');
 assert.deepEqual(errors,[]);console.log('disconnect and offline OK');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>server.close());
