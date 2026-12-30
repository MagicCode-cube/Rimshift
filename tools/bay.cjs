// Render the release build at a set of fixed look directions incl. warmup
// and first person. Test-only instrumentation; no global dev cheats.
const {chromium}=require('playwright'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
process.chdir(path.join(__dirname,'..'));
(async()=>{
 const b=await chromium.launch({channel:process.env.PW_CHANNEL||'msedge',args:['--enable-unsafe-swiftshader','--disable-background-networking']});
 try{
   const W=+(process.env.COURT_WIDTH||1360),dir=process.env.COURT_DIR||'shots';
   fs.mkdirSync(dir,{recursive:true});
   const page=await b.newPage({viewport:{width:W,height:Math.round(W*9/16)}});
   const court=['vale','baita'].includes(process.argv[2])?process.argv[2]:'bay';
   await page.addInitScript(id=>localStorage.setItem('rimshift.court',id),court);
   const dusk=court==='baita'&&process.env.COURT_DUSK==='1';
   if(dusk)await page.addInitScript(()=>localStorage.setItem('rimshift.baita.dusk','1'));
   const errors=[];
   page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
   page.on('console',e=>{if(e.type()==='error'){errors.push(e.text());console.error(e.text())}});
   const source=fs.readFileSync('src/game.js','utf8').replace('warm().then(()=>{','warm().then(()=>{window.inspectBay=s=>eval(s);frame(0);return;').replaceAll('requestAnimationFrame(frame)','void 0');
   await page.route('**/game.js',r=>r.fulfill({contentType:'text/javascript',body:source}));
   await page.goto(pathToFileURL(path.resolve('index.html')).href);
   await require('./room-ui.cjs').profile(page,'海湾球手');
   const run=s=>page.evaluate(s=>inspectBay(s),s);
   async function shot(name,s){
     await run(s);await page.waitForTimeout(140);await page.screenshot({path:dir+'/'+court+'-'+name+'.jpg',quality:94})
   }
   await shot('menu','frame(10)');
   assert.equal(await run('coast.id'),court);
   await page.click('#play');await require('./room-ui.cjs').solo(page);if(court==='baita')await require('./room-ui.cjs').half(page,0);
   await shot('game','intro=0;t=3.45;frame(16)');
   console.log(await run('({actor:rival.skin,textures:renderer.info.memory.textures})'));
   await run("home();menu.hidden=true;ball.visible=blob.visible=rival.root.visible=foot.visible=false;camera.fov=65;camera.updateProjectionMatrix()");
   const views=court==='baita'?{
     stone:[8,1.72,54,8,1.3,61.8,53],
     recess:[7,15,59,8,0,61.5,53],
     westFence:[-55,1.72,48,-59,1.8,60],
     eastFence:[48,1.72,48,52,1.8,60],
     bins:[53,1.72,54,56.5,.87,56],
     librarySide:[28,1.72,-1,35,6.1,-26,54],
     // DSC09715: sight line across the badminton courts. Roll only this
     // inspection camera to compare the verticals in the handheld still.
     kite:[17.8,1.62,8.425,39.18,4.4,-26.325,42,-.125],
     relief:[-26,1.72,-13,-23,1.39,-20.8,43],
     fangzheng:[-33,1.72,-.3,-25,3.8,-21,50],
     residences:[35,1.72,-2,42,10,-26,55],
     pingpong:[30,1.72,-15.5,33,1.45,-26,56],
     fromCorner:[42,1.72,5,39,5,-27,62],
     hoop:[-.4,1.72,4.225,-2.8,2.38,-5],
     mount:[.46,1.76,1.46,0,3.04,-.18,54],
     padding:[-.57,1.6,-.53,0,1.18,-2.25,66],
     coating:[-1.6,1.73,6.18,-2.35,.03,4.065,61],
     poster:[-4.1,2.2,8.5,-2,2.8,-1],
     baseline:[-5,1.72,-1.45,0,2.95,15],
     center:[.4,1.72,12.41,16,2.05,9],
     steps:[-7.37,1.68,1.6,-11,2.75,-21],
     west:[-6,1.72,6,-75,6,24],
     sunlight:[-6,1.72,6,-75,28,40],
     highball:[.35,1.72,2.78,0,3.55,0,68],
     bluesky:[0,1.72,10,26,13,16,63],
     back:[0,1.72,8,17,5.5,65],
     overview:[-4,83,27,-4,0,22,57],
     elevated:[-56,17,65,6,3,7,48],
     edge:[-7.35,1.72,10,-109,6,150],
     flag:[-92,1.5,145,-122,1,149],
     terrace:[-16,3.8,27,-8,4,-21,48],
     heming:[1,6,-5,19,10.5,69,34],
     jiabing:[-2,5.6,22,-81,9,26.4,39],
     north:[-12,3,24,-15,7,-24,42],
     campus:[-98,105,159,-9,0,45],
     south:[-4,25,-25,-12,1,29]
   }:{
     hoop:[0,1.72,7.11,0,2.1,0],
     poster:[0,1.55,9.5,0,2.43,0],
     lawn:[-1.6,.41,6.23,-1.52,.11,4.52],
     sea:[1.7,2.45,-1.34,4,2.1,-13],
     vista:[-8,5.9,11,0,1.65,0],
     west:[-4.1,1.72,4,-20,4.2,0],
     east:[6.5,1.72,.1,18,4,3],
     back:[0,1.84,4.3,1,3.8,14],
     boardwalk:[13,4.05,9,-3,2.2,17],
     corner:[-8,1.7,-.6,0,2.83,0],
     overview:[-12.5,13,16,0,0,4]
   };
   for(const [name,v] of Object.entries(views)){
     if(process.env.COURT_VIEWS&&!process.env.COURT_VIEWS.split(',').includes(name))continue;
     if(name==='hoop')await run('renderer.info.autoReset=false;renderer.info.reset()');
     await shot(name,`camera.fov=${v[6]||65};camera.updateProjectionMatrix();camera.position.set(${v.slice(0,3)});camera.lookAt(${v.slice(3,6)});camera.rotateZ(${v[7]||0});coast.sky.position.copy(camera.position);coast.update(t,quality,camera,renderer);renderer.shadowMap.needsUpdate=true;renderWorld()`);
     if(name==='hoop'){console.log(await run('renderer.info.render'));await run('renderer.info.autoReset=true')}
     if(name==='poster'&&process.env.COURT_CARD){
       const card=await page.evaluate(()=>{
         const c=document.createElement('canvas');c.width=960;c.height=540;
         inspectBay('renderWorld()');
         c.getContext('2d').drawImage(document.querySelector('#view'),0,0,960,540);
         return c.toDataURL('image/jpeg',.92).split(',')[1]
       });
       fs.writeFileSync('art/'+(dusk?'baita-dusk':court==='baita'?'baita':court==='vale'?'clover-vale':'sunset-bay')+'.jpg',Buffer.from(card,'base64'));
     }
   }
   if(court==='baita'){
     for(const [i,spot] of [0,12,15,27].entries()){
       await shot('spot-'+i,`coast.setSpot(${spot});camera.fov=65;camera.updateProjectionMatrix();camera.position.set(-2.2,1.72,8);camera.lookAt(0,2.4,0);coast.sky.position.copy(camera.position);coast.update(t,quality,camera,renderer);renderer.shadowMap.needsUpdate=true;renderWorld()`);
       assert.equal(await run('coast.spot'),spot)
     }
   }
   assert.deepEqual(errors,[]);
 }finally{await b.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
