// Three live clients. Fast-forward completed possessions through the normal
// turn protocol, then exercise actual movement, skill and spectator rendering.
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const fs=require('node:fs'),server=require('./first-seat.cjs'),ui=require('./room-ui.cjs');
const errors=[],run=(p,s)=>p.evaluate(s=>window.qa(s),s);
const wait=(p,s)=>p.waitForFunction(s=>window.qa(s),s,{timeout:12000});
(async()=>{
 const browser=await chromium.launch({channel:'msedge',args:['--enable-unsafe-swiftshader','--disable-background-timer-throttling','--disable-renderer-backgrounding']});
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 try{
   fs.mkdirSync('shots',{recursive:true});
   const pages=await Promise.all(['鹤鸣','风行者','东岸小将'].map(async(name,i)=>{
     const p=await browser.newPage({viewport:{width:1280,height:720}});
     p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
     await p.route('**/game.js',r=>r.fulfill({contentType:'text/javascript',body:fs.readFileSync(require.resolve('../src/game.js'),'utf8').replace('warm().then(','window.qa=s=>eval(s);warm().then(')}));
     await p.addInitScript(()=>localStorage.setItem('rimshift.court','baita'));
     await p.goto('http://127.0.0.1:'+server.address().port);
     await p.fill('#username',name);await p.click('#avatars label:nth-of-type('+(1+i*2)+')');await p.click('#saveProfile');
     await p.click('#online');return p
   }));
   const [a,b,c]=pages;
   await a.click('#create');await a.waitForSelector('#invite:visible');
   for(const p of [b,c]){
     await p.fill('#code',await a.textContent('#invite'));await p.click('#join');await p.waitForSelector('#club:visible')
   }
   const snap=(p,name)=>p.screenshot({path:'shots/champion-'+name+'.jpg',quality:94});
   const checkSpot=async()=>{
     const spots=await Promise.all(pages.map(p=>run(p,'coast.spot')));
     assert.equal(new Set(spots).size,1);assert(spots[0]>=0&&spots[0]<28);return spots[0]
   };
   await ui.start(a,b);await wait(c,'spectator.active');const first=await checkSpot();
   for(let i=0;i<7;i++){
     const p=i%2?b:a;
     await wait(p,"screen==='game'&&attack");
     await run(p,`net.send('next',{points:${i%2?2:3}})`);
     if(i<6)await wait(p,'!attack')
   }
   for(const p of pages){
     await wait(p,"screen==='room'&&net.room.champion===1");
     assert.deepEqual(await run(p,"net.room.members.map(p=>[p.id,p.wins,p.total])"),[[1,1,12],[3,0,0],[2,0,6]]);
     assert.equal(await p.locator('#members .champion .portrait').count(),1);
     assert.equal(await p.locator('#rankRows .champion').count(),1)
   }
   await snap(a,'standings');await ui.start(a,c);await wait(b,'spectator.active');
   const second=await checkSpot();assert.notEqual(first,second);
   await wait(c,'crown.root.visible');await wait(b,'crown.root.visible');
   assert.equal(await run(a,'crown.root.visible'),false);
   await snap(c,'opponent');await snap(b,'watch');
   await run(c,'me.x=1.94');
   await a.waitForTimeout(210);
   await Promise.all([a,c].map(p=>run(p,'skill()')));
   await wait(b,`[0,1].every(i=>scene.getObjectByName('Spectator burst '+i).visible)`);
   await b.waitForTimeout(70);await snap(b,'skills');
   await a.keyboard.press('p');await wait(b,'spectator.paused');
   assert.equal(await checkSpot(),second);
   await a.click('#resume');await c.click('#resume');await wait(b,'!spectator.paused');
   assert.equal(await checkSpot(),second);
   await b.keyboard.press('f');await wait(b,"$('#watchHud b').textContent==='自由观战'");
   await wait(b,'crown.root.visible');
   // The former champion loses 0-12. One win each, so the challenger's
   // six points from the first match will matter for the next tie.
   for(let i=0;i<8;i++){
     const p=i%2?c:a;
     await wait(p,"screen==='game'&&attack");
     await run(p,`net.send('next',{points:${i%2?3:0}})`);
     if(i<7)await wait(p,'!attack')
   }
   await wait(b,"screen==='room'");
   assert.equal(await run(b,'net.room.champion'),1);
   await ui.start(c,b);await wait(a,'spectator.active');
   for(const p of pages)assert.equal(await run(p,'crown.root.visible'),false);
   for(let i=0;i<8;i++){
     const p=i%2?b:c;
     await wait(p,"screen==='game'&&attack");
     await run(p,`net.send('next',{points:${i%2?3:0}})`);
     if(i<7)await wait(p,'!attack')
   }
   await wait(a,"screen==='room'&&net.room.champion===2");
   await snap(a,'transfer');
   await ui.start(b,a);await wait(c,'spectator.active');
   await wait(c,'crown.root.visible');await wait(a,'crown.root.visible');
   assert.equal(await run(b,'crown.root.visible'),false);
   assert.deepEqual(errors,[]);
   console.log('Room standings, opponent crown, both cameras, simultaneous guard/drive and synced sites passed',first,second)
 }finally{await browser.close();server.close()}
})().catch(err=>{console.error(err,errors);process.exitCode=1});
