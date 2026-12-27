const {chromium}=require(process.env.PW_PATH||'playwright');
const assert=require('node:assert/strict'),server=require('../server.cjs');
const errors=[];
(async()=>{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const browser=await chromium.launch({channel:'msedge',args:['--enable-unsafe-swiftshader','--disable-background-timer-throttling','--disable-renderer-backgrounding']});
 try{
 const pages=await Promise.all([0,1].map(async()=>{
   const p=await browser.newPage({viewport:{width:800,height:540}});
   p.on('pageerror',e=>{console.error(e);errors.push(e.message)});
   await p.route('**/game.js',route=>route.fulfill({contentType:'text/javascript',body:require('node:fs').readFileSync(require.resolve('../src/game.js'),'utf8').replace('warm().then(', 'window.qa=s=>eval(s);warm().then(')}));
   await p.goto('http://127.0.0.1:'+server.address().port);
   await p.waitForFunction(()=>window.ready);
   await p.click('#online');
   return p;
 }));
 const [a,b]=pages,run=(p,s)=>p.evaluate(s=>window.qa(s),s);
 const wait=(p,s)=>p.waitForFunction(s=>window.qa(s),s,{timeout:20000});
 await a.click('#create');await a.waitForSelector('#invite:visible');
 await b.fill('#code',await a.textContent('#invite'));await b.click('#join');
 await Promise.all([wait(a,"screen==='game'&&attack"),wait(b,"screen==='game'&&!attack")]);
 console.log('joined');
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
 for(let k=0;k<3;k++){
   await wait(a,'attack&&clock<11.8');
   await run(a,'primary();charge=.68;lift()');
   if(k<2){
     await wait(b,'attack');await run(b,'clock=.01');
   }
 }
 await Promise.all(pages.map(p=>wait(p,"screen==='done'")));
 assert.deepEqual(await run(a,'score'),[12,0]);
 assert.deepEqual(await run(b,'score'),[0,12]);
 await a.click('#resume');await b.click('#resume');
 await wait(a,"screen==='game'&&attack&&score[0]===0");
 console.log('victory and replay');
 await run(a,"panel('pause')");await a.click('#back');
 await b.waitForSelector('#lobby:visible');
 assert.match(await b.textContent('#connection'),/已离开/);
 await b.click('#leave');await b.click('#practice');await wait(b,'training&&!net.active');
 assert.deepEqual(errors,[]);console.log('disconnect and offline OK');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>server.close());
