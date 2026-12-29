'use strict';
// The server draw is live. Pin only the second CPU matchup so we always
// exercise entering on defense, even when the real draws favor seat one.
const {chromium}=require('playwright'),fs=require('node:fs'),assert=require('node:assert/strict');
const server=require('../server.cjs'),{once}=require('node:events');
const run=(p,s)=>p.evaluate(s=>window.qa(s),s);
const wait=(p,s)=>p.waitForFunction(s=>window.qa(s),s);
const shot=(p,name)=>p.screenshot({path:'shots/opening/'+name+'.jpg',quality:94});
const errors=[];
(async()=>{
 fs.mkdirSync('shots/opening',{recursive:true});
 server.listen(0,'127.0.0.1');await once(server,'listening');
 const browser=await chromium.launch({channel:'msedge',args:['--enable-unsafe-swiftshader','--disable-background-timer-throttling','--disable-renderer-backgrounding']});
 try{
   const make=async(name,i)=>{
     const p=await browser.newPage({viewport:{width:i?960:1360,height:i?600:765}});
     p.setDefaultTimeout(22000);
     p.on('pageerror',e=>{errors.push(e.message);console.error(e)});
     p.on('response',r=>{if(r.status()>=400)errors.push(r.url())});
     p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
     await p.route('**/game.js',r=>r.fulfill({contentType:'text/javascript',body:fs.readFileSync(require.resolve('../src/game.js'),'utf8').replace('warm().then(', 'window.qa=s=>eval(s);warm().then(')}));
     if(!i)await p.route('**/opening.js',r=>r.fulfill({contentType:'text/javascript',
       body:fs.readFileSync(require.resolve('../src/opening.js'),'utf8').replace('()=>Math.floor(Math.random()*2)','()=>window.cpuDraws?.shift()??Math.floor(Math.random()*2)')}));
     await p.addInitScript(()=>localStorage.setItem('rimshift.court','baita'));
     await p.goto('http://127.0.0.1:'+server.address().port);
     await p.fill('#username',name);await p.click('#avatars label:nth-of-type('+(1+i*2)+')');await p.click('#saveProfile');
     return p
   };
   const a=await make('白塔少年',0);
   await a.click('#play');await a.waitForSelector('#coinStage:visible');
   await a.waitForTimeout(300);await shot(a,'cpu');
   await a.click('[data-face="0"]');await a.waitForSelector('#courtStage:visible');await a.waitForTimeout(420);
   assert.equal(await a.locator('#courtConfirm').isDisabled(),true);
   for(let i=0;i<28;i++){
     await a.click('[data-spot="'+i+'"]');
     assert.equal(await a.getAttribute('[data-spot="'+i+'"]','data-mark'),'both')
   }
   await shot(a,'solo');await a.keyboard.press('Escape');await a.waitForSelector('#menu:visible');
   await a.evaluate(()=>{window.cpuDraws=[0,0]});
   await a.click('#play');await require('./room-ui.cjs').solo(a,1);
   const human=await a.locator('.ocourt').getAttribute('data-role')==='attack';
   assert.equal(human,false);
   await require('./room-ui.cjs').half(a,9);
   assert.deepEqual(await run(a,'[coast.spot,coast.practice.home.label,attack]'),[9,'05 场 · 南篮',human]);
   await wait(a,"clock<11.75 && !attack && mode==='live' && rival.root.visible");
   assert.equal(await a.textContent('#possession'),'防守');
   await shot(a,'cpu-attack');
   console.log('CPU first possession, HUD and south basket verified');
   await a.keyboard.press('p');await a.click('#back');
   const [b,v]=await Promise.all([make('鹤鸣',1),make('云端观众',2)]);
   await a.click('#online');await a.click('#create');await a.waitForSelector('#invite:visible');
   for(const p of [b,v]){
     await p.click('#online');await p.fill('#code',await a.textContent('#invite'));await p.click('#join');await p.waitForSelector('#club:visible')
   }
   const players=[a,b,v];
   const start=async()=>{await a.click('#readyUp');await b.click('#readyUp');await a.waitForSelector('[data-face="1"]:visible')};
   await start();await a.click('#openingExit');await b.waitForSelector('#club:visible');
   await start();
   await a.waitForSelector('.oc-timer:visible');
   await a.waitForTimeout(550);await shot(a,'coin');
   await a.click('[data-face="1"]');await wait(b,'net.room.faces[0]===1');
   const count=await a.textContent('.oc-timer');
   await a.waitForTimeout(1250);assert.notEqual(await a.textContent('.oc-timer'),count);
   await wait(a,"net.room.phase==='flip'");
   await wait(b,"net.room.phase==='flip'");assert.deepEqual(await run(b,'net.room.faces'),[1,0]);
   assert(await run(a,'net.room.faces[net.room.owner]===net.room.landed'));
   await a.waitForSelector('.oc-landed');await a.waitForTimeout(400);await shot(a,'opposite');
   await a.waitForSelector('#courtStage:visible');await a.click('#openingExit');
   await b.waitForSelector('#club:visible');await start();
   await a.click('[data-face="1"]');await wait(b,"net.room.faces[0]===1");
   assert(await b.isEnabled('[data-face="1"]'));
   assert(await run(b,'net.room.remaining>0&&net.room.remaining<=10000'));
   assert(await v.isHidden('[data-face="0"]'));
   await b.click('[data-face="1"]');
   await wait(a,"net.room.phase==='flip'");
   const winner=await run(a,'net.room.owner');
   assert.deepEqual(await run(a,'net.room.faces'),[1,1]);assert([0,1].includes(winner));
   await a.waitForTimeout(760);await shot(a,'toss');
   await a.waitForSelector('.oc-landed');await a.waitForTimeout(325);await shot(a,'landed');
   for(const p of players)await p.waitForSelector('#courtStage:visible');
   await players[winner].click('[data-spot="4"]');await players[1-winner].click('[data-spot="2"]');
   await a.waitForSelector('[data-spot="2"][data-mark=defense]');await a.waitForSelector('[data-spot="4"][data-mark=attack]');
   assert(await a.isDisabled('#courtConfirm'));assert(await v.isDisabled('[data-spot="2"]'));await a.waitForTimeout(430);
   await shot(a,'vote');await shot(v,'watch');
   await players[1-winner].click('[data-spot="4"]');await a.click('#courtConfirm');
   await wait(b,'net.room.members[0].ready');await shot(a,'agreed');
   await b.click('[data-spot="5"]');await wait(a,'!net.room.members[0].ready');
   await a.click('[data-spot="5"]');
   await Promise.all([a,b].map(p=>p.click('#courtConfirm')));
   for(const [i,p] of players.entries()){
     await wait(p,"screen==='game'");
     assert.deepEqual(await run(p,'[coast.spot,coast.practice.home.label,spectator.active]'),[5,'03 场 · 南篮',i===2]);
     if(i<2)assert.equal(await run(p,'attack'),winner===i)
   }
   await a.waitForTimeout(600);await shot(a,'game');
   assert.deepEqual(errors,[]);console.log('28 picks, cancellation, coin, spectator, mismatch, change after confirmation, 03 south and winner OK',winner)
 }finally{await browser.close()}
})().catch(e=>{console.error(e,errors);process.exitCode=1}).finally(()=>server.close());
