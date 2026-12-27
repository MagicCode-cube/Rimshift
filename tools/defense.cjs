const {chromium}=require(process.env.PW_PATH||'playwright');
const fs=require('node:fs'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');

// Run the real scene with a manual clock. No timers or debug hooks in production.
(async()=>{
 const browser=await chromium.launch({channel:'msedge',args:['--enable-unsafe-swiftshader']});
 try{
   const page=await browser.newPage({viewport:{width:1280,height:720}});
   const errors=[];
   page.on('pageerror',e=>errors.push(e.message));
   const source=fs.readFileSync(require.resolve('../src/game.js'),'utf8')
     .replace('warm().then(()=>{','warm().then(()=>{window.qa=s=>eval(s);window.tick=n=>{for(let i=0;i<n;i++)update(1/120);renderPlayers(.016);ui()};return;');
   await page.route('**/game.js',route=>route.fulfill({contentType:'text/javascript',body:source}));
   await page.goto(pathToFileURL(require.resolve('../index.html')).href);
 await require('./room-ui.cjs').profile(page,'离线球员');
   await page.waitForFunction(()=>window.qa);
   const run=s=>page.evaluate(s=>window.qa(s),s);
   const check=async s=>assert.equal(await run(s),true,s);
   await run("screen='game';reset(false);aiWait=3;keys.add('KeyD');skill();tick(10)");
   await check("me.x<-.65&&energy===2");
   await check("primary();tick(4);lunge>0&&block>0&&energy===2&&!parry");
   await check("keys.clear();reset(false);energy=0;skill();pokeBall();!reach&&!parry");
   await check("reset(false);pokeBall();tick(24);primary();!block&&reach>0&&energy===2");
   await check("tick(50);primary();block>0");
   await run("reset(false);aiMove='approach';aiWait=2;ai.z=me.z+1.39;botBeat=.78;pokeBall();tick(15)");
   await check("!!stealAnim&&energy===3&&mode==='end'");
   await run("reset(false);aiMove='approach';aiWait=2;ai.z=me.z+1.6");
   await page.keyboard.down('Space');
   await check("tick(24);raised>.9&&heat>0&&!block&&contestStrength()>.55");
   await page.keyboard.up('Space');
   await check("tick(24);raised<.05");
   await check("reset(true);ai.z=me.z-1.35;remoteRaised=1;renderPlayers(.016);contact(2);heat>.8");
   await check("beat=0;skill();energy===1");
   await check("reset(true);ai.z=me.z+1.35;remoteRaised=1;contact(2);!heat&&!contestStrength()");
   await check("reset(true);ai.z=me.z-2.05;aiJump=.48;!jumpInRange()");
   await check("remoteLunge=.48;jumpInRange()");
   await run("reset(true);ai.z=me.z-1.3;window.base=timing();remoteRaised=1;contact(2)");
   await check("heat>.8&&timing()<window.base*.4");
   await check("ai.z=2;contact(1);heat===0&&timing()>window.base");
   await page.keyboard.press('q');
   await check("hand===-1");
   await check("reset(true);ai.z=me.z-1.35;contact(.12);keys.add('KeyW');skill();contact(.01);!!penalty&&!dash");
   await check("keys.clear();reset(true);ai.z=me.z-1.35;contact(.12);skill();contact(.01);!penalty&&dash>0");
   await check("reset(true);ai.z=me.z-1.35;beat=0;remoteReach=.45;contact(.01);mode==='end'");
   await check("reset(true);ai.z=me.z-1.35;beat=.5;remoteReach=.45;contact(.01);mode==='live'");
   await check("reset(true);ai.z=me.z-1.35;remoteRaised=1;takeOff('high');charge=.425;launch();shotQuality==='对抗上篮'");
   await check("reset(false);mode='flight';air=true;elapsed=.08;primary();block=.6;ball.position.set(0,2.52,me.z+.9);flight.y=4;lateBlock();swat.hit&&blocks===1");
   await check("reset(false);mode='flight';air=true;elapsed=.25;primary();lateBlock();!block&&!swat");
   assert.deepEqual(errors,[]);
   console.log('Defense checks passed');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
