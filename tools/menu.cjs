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
     await p.click(mode==='done'?'#play':'#'+mode);if(mode==='done'||mode==='play')await ui.solo(p);
     if(mode==='done')await p.evaluate(()=>window.endGame());
     else if(button==='back')await p.keyboard.press('Escape');
     await p.click('#'+button);
     await p.waitForSelector('#menu:visible',{timeout:3000});
     assert.equal(await p.locator('#overlay:visible,#hud:visible,#lobby:visible,dialog[open]').count(),0);
     assert(await p.evaluate(()=>!document.pointerLockElement));
     console.log(mode,'returned to main menu');
   }
   // The double-clicked local build has no server, and some embedded
   // browsers reject or resolve a pointer lock request after leaving play.
   await p.goto(require('node:url').pathToFileURL(require.resolve('../index.html')).href);
   await ui.profile(p,'海湾');
   await p.evaluate(()=>{document.querySelector('#view').requestPointerLock=()=>Promise.reject(Error('lock denied'))});
   for(const mode of ['play','practice','play','practice']){
     await p.click('#'+mode);if(mode==='play')await ui.solo(p);
     await p.keyboard.down('Space');await p.keyboard.press('p');await p.keyboard.up('Space');
     await p.click('#settings .comfort');await p.keyboard.press('Escape');
     assert(await p.isHidden('#prefs'));await p.click('#resume');
     await p.waitForTimeout(140);assert(await p.isHidden('#power'));
     if(mode==='play')await p.evaluate(()=>dispatchEvent(new Event('blur')));
     else await p.click('#pauseHint');
     await p.click('#back');
     assert(await p.isVisible('#menu'));assert(await p.isHidden('#overlay'));
     assert(await p.evaluate(()=>!document.pointerLockElement));
   }
   console.log('Offline restart, interrupted shot, blocked pointer lock, blur and settings passed');
   assert.deepEqual(errors,[]);
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>server.close());
