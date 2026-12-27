// node tools/hands.cjs   (optional PW_PATH and PW_CHANNEL for local Playwright)
const {chromium}=require(process.env.PW_PATH||'playwright');
const path=require('node:path');
const assert=require('node:assert/strict');
process.chdir(path.join(__dirname,'..'));
(async()=>{
  const b=await chromium.launch({channel:process.env.PW_CHANNEL||'msedge',headless:true,
    args:['--enable-unsafe-swiftshader','--disable-background-networking']});
  try {
    const page=await b.newPage({viewport:{width:1920,height:1440}});
    page.on('pageerror',console.error);
    for(const src of ['vendor/three.min.js','src/gear.js','src/hands.js'])await page.addScriptTag({path:src});
    const result=await page.evaluate(()=>{
      const T=THREE;
      const renderer=new T.WebGLRenderer({alpha:true,antialias:true,preserveDrawingBuffer:true});
      renderer.setSize(960,720);
      const scene=new T.Scene(),cam=new T.PerspectiveCamera(68,4/3,.015,8);
      const key=new T.DirectionalLight(0xffdaae,3.8);key.position.set(1,2,-1);
      const fill=new T.HemisphereLight(0xffebdb,0xb1bbef,2.1);
      const rim=new T.DirectionalLight(0x9fe0ff,1.3);rim.position.set(-1,1,-1);
      scene.add(key,fill,rim,cam);
      const {root,pose}=createHands(),ball=createGear().makeBall();
      scene.add(root,ball);ball.rotation.set(-.33,.68,.12);
      document.body.style.margin=0;
      const c=document.createElement('canvas');c.width=1920;c.height=1440;document.body.appendChild(c);
      const ctx=c.getContext('2d'),bg=ctx.createLinearGradient(0,0,0,720);
      bg.addColorStop(0,'#1d334c');bg.addColorStop(1,'#506275');
      const params=[{},{gather:1},{defend:true,parry:1},{gather:1,release:.42}];
      const v=new T.Vector3(),orig=new T.Vector3(),w=new T.Vector3();
      let seed=7112,clearance=Infinity,worst=null;
      function rnd(){return (seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296}
      const count=2400;
      for(let i=0;i<count;i++){
        const s={hand:i%3===0?-1:i%3===1?1:rnd()*2-1,gather:i%5===0?0:i%5===1?1:rnd(),
          dribble:i%7===0?1:rnd(),t:rnd()*300,dash:rnd(),speed:rnd(),side:rnd()*2-1};
        const center=pose(s);root.updateMatrixWorld();
        for(const m of root.children){
          if(!m.geometry)continue;
          const p=m.geometry.getAttribute('position'),q=m.geometry.morphAttributes.position||[];
          let d=1;
          for(let j=0;j<p.count;j++){
            v.fromBufferAttribute(p,j);
            for(let k=0;k<q.length;k++) {
              const weight=m.morphTargetInfluences[k];
              if(!weight)continue;
              w.fromBufferAttribute(q[k],j);
              if(!m.geometry.morphTargetsRelative)w.sub(orig.fromBufferAttribute(p,j));
              v.addScaledVector(w,weight);
            }
            v.applyMatrix4(m.matrixWorld);d=Math.min(d,v.distanceTo(center));
          }
          if(clearance>d-.12){clearance=d-.12;worst={mesh:root.children.indexOf(m),...s}}
        }
      }
      params.forEach((s,i)=>{
        ball.position.copy(pose(s));ball.visible=!s.defend&&!s.release;
        const x=i%2*960,y=Math.floor(i/2)*720;
        cam.setViewOffset(1706,960,[896,705,375,375][i],[324,270,120,0][i],960,720);
        renderer.render(scene,cam);
        ctx.save();ctx.translate(x,y);ctx.fillStyle=bg;ctx.fillRect(0,0,960,720);
        ctx.drawImage(renderer.domElement,0,0);
        ctx.restore();
      });
      return {clearance,count,worst,...renderer.info.render};
    });
    console.log(JSON.stringify(result));
    await page.screenshot({path:'shots/hands.jpg',quality:96});
    assert.ok(result.clearance>=0,'A grip pose intersects the ball');
  }finally{await b.close()}
})()


