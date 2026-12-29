const {chromium}=require('playwright'),fs=require('node:fs'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
(async()=>{
 fs.mkdirSync('shots',{recursive:true});
 const b=await chromium.launch({channel:process.env.PW_CHANNEL||'msedge',args:['--enable-unsafe-swiftshader']});
 try{
   const p=await b.newPage({viewport:{width:1366,height:768}}),errors=[];
   p.on('pageerror',err=>{console.error(err);errors.push(err.message)});
   p.setDefaultTimeout(7500);
   const screen=async tag=>{await p.waitForTimeout(140);await p.screenshot({path:'shots/locker-'+tag+'.jpg',quality:92})};
   await p.route('**/game.js',r=>r.fulfill({contentType:'text/javascript',body:fs.readFileSync(require.resolve('../src/game.js'),'utf8').replace('warm().then(','window.evalScene=s=>eval(s);warm().then(')}));
   const read=s=>p.evaluate(s=>evalScene(s),s);
   await p.goto(pathToFileURL(require.resolve('../index.html')).href);
   await p.click('#showKit');assert.equal(await p.locator('#lineup button').count(),6);
   await p.click('[data-player="3"]');await screen('kit');await p.click('#applyKit');
   assert.equal(await p.inputValue('#avatars input:checked'),'3');
   await p.click('#saveProfile');await screen('menu');
   await p.click('#chooseOpponent');await screen('cpu');
   for(let id=0;id<7;id++){
     await p.click('[data-player="'+id+'"]');await p.click('#spinRight');
     assert.equal(await p.getAttribute('[data-player="'+id+'"]','aria-pressed'),'true');
   }
   await p.click('[data-player="1"]');await p.click('#applyKit');
   await p.reload();await p.waitForFunction(()=>window.ready);
   assert.equal(await p.textContent('#opName'),'MIKA');
   await p.click('#play');await require('./room-ui.cjs').solo(p);await screen('game');
   assert.equal(await read('rival.skin'),1);await p.keyboard.press('Escape');
   const state=()=>read('[score,clock,mode,attack,me.x,me.z]');
   const before=await state();
   await p.click('#swapOpponent');await p.click('[data-player="4"]');await p.click('#cancelKit');
   assert.equal(await read('rival.skin'),1);
   await p.click('#swapOpponent');await p.click('[data-player="4"]');await p.click('#applyKit');
   assert.equal(await read('rival.skin'),4);assert.deepEqual(await state(),before);
   await screen('pause');await p.click('#back');await p.click('#practice');await p.keyboard.press('p');
   assert(await p.isHidden('#swapOpponent'));await p.click('#back');
   await p.setViewportSize({width:390,height:760});await p.click('#chooseOpponent');await screen('small');
   assert.deepEqual(errors,[]);console.log('Kit, seven CPUs, reload, cancel, paused swap and practice passed');
 }finally{await b.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
