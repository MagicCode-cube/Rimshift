const {chromium}=require('playwright'),assert=require('node:assert/strict');
const server=require('../server.cjs'),ui=require('./room-ui.cjs'),fs=require('node:fs');
(async()=>{
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const browser=await chromium.launch({channel:'msedge',args:['--enable-unsafe-swiftshader']});
 try{
   const p=await browser.newPage({viewport:{width:1280,height:800}}),errors=[];
   p.setDefaultTimeout(12000);
   p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
   await p.addInitScript(()=>{
     window.outputs=[];
     const connect=AudioNode.prototype.connect;
     AudioNode.prototype.connect=function(...args){
       if(this instanceof GainNode && args[0]===this.context.destination)outputs.push(this);
       return connect.apply(this,args)
     };
   });
   await p.route('**/game.js',route=>route.fulfill({contentType:'text/javascript',
     body:fs.readFileSync(require.resolve('../src/game.js'),'utf8').replace('warm().then(', 'window.qa=s=>eval(s);warm().then(')}));
   await p.goto('http://127.0.0.1:'+server.address().port);
   await ui.profile(p,'湾区');
   const shot=async name=>{if(process.env.SETTINGS_SHOT)await p.screenshot({path:'shots/settings-'+name+'.jpg',quality:90,animations:'disabled'})};
   const slider=(id,n)=>p.locator('#pref-'+id).evaluate((el,v)=>{el.value=v;el.dispatchEvent(new Event('input'))},n);
   const tab=i=>p.click('#prefTab'+i),key=name=>p.getByRole('button',{name:name+'主键',exact:true}).click();
   await p.click('#menu .comfort');await shot('mix');
   await slider('master',50);await slider('court',40);await slider('ui',0);await slider('voice',30);
   assert.equal(await p.locator('#previewSound').count(),0);
   await p.evaluate(()=>effects.play('bounce'));
   await p.waitForFunction(()=>Math.abs(outputs[0].gain.value-.1)<.001&&outputs[1].gain.value<.001);
   await tab(1);await shot('graphics');await p.click('[data-quality=low]');await slider('scale',80);
   assert(await p.evaluate(()=>qa('!quality&&!renderer.shadowMap.enabled')));
   await tab(2);await shot('camera');await p.click('#steady');
   assert.equal(await p.inputValue('#pref-sway'),'0');
   await tab(3);await shot('keys');
   await key('投篮 / 上篮');await p.keyboard.press('j');
   await key('后撤步');await p.keyboard.press('q');await p.keyboard.press('q');
   assert.equal(await p.textContent('[data-action=hand][data-slot="0"]'),'右键');
   await p.click('[data-action=hand][data-slot="1"]');await p.mouse.click(450,320);
   assert.equal(await p.textContent('[data-action=hand][data-slot="1"]'),'左键');
   await p.click('[data-action=hand][data-slot="1"]');await p.keyboard.press('Delete');
   assert.equal(await p.textContent('[data-action=hand][data-slot="1"]'),'＋');
   await key('突破');await p.mouse.click(200,220,{button:'middle'});
   await p.click('#bindModes [data-mode=defense]');await shot('defense');
   await key('抢断');await p.keyboard.press('j');
   await key('封盖');await p.mouse.click(200,220,{button:'right'});
   await p.click('#bindModes [data-mode=common]');
   await key('暂停');await p.keyboard.press('w');assert.match(await p.textContent('#bindHint'),/已用于/);
   await p.keyboard.press('k');await key('前进');await p.keyboard.press('i');
   await key('麦克风');await p.keyboard.press('Escape');assert(await p.isVisible('#prefs'));
   await p.click('#apply');await p.reload();await p.click('#menu .comfort');
   assert.equal(await p.inputValue('#pref-voice'),'30');assert.equal(await p.inputValue('#pref-scale'),'80');
   assert.equal(await p.inputValue('#pref-fov'),'75');
   await p.setViewportSize({width:390,height:760});await shot('mobile');await tab(3);
   assert(await p.evaluate(()=>document.querySelector('.prefPages').scrollWidth<=document.querySelector('.prefPages').clientWidth));
   await p.click('#apply');await p.setViewportSize({width:960,height:640});await p.click('#practice');
   const run=s=>p.evaluate(s=>qa(s),s);
   await p.keyboard.down('j');assert(await run('charge>=0'));await p.keyboard.up('j');
   assert.match(await p.textContent('#keys'),/中键.*J/);
   await run('reset(true)');await p.keyboard.down('Space');await p.keyboard.down('j');
   await p.keyboard.up('j');assert(await run("keys.has('shoot')&&charge>=0"));
   await p.keyboard.up('Space');assert(await run("!keys.has('shoot')"));
   await run('reset(true)');await p.mouse.click(300,300,{button:'middle'});assert(await run('dash>0'));
   await run('reset(false)');await p.keyboard.press('j');assert(await run('reach>0'));
   await run('reset(false)');await p.mouse.click(300,300,{button:'right'});assert(await run('block>0'));
   await p.keyboard.down('i');assert(await p.evaluate(()=>qa("down('KeyW')===1")));await p.keyboard.up('i');
   await p.keyboard.press('k');await p.click('#settings .comfort');await tab(3);
   assert.equal(await p.getAttribute('#keysPanel','data-mode'),'defense');
   await key('举手干扰');await p.keyboard.press('g');
   await p.click('#apply');await p.click('#resume');
   await p.keyboard.down('g');assert(await run("down('raise')===1"));await p.keyboard.up('g');
   await p.keyboard.press('k');await p.click('#settings .comfort');await p.click('#default');
   assert.equal(await p.inputValue('#pref-master'),'50');await p.keyboard.press('Escape');await p.click('#resume');
   await p.keyboard.press('p');await p.waitForSelector('#overlay:visible');
   assert.deepEqual(errors,[]);console.log('Mix levels, presets, key conflicts, persistence, mobile, pause and reset OK');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>server.close());
