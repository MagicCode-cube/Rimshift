// Standalone inspection of the current coastline and the actual gameplay hoop.
// Pass the names of individual views to render only a subset.
const {chromium}=require('playwright'),fs=require('node:fs'),path=require('node:path');
const assert=require('node:assert/strict');
process.chdir(path.join(__dirname,'..'));
const views={
  court:[[0,1.72,7.11],[0,2.1,0],72],
  cover:[[0,.136,6.53],[-1.533,1.326,0],57],
  east:[[5.55,1.72,4.14],[11.3,1.49,4.14],61],
  drinks:[[-8.75,1.47,2.32],[-10.39,.6,3.04],67],
  gate:[[0,1.72,3.98],[0,1.52,13.8],65],
  hoop:[[-1.4,1.76,.8],[0,2.89,0],72],
  angle:[[6.62,1.72,7.54],[0,2.45,.12],69],
  corner:[[-8.72,1.75,-1.34],[-6.3,1.55,-4.5],62],
  stand:[[7,5.21,10],[-.54,1.67,.37],54],
  top:[[0,15,14.61],[0,.6,-.6],69],
  lamp:[[-7.99,1.72,-.71],[-10.4,6.68,-2.7],52]
};
(async()=>{
  fs.mkdirSync('shots',{recursive:true});
  const browser=await chromium.launch({channel:process.env.PW_CHANNEL||'msedge',args:['--enable-unsafe-swiftshader']});
  try{
    const p=await browser.newPage({viewport:{width:1366,height:768}});
    const errors=[];
    p.on('console',m=>{if(m.type()==='error')errors.push(m.text())});
    p.on('pageerror',e=>errors.push(String(e)));
    const scripts=[...fs.readFileSync('index.html','utf8').matchAll(/<script src="([^"]+)"/g)].map(r=>r[1]);
    for(const src of scripts.slice(0,scripts.indexOf('src/gear.js')+1))await p.addScriptTag({path:src});
    const metrics=await p.evaluate(async()=>{
      const T=THREE;
      const r=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true,powerPreference:'high-performance'});
      r.setSize(innerWidth,innerHeight);r.shadowMap.enabled=true;r.shadowMap.type=T.PCFSoftShadowMap;
      document.body.style.margin=0;document.body.appendChild(r.domElement);
      const scene=new T.Scene(),camera=new T.PerspectiveCamera(72,innerWidth/innerHeight,.025,220);
      let propTime;
      const build=window.buildSideline;
      window.buildSideline=args=>{
        const start=performance.now(),fn=build(args);
        propTime=performance.now()-start;return fn
      };
      const t=performance.now(),coast=buildCoast(scene),ms=performance.now()-t;
      await coast.ready;
      const gear=createGear();scene.add(gear.hoop);
      window.draw=([at,target,fov],time=4)=>{
        camera.position.set(...at);camera.lookAt(...target);camera.fov=fov;camera.updateProjectionMatrix();
        coast.sky.position.copy(camera.position);coast.update?.(time,camera);r.render(scene,camera);
        return {...r.info.render,...r.info.memory}
      };
      const find=name=>scene.getObjectByName('Bay / '+name).geometry.attributes;
      const tri=new T.Triangle(),v=new T.Vector3(),target=new T.Vector3(0,1.66,5.1);
      const lamps=[],lights=find('floodlights').position;
      for(let j=0;j<lights.count;j+=6){
        const bounds=new T.Box3();
        for(let i=0;i<6;i++)bounds.expandByPoint(v.fromBufferAttribute(lights,j+i));
        // Include fixture casing and peak wind deflection, not just the glass.
        lamps.push(bounds.expandByScalar(.35))
      }
      let clashes=0,mirrored=0,offside=0;
      const foliage=find('sea breeze').position;
      for(let j=0;j<foliage.count;j+=3){
        tri.a.fromBufferAttribute(foliage,j);tri.b.fromBufferAttribute(foliage,j+1);tri.c.fromBufferAttribute(foliage,j+2);
        if(lamps.some(box=>box.intersectsTriangle(tri)))clashes++;
      }
      const signs=find('club prints');
      for(let i=0;i<signs.position.count;i+=6){
        v.fromBufferAttribute(signs.position,i);
        if(v.sub(target).dot(tri.a.fromBufferAttribute(signs.normal,i))>0)mirrored++
      }
      const solids=find('fixtures').position;
      for(let i=0;i<solids.count;i++){
        v.fromBufferAttribute(solids,i);
        if(Math.abs(v.x)<9&&v.z>-1.575&&v.z<11.925)offside++
      }
      const sideline=scene.children.filter(m=>m.name.startsWith('Bay /'));
      return {coastMs:ms,propMs:propTime,clashes,mirrored,offside,
        props:sideline.map(m=>[m.name,m.geometry.attributes.position.count/3])}
    });
    console.log(metrics);
    const first=await p.evaluate(v=>draw(v),views.court);
    const list=process.argv.slice(2);
    for(const key of list.length?list:Object.keys(views)){
      assert(views[key]);await p.evaluate(v=>draw(v),views[key]);
      await p.screenshot({path:'shots/props-'+key+'.jpg',quality:94})
    }
    const last=await p.evaluate(v=>{for(let i=0;i<32;i++)draw(v,i/40);return draw(v)},views.court);
    console.log('Coast and hoop draw statistics',last);
    assert.deepEqual(errors,[]);
    assert.equal(metrics.clashes,0,'Palm leaves clipping a floodlight');
    assert.equal(metrics.mirrored,0,'Reversed sideline banners');
    assert.equal(metrics.offside,0,'Props intruding on the playing surface');
    assert.equal(first.geometries,last.geometries);
    assert.equal(first.textures,last.textures);
  }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1})
