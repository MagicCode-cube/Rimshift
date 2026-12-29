// Headless integration check. Use the actual browser input, aim and flight
// functions with a deterministic clock; only initial player poses are scripted.
const {chromium}=require('playwright'),fs=require('node:fs'),path=require('node:path');
const assert=require('node:assert/strict'),{pathToFileURL}=require('node:url');
process.chdir(path.join(__dirname,'..'));
(async()=>{
 const browser=await chromium.launch({channel:process.env.PW_CHANNEL||'msedge',args:['--enable-unsafe-swiftshader']});
 try{
   const p=await browser.newPage({viewport:{width:1280,height:720}});
   const errors=[];
   p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
   p.on('console',e=>{if(e.type()==='error')errors.push(e.text())});
   await p.addInitScript(()=>localStorage.setItem('rimshift.court','baita'));
   const code=fs.readFileSync('src/game.js','utf8').replace('warm().then(()=>{','warm().then(()=>{window.inspectCampus=s=>eval(s);frame(0);return;').replaceAll('requestAnimationFrame(frame)','void 0');
   await p.route('**/game.js',r=>r.fulfill({contentType:'text/javascript',body:code}));
   await p.goto(pathToFileURL(path.resolve('index.html')).href);
   await require('./room-ui.cjs').profile(p,'白塔测试');
   await p.waitForFunction(()=>window.inspectCampus);
   const run=s=>p.evaluate(s=>inspectCampus(s),s);
   const snap=async name=>{
     await run('frame(last)');
     await p.waitForTimeout(140);
     fs.mkdirSync('shots/campus',{recursive:true});
     await p.screenshot({path:'shots/campus/'+name+'.jpg',quality:94})
   };
   await p.click('#practice');
   const result=await run(`(()=>{
     const tick=n=>{for(let i=0;i<n;i++){t+=1/120;update(1/120)}};
     const verify=(ok,msg)=>{if(!ok)throw new Error(msg)};
     for(let k=0;k<28;k++){
       coast.setSpot(k);
       verify(free.home.number===Math.floor(k/2)+1&&free.home.frame.elements[10]===(k%2?-1:1),'court numbering '+k);
       verify(free.current.x===0&&free.current.z===0&&free.current.sign===1,'spawn '+k);
       verify(free.goals.length===28&&new Set(free.goals.map(g=>g.x+' '+g.z)).size===28,'sockets');
       for(const g of free.goals){
         const pos=V(g.x,0,g.z+g.sign*6);
         verify(free.choose(pos,g.sign===1?0:pi)===g,'aim '+g.label);
         const board=V(g.x+.57,3.38,g.z-.14*g.sign);
         verify(free.step(gear,board,V(0,0,-6*g.sign),1/120)==='board'||free.step(gear,board,V(0,0,-12*g.sign),1/120)==='board','board '+g.label)
       }
     }
     // Cross both painted sidelines uninterrupted, with no automatic camera turn.
     coast.setSpot(0);me.set(0,0,7);yaw=0;pitch=.12;
     keys.add('KeyD');tick(1890);keys.clear();tick(60);
     verify(me.x>100&&free.current.number===7&&mode==='live','sidelines');
     yaw=pi;me.x-=2;keys.add('KeyW');tick(599);keys.clear();tick(68);
     verify(free.current.number===14&&Math.abs(yaw-pi)<.001,'centre alley');
     for(const g of free.goals){
       const pre=made,dx=g.number%2?.54:-.54;
       me.set(g.x+dx,0,g.z+g.sign*6.92);yaw=Math.atan2(dx,6.92*g.sign);pitch=Math.atan2(1.33,Math.hypot(dx,6.92));
       tick(8);renderPlayers(.016);
       verify(free.current===g&&hoop.x===g.x&&hoop.z===g.z,'select '+g.label);
       primary();tick(82);renderPlayers(.016);lift();
       verify(mode==='flight','release');
       tick(330);
       verify(made===pre+1&&mode==='live'&&me.distanceTo(V(g.x+dx,0,g.z+g.sign*6.92))<.001,'shot '+g.label+' '+made+' '+shotQuality);
     }
     return [made,attempts,free.current.label]
   })()`);
   assert.deepEqual(result,[28,28,'14 场 · 南篮']);console.log('Full-court traversal, 784 board transforms, live made / attempts',result);
   await run('coast.setSpot(12);me.set(-6,0,6);yaw=.28;pitch=.28;lookWait=1;selectPracticeRim()');
   await snap('day');
   await p.keyboard.press('p');await p.click('#swapCourt');await p.click('[data-light=dusk]');
   await p.click('#resume');
   assert.deepEqual(await run('[coast.dusk,me.x,me.z,made,attempts]'),[true,-6,6,28,28]);
   await snap('dusk');
   const layups=await run(`(()=>{
     for(const g of [free.goals[8],free.goals[19]]){
       me.set(g.x,0,g.z+g.sign*2.7);yaw=g.sign===1?0:pi;pitch=.46;vel.set(0,0,-5*g.sign);
       primary();if(!layup)throw new Error('layup');
       for(let i=0;i<320;i++){t+=1/120;update(1/120);if(i%3===0)renderPlayers(1/40)}
     }
     return [made,attempts]
   })()`);
   assert.deepEqual(layups,[30,30]);
   console.log('North and south layups',layups);
   const runThrough=await run(`(()=>{
     const g=free.goals[1],tick=n=>{for(let i=0;i<n;i++){t+=1/120;update(1/120)}};
     me.set(g.x,0,g.z-6.92);yaw=pi;pitch=Math.atan2(1.33,6.92);vel.set(0,0,0);
     tick(8);renderPlayers(.016);primary();tick(82);renderPlayers(.016);lift();
     keys.add('KeyA');tick(172);
     if(free.current!==g||me.x-g.x<8.9)throw new Error('in-flight rim lock / movement');
     tick(146);keys.clear();tick(60);
     return [made,attempts,free.current.label,mode,me.x-g.x>16,Math.abs(yaw-pi)<.001]
   })()`);
   assert.deepEqual(runThrough,[31,31,'02 场 · 南篮','live',true,true]);
   await p.keyboard.press('p');await p.click('#swapCourt');await p.click('#mapSelect [data-court=bay]');
   assert.deepEqual(await run('[!!free,hoop.x,hoop.z,out(me),made,attempts,Math.abs(me.z-6.92)<.001]'),[false,0,0,false,31,31,true]);
   await p.click('#swapCourt');await p.click('#mapSelect [data-court=baita]');
   assert.deepEqual(await run('[free.goals.length,free.current===free.home,coast.dusk,made,attempts]'),[28,true,true,31,31]);
   await p.click('#resume');
   console.log('In-flight crossover, no forced camera turn, pause and map round trip OK');
   await p.keyboard.press('p');await p.click('#back');await p.click('#play');await require('./room-ui.cjs').solo(p);await require('./room-ui.cjs').half(p,27);
   assert.deepEqual(await run('[!!free,hoop.x,hoop.z,gear.hoop.rotation.y,out(V(7.51,0,0)),out(V(0,0,12.5))]'),[false,0,0,0,true,true]);
   assert.deepEqual(errors,[]);
   console.log('Time toggle and match boundary restoration OK')
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
