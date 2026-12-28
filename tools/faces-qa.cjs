// Portrait turntable against the shipping avatar materials, no app hooks.
const {chromium}=require('playwright'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
process.chdir(path.join(__dirname,'..'));
(async()=>{
  fs.mkdirSync('shots',{recursive:true});
  const browser=await chromium.launch({channel:process.env.PW_CHANNEL||'msedge',args:['--enable-unsafe-swiftshader','--disable-background-networking']});
  try{
    const p=await browser.newPage({viewport:{width:1440,height:1440}}),errors=[];
    p.on('pageerror',e=>errors.push(String(e)));
    p.on('console',e=>{if(e.type()==='error')errors.push(e.text())});
    for(const src of ['vendor/three.min.js','src/roster.js','src/faces.js','src/rival.js'])await p.addScriptTag({path:src});
    const active=process.env.PORTRAIT_MOTION==='1';
    const rows=await p.evaluate(({size,angles,active})=>{
      const T=THREE,camera=new T.OrthographicCamera(-.36,.36,.33,-.39,.1,3);
      camera.position.set(0,1.694,1.1);camera.lookAt(0,1.694,0);
      const canvas=document.createElement('canvas'),out=canvas.getContext('2d');
      canvas.width=size*angles.length;canvas.height=size*3;document.body.style='margin:0';document.body.appendChild(canvas);
      const scene=new T.Scene(),renderer=new T.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
      scene.background=new T.Color(0x5c6780);renderer.setSize(size,size);
      const sun=new T.DirectionalLight(0xffce96,2.38);sun.position.set(5,6,-6);
      const key=new T.DirectionalLight(0xcfe8ff,1.34);key.position.set(-5,5,4);
      scene.add(sun,key,new T.HemisphereLight(0xfff1ff,0xffc7b9,1.63));
      const results=[];
      for(let id=0;id<7;id++){
        if(id%3===0)out.clearRect(0,0,canvas.width,canvas.height);
        const t0=performance.now(),{root,pose}=createRival(false,id),head=root.getObjectByName('head');
        const elapsed=performance.now()-t0;scene.add(root);
        for(let i=0;i<angles.length;i++){
          const a=angles[i];root.rotation.y=a;
          const blinkTime=7.17-id*.81;
          const state=[
            {t:blinkTime,showcase:true},
            {t:2.43,speed:1,dash:1,defend:true,side:.7},
            {t:2.63,gather:.84,finish:2,jump:.38,side:.2},
            {t:2.72,slip:-.94,speed:.83,defend:true,stun:.72}
          ][i];
          pose({dt:.016,...(active?state:{t:.24,showcase:true})});
          const h=head.getWorldPosition(new T.Vector3());
          camera.position.set(h.x,h.y-.005,h.z+1.1);renderer.render(scene,camera);
          out.drawImage(renderer.domElement,i*size,id%3*size);
        }
        let count=0,tris=0;
        head.traverse(o=>{
          if(!o.isMesh)return;
          count++;tris+=(o.geometry.index?.count||o.geometry.attributes.position.count)/3;
          if(!o.geometry.attributes.position.array.every(Number.isFinite))throw Error('nonfinite position '+id);
          if(!o.geometry.attributes.normal.array.every(Number.isFinite))throw Error('nonfinite normal '+id)
        });
        if(!count)throw Error('missing head '+id);
        root.rotation.y=0;
        const v=new T.Vector3();let clearance=1;
        for(let finish=0;finish<5;finish++)for(let k=0;k<=24;k++){
          const gather=k/24;
          const ball=pose({t:k/24,dt:1/24,finish,gather,speed:.85,hand:finish%2?-1:1,jump:.43*gather*gather});
          root.updateMatrixWorld(true);
          head.traverse(o=>{
            if(!o.isMesh)return;
            const pos=o.geometry.attributes.position;
            for(let i=0;i<pos.count;i++)clearance=Math.min(clearance,v.fromBufferAttribute(pos,i).applyMatrix4(o.matrixWorld).distanceToSquared(ball));
          });
        }
        const ballGap=Math.round((Math.sqrt(clearance)-.12)*1000);
        if(!(ballGap>0))throw Error('head/ball collision '+id);
        results.push({id,count,tris,ms:elapsed,ballGap});
        scene.remove(root);
        if(id%3===2||id===6){
          const c=document.createElement('canvas');c.width=canvas.width;c.height=size*(id%3+1);
          c.getContext('2d').drawImage(canvas,0,0);results.at(-1).data=c.toDataURL('image/png').split(',')[1]
        }
      }
      return results
    },{active,size:Number(process.env.PORTRAIT_SIZE)||430,angles:active?[0,1.57,1.57,0]:[0,.75,1.57,3.141593]});
    for(const row of rows){
      if(row.data)fs.writeFileSync('shots/faces-'+(active?'motion-':'')+Math.floor(row.id/3)+'.png',Buffer.from(row.data,'base64'));
      delete row.data;row.ms=Math.round(row.ms*10)/10
    }
    console.table(rows);assert.deepEqual(errors,[]);
  }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
