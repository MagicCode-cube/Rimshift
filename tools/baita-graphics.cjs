// Exercise the release shader path including the shadow-free fallback.
// Retain the normal camera FOV; only the stand-in player pose changes.
const {chromium}=require('playwright'),fs=require('node:fs'),path=require('node:path');
const assert=require('node:assert/strict'),{pathToFileURL}=require('node:url');
process.chdir(path.join(__dirname,'..'));
(async()=>{
 const b=await chromium.launch({channel:process.env.PW_CHANNEL||'msedge',args:['--enable-unsafe-swiftshader']});
 try{
   const p=await b.newPage({viewport:{width:1280,height:720}});
   const errors=[];
   p.on('pageerror',err=>errors.push(err.message));
   p.on('console',m=>{if(m.type()==='error'||/GL_INVALID|framebuffer incomplete/i.test(m.text()))errors.push(m.text())});
   await p.addInitScript(()=>localStorage.setItem('rimshift.court','baita'));
   const code=fs.readFileSync('src/game.js','utf8').replace('warm().then(()=>{','warm().then(()=>{window.inspectRender=s=>eval(s);frame(0);return;').replaceAll('requestAnimationFrame(frame)','void 0');
   await p.route('**/game.js',r=>r.fulfill({contentType:'text/javascript',body:code}));
   await p.goto(pathToFileURL(path.resolve('index.html')).href);
   await require('./room-ui.cjs').profile(p,'白塔画质');
   await p.waitForFunction(()=>window.inspectRender);
   const run=s=>p.evaluate(s=>inspectRender(s),s);
   await p.click('#practice');
   // Advance through the normal 115 ms fade before freezing the pose.
   await run('for(let i=0;i<18;i++)frame(last+16)');
   const count=await run(`(()=>{
     let n=0;
     scene.traverse(o=>{
       const a=o.geometry?.getAttribute('skylightRect');
       if(a)for(let k=0;k<a.count;k++)if(a.getZ(k)>0)n++
     });
     return [n,Object.values(baitaSkylight.ranges).reduce((s,a)=>s+a.length/5,0)]
   })()`);
   assert(count[0]>4000&&count[0]===count[1],'Outdated skylight UVs '+count+'; run node tools/baita-bake.cjs');
   console.log(count[0]+' skylight surfaces bound');
   fs.mkdirSync('shots/graphics',{recursive:true});
   const tests=[['day',true,true,false],['dusk',true,true,true],['low',false,false,false],
     ['resize',true,false,false],['restored',true,true,false]];
   for(const [name,high,shadows,dusk] of tests){
     if(name==='resize')await p.setViewportSize({width:1396,height:811});
     if(name==='restored')await p.setViewportSize({width:1280,height:720});
     const result=await run(`(()=>{
       quality=${high};renderer.shadowMap.enabled=${shadows};resize();
       coast.join('baita',${dusk});
       const gl=renderer.getContext();
       const pixels=new Uint8Array(32*32*4);
       const samples=[],warmCount=renderer.info.programs.length;
       for(const index of ${name==='day'?'Array.from({length:28},(_,k)=>(k+1)%28)':'[1,26,0]'}){
         coast.setSpot(index);
         me.set(-1.5,0,6.92);yaw=.165;pitch=.12;lookWait=1;selectPracticeRim();
         nextShadow=0;frame(last);
         // The sun must stay aligned to the sky even when a court is
         // reversed. Releasing the ball cannot introduce a lighting cut.
         const u=coast.sky.material.uniforms,sky=baitaSky[Number(coast.dusk)];
         const solar=u.solar.value,registration=u.registration.value;
         const azimuth=registration.x+Math.atan2(solar.x,-solar.z)/(2*Math.PI);
         const altitude=Math.atan(Math.tan(Math.asin(solar.y))*registration.y);
         if(Math.abs(azimuth-sky.azimuth)>1e-6||Math.abs(altitude-sky.elevation)>1e-6||
            u.clouds.value.image.src!==sky.src)throw Error('Incorrect sky at '+index);
         const direction=solar.clone().transformDirection(coast.sky.matrixWorld)
           .transformDirection(camera.matrixWorldInverse);
         if(direction.distanceTo(key.position)>1e-5||key.castShadow!==renderer.shadowMap.enabled||
            (key.castShadow&&key.shadow.map!==coast.sun.shadow.map))throw Error('Inconsistent foreground at '+index);
         gl.readPixels(32,32,32,32,gl.RGBA,gl.UNSIGNED_BYTE,pixels);
         const avg=pixels.reduce((a,v,i)=>a+(i%4===3?0:v),0)/3072;
         if(avg<3||avg>251||gl.getError()!==0)throw Error('Invalid frame at '+index);
         samples.push(avg)
       }
       if('${name}'==='day'&&renderer.info.programs.length>warmCount)throw Error('Cold shader on court change');
       return [samples.length,renderer.info.memory.textures,renderer.info.memory.geometries,coast.dusk]
     })()`);
     assert.equal(result[3],dusk);
     console.log(name,result);
     const shot=await p.screenshot({path:'shots/graphics/'+name+'.jpg',quality:94});
     assert(shot.length>65000,'Presentation obscured '+name);
   }
   assert.deepEqual(errors,[]);
 }finally{await b.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
