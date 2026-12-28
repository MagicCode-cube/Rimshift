// Run from the repository root with node tools/rig-qa.cjs.
// RIG_IDS=0,3,6 chooses a subset. RIG_SHOTS=1 exports turnarounds to shots/.
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright');
process.chdir(path.join(__dirname,'..'));
(async()=>{
  const browser=await chromium.launch({channel:'msedge',args:['--enable-unsafe-swiftshader','--disable-background-networking']});
  try{
    const p=await browser.newPage({viewport:{width:1440,height:840}});
    const errors=[];
    p.on('pageerror',e=>errors.push(String(e)));
    p.on('console',e=>{if(e.type()==='error')errors.push(e.text())});
    for(const src of ['vendor/three.min.js','src/roster.js','src/faces.js','src/rival.js'])await p.addScriptTag({path:src});
    await p.evaluate(()=>{
      const T=THREE;
      const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.1,10);
      scene.background=new T.Color(0xe4ddca);
      const sky=new T.HemisphereLight(0xfffaff,0xffccb9,1.76);
      const key=new T.DirectionalLight(0xffe6bc,2.1);key.position.set(1,1,1);
      const fill=new T.DirectionalLight(0xd8eaff,.88);fill.position.set(-2,.4,1);
      const rim=new T.DirectionalLight(0xff9f64,2);rim.position.set(-1,1,-1);
      scene.add(sky,key,fill,rim);camera.position.set(0,1.01,5);camera.lookAt(0,1.01,0);
      const renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
      const ball=new T.Mesh(new T.SphereGeometry(.12,32,24),new T.MeshStandardMaterial({color:0xf7641d}));
      scene.add(ball);
      let model;
      window.choose=id=>{
        if(model){
          scene.remove(model.root);
          model.root.traverse(m=>{if(m.isMesh){m.geometry.dispose();m.material.map?.dispose();m.material.dispose()}})
        }
        const start=performance.now();model=createRival(false,id);scene.add(model.root);
        return (performance.now()-start).toFixed(1)
      };
      window.sheet=(poses,cols,w,h,top=2.1)=>{
        const cv=document.createElement('canvas');cv.width=w*cols;cv.height=h*Math.ceil(poses.length/cols);
        const ctx=cv.getContext('2d');
        renderer.setSize(w,h);
        Object.assign(camera,{top:top/2,bottom:-top/2,left:-top*w/(2*h),right:top*w/(2*h)});
        camera.position.y=top/2-.055;camera.updateProjectionMatrix();
        for(const [i,args] of poses.entries()){
          model.root.rotation.y=args.yaw||0;
          ball.position.copy(model.pose(args));ball.visible=!args.showcase&&!args.defend&&!(args.flightAge>0);
          renderer.render(scene,camera);
          ctx.drawImage(renderer.domElement,i%cols*w,Math.floor(i/cols)*h)
        }
        const {triangles,calls}=renderer.info.render;
        return {image:cv.toDataURL('image/jpeg',.965).split(',')[1],triangles,calls}
      };
      window.sweep=()=>{
        let seed=71394;
        const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
        const worst={},v=new T.Vector3(),center=new T.Vector3(),a=new T.Vector3(),b=new T.Vector3();
        const check=(tag,args)=>{
          const pos=model.pose(args);model.root.updateMatrixWorld(true);center.copy(pos).applyMatrix4(model.root.matrixWorld);
          model.root.traverse(m=>{
            if(!m.isMesh)return;
            const key=tag+'/'+m.parent.name,p=m.geometry.attributes.position;
            a.fromBufferAttribute(p,0).applyMatrix4(m.matrixWorld);
            if(!Number.isFinite(a.x+a.y+a.z))throw Error(key+' nonfinite pose');
            const sole=m.parent.name.startsWith('foot');
            if(sole){
              for(let j=0;j<p.count;j++){
                a.fromBufferAttribute(p,j).applyMatrix4(m.matrixWorld);
                if(a.y<-.00001)throw Error('floor '+a.y)
              }
            }
            if(args.showcase||args.defend||args.flightAge>0)return;
            if(!m.geometry.boundingSphere)m.geometry.computeBoundingSphere();
            const r=m.geometry.boundingSphere.getBoundingSphere?.(new T.Sphere())||m.geometry.boundingSphere.clone();
            r.applyMatrix4(m.matrixWorld);
            if(r.center.distanceTo(center)-r.radius>.19)return;
            let d2=.24*.24,vertex=-1;
            for(let j=0;j<p.count;j++){
              v.fromBufferAttribute(p,j).applyMatrix4(m.matrixWorld);
              const d=v.distanceToSquared(center);
              if(d<d2){d2=d;vertex=j;b.copy(v)}
            }
            const mm=(Math.sqrt(d2)-.12)*1000;
            if(mm<6&&(!worst[key]||mm<worst[key].mm))worst[key]={mm:+mm.toFixed(3),vertex,args}
          })
        };
        model.root.rotation.y=0;
        check('show',{showcase:true});
        for(let i=0;i<80;i++)check('defend',{t:i/25,dt:.04,defend:true,speed:rnd(),side:rnd()*2-1,jump:.44*rnd(),slip:Math.sin(i*.22)});
        for(let i=0;i<230;i++){
          const args={t:i/50,dt:.02,speed:rnd(),side:rnd()*2-1,hand:i%3===0?1:i%3===1?-1:rnd()*2-1,dribble:rnd(),dash:rnd()};
          check('dribble',args);
          check('gather',{...args,gather:rnd()})
        }
        for(let side of [-1,1])for(let i=0;i<=36;i++){
          const g=i/36,params={t:i/60,dt:1/60,speed:.7,hand:side,dribble:.92,gather:g};
          for(let f=0;f<=4;f++)check('style'+f,{...params,finish:f,jump:(f===4?.69:.36)*Math.sin(g*1.7)});
          check('fake',{...params,gather:.84*Math.sin(Math.PI*g),fake:.54*(1-g)});
          check('release',{...params,flightAge:g,release:Math.sin(g*Math.PI)});
        }
        return worst
      };
    });
    const shots=!!process.env.RIG_SHOTS;
    if(shots)fs.mkdirSync('shots',{recursive:true});
    const ids=(process.env.RIG_IDS||'0,1,2,3,4,5,6').split(',').map(Number);
    const issues=[];
    for(const id of ids){
      const built=await p.evaluate(id=>choose(id),id);
      const result=await p.evaluate(()=>sheet([0,Math.PI/2,Math.PI].map(yaw=>({showcase:true,yaw,t:1})),3,480,844));
      console.log('rig',id,built+'ms',result.triangles,'triangles',result.calls,'draws');
      if(shots){
        fs.writeFileSync('shots/rig'+id+'.jpg',Buffer.from(result.image,'base64'));
        const actions=await p.evaluate(()=>sheet([
          {defend:true},{defend:true,raised:1},{defend:true,jump:.4,swipe:{hit:new THREE.Vector3(-.2,2.61,.55),weight:1,down:0,side:-1}},{defend:true,steal:1},
          {hand:-1,dribble:.9},{hand:1,dribble:.2,speed:1},{hand:0,dribble:.6},{hand:1,dribble:.8,gather:.57},
          {hand:-1,dribble:.9,gather:1,jump:.4},{hand:-1,finish:2,gather:1,jump:.4},{hand:-1,finish:4,gather:.58,jump:.35},{hand:-1,finish:3,gather:.87,jump:.33}
        ],4,418,542,2.91));
        fs.writeFileSync('shots/rig'+id+'-actions.jpg',Buffer.from(actions.image,'base64'))
      }
      const worst=await p.evaluate(()=>sweep());
      const hits=Object.entries(worst).filter(([,v])=>v.mm<0);
      console.log('minimum (mm)',Math.min(...Object.values(worst).map(v=>v.mm)));
      if(hits.length){
        console.log('penetrations',hits.map(([k,v])=>[k,v.mm]));issues.push(...hits);
        if(process.env.RIG_DETAIL)console.log(JSON.stringify(hits))
      }
    }
    assert.deepEqual(errors,[]);assert.equal(issues.length,0);
  }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
