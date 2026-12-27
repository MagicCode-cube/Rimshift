const {chromium}=require('playwright'),assert=require('node:assert/strict'),server=require('../server.cjs');
(async()=>{
 await new Promise(r=>server.listen(0,'127.0.0.1',r));
 const browser=await chromium.launch({channel:'msedge',args:['--enable-unsafe-swiftshader']});
 try{
 const p=await browser.newPage({viewport:{width:1280,height:800}}),errors=[];
 p.on('pageerror',e=>errors.push(e.message));
 const url='http://127.0.0.1:'+server.address().port;
 await p.goto(url);await p.waitForSelector('#profile[open]');
 const shot=async n=>{if(process.env.CARD_SHOTS)await p.screenshot({path:process.env.CARD_SHOTS+'/'+n+'.jpg',quality:91})};
 await p.evaluate(async()=>{const img=new Image();img.src='vendor/players.png';await img.decode()});
 await shot('card');
 const names=new Set();
 for(let i=0;i<18;i++){
   const name=await p.inputValue('#username');
   assert.match(name,/^[\p{L}]{1,12}$/u);assert(!names.has(name));names.add(name);
   assert.equal(await p.textContent('#previewName'),name);
   await p.click('#shuffleName');
 }
 const tiles=new Set();
 for(let i=0;i<6;i++){
   await p.locator('#avatars label').nth(i).click();
   tiles.add(await p.locator('#portrait').evaluate(el=>getComputedStyle(el).backgroundPosition));
 }
 assert.equal(tiles.size,6);
 await p.fill('#username','西海岸街球联赛最强扣篮王');
 await p.setViewportSize({width:390,height:760});await shot('card-small');
 await p.setViewportSize({width:960,height:640});
 await p.fill('#username','湾区闪电');await p.click('#saveProfile');
 await p.click('#editProfile');await p.click('#shuffleName');await p.click('#cancelProfile');
 assert.match(await p.textContent('#editProfile'),/湾区闪电/);
 await p.reload();await p.waitForSelector('#editProfile:visible');await p.click('#editProfile');
 assert.equal(await p.inputValue('#username'),'湾区闪电');assert.equal(await p.locator('#avatars input:checked').inputValue(),'5');
 await p.click('#saveProfile');await p.click('#online');await p.click('#create');await p.waitForSelector('#members .portrait');
 assert.equal(await p.locator('#members .portrait').evaluate(el=>getComputedStyle(el).backgroundPosition),'100% 100%');
 assert.deepEqual(errors,[]);console.log('18 unique names, six portraits, cancel, save, reload, room OK');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>server.close());
