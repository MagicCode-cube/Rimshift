const {chromium}=require('playwright'),assert=require('node:assert/strict');
const server=require('../server.cjs'),ui=require('./room-ui.cjs');
(async()=>{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const browser=await chromium.launch({channel:'msedge',args:['--enable-unsafe-swiftshader']});
 try{
   const p=await browser.newPage(),errors=[];
   p.on('pageerror',e=>errors.push(e.message));
   await p.route('**/game.js',route=>route.fulfill({contentType:'text/javascript',
     body:require('node:fs').readFileSync(require.resolve('../src/game.js'),'utf8')
       .replace('warm().then(',"window.endGame=()=>{score=[11,0];panel('done')};warm().then(")}));
   await p.goto('http://127.0.0.1:'+server.address().port);
   await ui.profile(p,'落日');
   for(const [mode,button] of [['practice','back'],['play','back'],['done','back'],['help','resume'],['online','leave']]){
     await p.click(mode==='done'?'#play':'#'+mode);
     if(mode==='done')await p.evaluate(()=>window.endGame());
     else if(button==='back')await p.keyboard.press('Escape');
     await p.click('#'+button);
     await p.waitForSelector('#menu:visible',{timeout:3000});
     assert.equal(await p.locator('#overlay:visible,#hud:visible,#lobby:visible,dialog[open]').count(),0);
     assert(await p.evaluate(()=>!document.pointerLockElement));
     console.log(mode,'returned to main menu');
   }
   assert.deepEqual(errors,[]);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>server.close());
