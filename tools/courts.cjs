// Exercise real file launches, map persistence, mid-game swaps, a visiting
// player with different preferences, and a late observer in a running match.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),{pathToFileURL}=require('node:url');
const server=require('../server.cjs'),ui=require('./room-ui.cjs');
const errors=[];
const roomMap=process.argv[2]==='baita'?'baita':'vale';
(async()=>{
 fs.mkdirSync('shots',{recursive:true});
 const b=await chromium.launch({channel:'msedge',args:['--enable-unsafe-swiftshader','--disable-renderer-backgrounding']});
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 try{
   const url='http://127.0.0.1:'+server.address().port;
   async function player(name,offline=false){
     const p=await b.newPage({viewport:offline?{width:1360,height:765}:{width:920,height:590}});
     p.on('pageerror',e=>errors.push(e.message));
     p.on('console',e=>{if(e.type()==='error')errors.push(e.text())});
     p.on('response',r=>{if(r.status()>=400)errors.push(r.url())});
     await p.route('**/game.js',r=>r.fulfill({contentType:'text/javascript',body:fs.readFileSync(require.resolve('../src/game.js'),'utf8').replace('warm().then(', 'window.qa=s=>eval(s);warm().then(')}));
     await p.goto(offline?pathToFileURL(path.resolve('index.html')).href:url);
     await ui.profile(p,name);
     return p
   }
   const run=(p,s)=>p.evaluate(s=>window.qa(s),s);
   async function check(p,id){
     await p.waitForFunction(id=>document.body.dataset.court===id,id);
     await run(p,'coast.ready');
     assert.deepEqual(await run(p,'scene.children.filter(o=>o.name.startsWith("Court / ")).map(o=>o.name)'),['Court / '+id]);
     assert(await run(p,'coast.sky.parent.parent===scene&&scene.fog===coast.sky.parent.fog'))
   }
   async function select(p,button,id){
     await p.click(button);await p.click('#mapSelect [data-court='+id+']');
     await p.waitForSelector('#mapSelect',{state:'hidden'});await check(p,id)
   }
   async function light(p,button,value){
     await p.click(button);await p.click('#campusTime [data-light='+value+']');
     await p.waitForSelector('#mapSelect',{state:'hidden'});await check(p,'baita');
     assert.equal(await run(p,'coast.dusk'),value==='dusk');
     assert.equal(await p.getAttribute('#campusTime [aria-pressed=true]','data-light'),value);
   }
   const p=await player('绿茵',true);
   await check(p,'bay');await p.click('#chooseMap');await p.waitForTimeout(300);
   await p.screenshot({path:'shots/courts.jpg',quality:94});
   await p.keyboard.press('Escape');await check(p,'bay');
   await select(p,'#chooseMap','vale');await p.reload();await p.waitForFunction(()=>window.ready);
   await check(p,'vale');
   await p.click('#play');await require('./room-ui.cjs').solo(p);await p.waitForTimeout(660);await p.keyboard.press('p');
   const state='JSON.stringify([score,me,ai,clock,energy,attack,mode])',before=await run(p,state);
   await select(p,'#swapCourt','bay');await select(p,'#swapCourt','baita');await select(p,'#swapCourt','vale');
   assert.equal(await run(p,state),before);await p.click('#resume');await p.waitForSelector('#hud:visible');
   await p.keyboard.press('p');await p.click('#back');
   await p.click('#practice');await p.keyboard.press('p');await select(p,'#swapCourt','baita');await p.click('#back');
   await p.reload();await p.waitForFunction(()=>window.ready);await check(p,'baita');
   await p.click('#play');await require('./room-ui.cjs').solo(p);await ui.half(p,22);const solo=await run(p,'coast.spot');assert.equal(solo,22);
   await p.keyboard.press('p');await p.click('#back');
   await p.click('#practice');const drill=await run(p,'coast.spot');assert(drill>=0&&drill<28&&drill!==solo);
   await p.keyboard.press('p');
   const beforeLight=await run(p,state);
   await light(p,'#swapCourt','dusk');
   assert.equal(await run(p,state),beforeLight);
   assert.equal(await run(p,'coast.spot'),drill);
   await select(p,'#swapCourt','bay');assert.equal(await run(p,'coast.dusk'),false);
   await select(p,'#swapCourt','baita');assert.equal(await run(p,'coast.dusk'),true);
   assert.equal(await run(p,'coast.spot'),drill);
   await p.click('#back');await p.reload();await p.waitForFunction(()=>window.ready);
   assert.equal(await run(p,'coast.dusk'),true);await light(p,'#chooseMap','day');
   await select(p,'#chooseMap','bay');
   await p.setViewportSize({width:980,height:600});
   for(let i=0;i<3;i++){await select(p,'#chooseMap','vale');await select(p,'#chooseMap','bay')}
   await p.close();console.log('File, reload, escape, repeated swaps and live match state OK');
   const [host,guest,watch]=await Promise.all(['小麦','薄雾','远山'].map(n=>player(n)));
   await host.click('#online');
   if(roomMap==='baita')await light(host,'#lobbyCourt','dusk');
   else await select(host,'#lobbyCourt',roomMap);
   await host.click('#create');
   await host.waitForSelector('#invite:visible');
   async function join(p){
     await p.click('#online');await p.fill('#code',await host.textContent('#invite'));await p.click('#join');
     await check(p,roomMap);assert.equal(await p.evaluate(()=>localStorage.getItem('rimshift.court')),null)
     assert.equal(await run(p,'coast.dusk'),roomMap==='baita');
     assert.equal(await p.evaluate(()=>localStorage.getItem('rimshift.baita.dusk')),null);
   }
   await join(guest);await guest.waitForSelector('#club:visible');
   await ui.start(host,guest);await join(watch);await watch.waitForSelector('#watchHud:visible');
   if(roomMap==='baita'){
     const activeSpot=await run(watch,'coast.spot');
     await watch.reload();await watch.waitForSelector('#watchHud:visible');
     assert.equal(await run(watch,'coast.dusk'),true);assert.equal(await run(watch,'coast.spot'),activeSpot);
   }
   await watch.keyboard.press('p');await watch.waitForSelector('#back:visible');
   assert(await watch.isHidden('#swapCourt'));await watch.click('#back');await watch.click('#quit');
   await check(watch,'bay');assert.equal(await run(watch,'coast.dusk'),false);await guest.keyboard.press('p');
   await host.waitForSelector('#back:visible');assert(await host.isHidden('#swapCourt'));
   await guest.click('#back');await guest.click('#quit');await check(guest,'bay');
   await host.waitForSelector('#club:visible');await host.click('#quitRoom');await host.click('#quit');
   await check(host,roomMap);assert.deepEqual(errors,[]);
   console.log('Room map, joining during play, spectator, pause, offline preferences and assets OK')
 }finally{await b.close();server.close()}
})().catch(err=>{console.error(err,errors.slice(0,4));process.exitCode=1});
