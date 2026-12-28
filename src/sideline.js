// Sunset Bay pier. All lengths are in metres. Objects use a court-facing
// coordinate frame so that a right-side banner never reads in reverse.
window.buildSideline=function({scene,mesh,lit,flat,texture}){
  const T=THREE,pi=Math.PI,{sin,cos}=Math,V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
  let seed=7267;
  const rand=(a=0,b=1)=>a+(b-a)*((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const navy=0x202c44,graphite=0x101a2d,steel=0x697984,orange=0xf65528,cream=0xffedd3;
  const solids=[],signs=[],wire=[],bulbs=[],halos=[],shadows=[];
  const surface=lit(0xffffff,{vertexColors:true,roughness:.72});
  const axis=V(0,1,0),unit=new T.Quaternion(),boxGeo=new T.BoxGeometry(1,1,1).toNonIndexed();
  const colors=new Map();
  function rgb(col){
    if(!colors.has(col))colors.set(col,new T.Color(col));
    return colors.get(col)
  }
  function paint(g,col){
    const c=rgb(col),n=g.attributes.position.count,data=new Float32Array(n*3);
    for(let i=0;i<n;i++)c.toArray(data,i*3);
    g.setAttribute('color',new T.BufferAttribute(data,3));return g
  }
  function add(batch,g,p,q=unit){
    if(g.index)g=g.toNonIndexed();
    g.applyQuaternion(q).translate(p.x,p.y,p.z);batch.push(g)
  }
  // One draw per surface type. No per-frame work per prop or per frond.
  function join(batch,mat,label,casts=false){
    const shape=T.mergeGeometries(batch);
    const m=mesh(shape,mat,0,0,0,scene);
    m.name='Bay / '+label;m.castShadow=casts;
    for(const g of batch)g.dispose();
    batch.length=0;return m
  }
  function beam(a,b,r,col,end=r,n=8,open=false){
    const dir=b.clone().sub(a);
    const geo=new T.CylinderGeometry(end,r,dir.length(),n,1,open);
    add(solids,paint(geo,col),a.clone().lerp(b,.5),new T.Quaternion().setFromUnitVectors(axis,dir.normalize()))
  }
  function frame(x,y,z,angle=0,pitch=0){
    const q=new T.Quaternion().setFromEuler(new T.Euler(pitch,angle,0,'YXZ')),p=V(x,y,z);
    const at=(a,b,c)=>V(a,b,c).applyQuaternion(q).add(p);
    function block(X,Y,Z,w,h,d,c,bevel=0){
      let g;
      if(bevel){
        // Chamfer the uprights and roll the top and bottom lips.
        const pts=[],uv=[],idx=[];
        for(const [j,[dy,k]] of [[-h/2,bevel*.42],[-h/2+bevel*.5,0],[h/2-bevel*.5,0],[h/2,bevel*.42]].entries()){
          const u=w/2-k,v=d/2-k,r=bevel-k;
          for(const [i,[a,b]] of [[u-r,v],[u,v-r],[u,-v+r],[u-r,-v],[-u+r,-v],[-u,-v+r],[-u,v-r],[-u+r,v]].entries()){
            pts.push(a,dy,b);uv.push(i/8,j/3);
            if(j){
              const m=j*8+i,n=j*8+(i+1)%8;
              idx.push(m-8,n-8,n,m-8,n,m)
            }
            if(j===0&&i>0&&i<7)idx.push(0,i+1,i,24,i+24,i+25)
          }
        }
        g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pts,3));
        g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g=g.toNonIndexed();g.computeVertexNormals()
      }else g=boxGeo.clone().scale(w,h,d);
      add(solids,paint(g,c),at(X,Y,Z),q)
    }
    function rod(a,b,...args){beam(at(...a),at(...b),...args)}
    function strut(a,b,r,col,end=r,n=8){rod(a,b,r,col,end,n,true)}
    function tile(batch,X,Y,Z,w,h,s=1,t=1,u=0,v=0){
      const g=new T.PlaneGeometry(w,h),uv=g.attributes.uv;
      for(let j=0;j<4;j++)uv.setXY(j,u+uv.getX(j)*s,v+uv.getY(j)*t);
      add(batch,g,at(X,Y,Z),q)
    }
    return {at,block,rod,strut,tile}
  }
  const shade=texture(128,128,c=>{
    let g=c.createRadialGradient(64,64,2,64,64,64);
    g.addColorStop(0,'#090e24ae');g.addColorStop(.58,'#090e2462');g.addColorStop(1,'#090e2400');
    c.fillStyle=g;c.fillRect(0,0,128,128)
  });
  const contact=(x,z,w,d)=>frame(x,.004,z,0,-pi/2).tile(shadows,0,0,0,w,d);
  // A woven diamond with a narrow sun-facing ridge. Repeating UVs and
  // mipmaps keep the fine mesh quiet on fast turns or near grazing angles.
  const steelWire=texture(128,128,c=>{
    c.lineCap='round';
    for(let s of [-1,1]){
      const stroke=(y,w,col)=>{
        c.beginPath();c.moveTo(-2,64+s*66+y);c.lineTo(130,64-s*66+y);
        c.strokeStyle=col;c.lineWidth=w;c.stroke()
      };
      stroke(0,6.1,'#142238');stroke(-2.2,1.3,'#ba9b85')
    }
  });
  steelWire.wrapS=steelWire.wrapT=T.RepeatWrapping;
  function fence(x,z,width,h,n,yaw,gate=false){
    const {at,block,rod,strut,tile}=frame(x,0,z,yaw);
    const step=width/n;
    for(let i=0;i<=n;i++){
      const u=i*step-width/2;
      if(gate&&i===n/2)continue;
      if(h===3.1&&n===7&&(i===0||i===n))continue;
      strut([u,.12,0],[u,h+.044,0],.045,navy);
      block(u,.127,0,.146,.255,.16,graphite);
      for(const y of [.22,h-.08]){
        rod([u,y,0],[u,y+.048,0],.051,steel);
        if(y===.22)rod([u,y+.049,0],[u,y+.084,0],.051,orange)
      }
      rod([u,h+.037,0],[u,h+.089,0],.054,graphite,.034);
      const q=at(u,0,0);contact(q.x,q.z,.55,.49)
    }
    function panel(u,w){
      tile(wire,u,(h+.12)*.5,0,w,h-.12,Math.round(w/.175),Math.round((h-.12)/.211));
      for(let y of [.15,h*.54,h])strut([u-w/2,y,0],[u+w/2,y,0],y===h?.038:.026,navy);
      block(u,.066,0,w,.132,.148,navy);
      block(u,.143,.019,w,.024,.104,steel)
    }
    if(!gate)panel(0,width);
    else{
      for(const s of [-1,1]){
        panel(s*(width/2+step)*.5,width/2-step);
        const u=(step/2+.03)*s,w=step-.09;
        tile(wire,u,1.39,0,w,2.54,Math.round(w/.175),12);
        for(let side of [-1,1])block(u+side*w/2,1.39,0,.06,2.62,.061,navy);
        for(let y of [.101,1.196,2.68])block(u,y,0,w,.058,.061,navy);
        strut([u-s*w/2,.132,0],[u+s*w/2,1.19,0],.026,steel);
        for(let y of [.34,2.36])block(s*(step-.04),y,.04,.16,.099,.063,steel);
        block(s*.11,1.195,.044,.18,.118,.053,orange);
        block(s*.128,1.141,.089,.036,.262,.064,graphite);
        strut([s*step,3.072,0],[0,3.072,0],.041,navy)
      }
    }
  }
  fence(0,-3.5,22.6,1.48,9,0);
  fence(0,13.8,22.6,3.1,10,pi,true);
  for(const s of [-1,1])fence(s*11.3,5.15,17.3,3.1,7,-s*pi/2);
  // Short returns connect the high side rails to the lower ocean barrier.
  for(const s of [-1,1])beam(V(s*11.3,1.48,-3.5),V(s*11.3,3.13,-3.5),.045,navy);
  // Print all fence banners into one atlas. Paint and typography are
  // authored at a fixed size, including a gutter between mip levels.
  const prints=texture(1536,1280,c=>{
    const row=(i,title,bg,ink,accent)=>{
      c.save();c.translate(0,i*288);
      c.beginPath();c.rect(0,0,1536,288);c.clip();
      c.fillStyle=bg;c.fillRect(0,0,1536,288);
      const poly=(col,...a)=>{c.fillStyle=col;c.beginPath();for(let j=0;j<a.length;j+=2)c.lineTo(a[j],a[j+1]);c.closePath();c.fill()};
      const dot=(x,y,r,col)=>{c.fillStyle=col;c.beginPath();c.arc(x,y,r,0,pi*2);c.fill()};
      // Oversprinted tails, ink spray and dot screen.
      for(let j=0;j<170;j++){
        const s=j%2?1:-1,x=s===1?rand(40,350):rand(1210,1510);
        const y=rand(16,272);
        dot(x,y,rand(.6,5),accent+'77')
      }
      for(let y=18;y<275;y+=12)for(let x=28;x<520;x+=12){
        const r=2.7*(1-x/521);
        dot(i%2?x:1536-x,y,r,ink+'39')
      }
      for(let j=0;j<3;j++){
        const x=1395+j*87,y=212-j*76;
        poly(accent,x-124,270,x+6,18,x+72,18,x-84,270);
        poly(accent,x-164,y,x-46,y-9,x-39,y-4)
      }
      if(i===0||i===2){
        // Original three-stroke club mark, following the menu monogram.
        c.save();c.translate(68,85);c.scale(3.2,3.2);
        poly(accent,1,38,22,2,56,2,50,12,30,12,15,38);
        poly(ink,22,38,34,17,68,17,56,38,44,38,51,26,44,26,37,38);c.restore()
      }else{
        dot(181,141,85,accent);
        for(let j=0;j<5;j++){
          c.fillStyle=bg;c.fillRect(86,146+j*18,192,6+j*2)
        }
        poly(ink,46,141,134,132,309,138,223,146);
        poly(ink,28,185,158,177,261,184,158,190)
      }
      c.textAlign='center';c.lineJoin='round';
      c.font='italic 1000 164px "Arial Black",Arial,sans-serif';
      c.fillStyle='#0a13265c';c.fillText(title,787,208,932);
      c.fillStyle=ink;c.fillText(title,781,201,932);
      for(const x of [18,1518])for(const y of [41,247]){
        dot(x,y,8,'#a5a9a7');dot(x,y,5,'#182036')
      }
      c.restore()
    };
    row(0,'RIMSHIFT','#161f39','#fff3db','#ff5825');
    row(1,'SUNSET BAY','#e04523','#fff7db','#192239');
    row(2,'RIMSHIFT','#112d42','#fff4d9','#43d4bf');
    row(3,'SUNSET CLUB','#1d2546','#fff0d4','#ff7431');
    c.fillStyle='#192137';c.fillRect(0,1152,1536,128);
    c.fillStyle='#fff0d8';c.font='italic 1000 67px "Arial Black",Arial';
    c.textAlign='center';c.fillText('COURT   02',768,1241,382);
    for(let s of [-1,1])for(let i=0;i<3;i++){
      const x=768+s*(208+i*26);
      c.fillStyle=i===2?'#ff6027':'#37bcaa';
      c.beginPath();c.moveTo(x-15,1241);c.lineTo(x+2,1191);c.lineTo(x+17,1191);c.lineTo(x,1241);c.fill()
    }
  });
  function banner(x,y,z,yaw,w,i){
    const {block,tile,rod}=frame(x,y,z,yaw);
    const h=w/6;
    block(0,0,-.021,w+.018,h+.018,.035,graphite);
    if(i===4)tile(signs,0,0,0,w,h,600/1536,100/1280,468/1536,14/1280);
    else tile(signs,0,0,0,w,h,1,240/1280,0,1-(i*288+264)/1280);
    for(let s of [-1,1])for(let t of [-1,1]){
      const u=s*.488*w,v=t*.429*h;
      rod([u,v,-.13],[u,v,-.019],.011,steel,.016,5)
    }
  }
  for(const s of [-1,1]){
    banner(s*5.01,.653,-3.38,0,5.08,s<0?0:1);
    banner(s*11.18,1.882,4.01,-s*pi/2,5.58,s<0?2:0);
    banner(s*5.64,1.108,13.68,pi,5.64,s<0?1:3)
  }
  banner(0,2.88,13.68,pi,2.1,4);
  // Fresnel glass with an aluminium bezel, not a row of floating lights.
  const leds=texture(640,256,c=>{
    c.fillStyle='#141e31';c.fillRect(0,0,640,256);
    for(let i=0;i<5;i++)for(let j=0;j<2;j++){
      const x=128*i,y=128*j;
      const g=c.createRadialGradient(x+64,y+64,15,x+64,y+64,67);
      g.addColorStop(0,'#fffffd');g.addColorStop(.82,'#fffada');g.addColorStop(.94,'#ffe7b0');g.addColorStop(1,'#ffb566');
      c.fillStyle='#777b7e';c.fillRect(x+4,y+4,120,120);
      c.fillStyle=g;c.fillRect(x+8,y+8,112,112);
      for(let a=1;a<4;a++)for(let b=1;b<4;b++){
        c.fillStyle='#ffffff';c.fillRect(x+a*27-1,y+b*27-1,15,15)
      }
    }
  });
  const lampGlow=texture(256,128,c=>{
    c.scale(2,1);const g=c.createRadialGradient(64,64,3,64,64,64);
    g.addColorStop(0,'#fff4b4d2');g.addColorStop(.32,'#ffbc7040');
    g.addColorStop(.64,'#ff904619');g.addColorStop(1,'#ff703600');
    c.fillStyle=g;c.fillRect(0,0,128,128)
  });
  function light(x,z){
    const angle=Math.atan2(-x*.71,5-z);
    const {block,rod,strut}=frame(x,0,z,angle);
    const h=6.68;
    strut([0,0,0],[0,h-.483,0],.094,navy,.052,12);
    block(0,.098,0,.373,.196,.373,graphite,.055);
    block(0,.419,0,.247,.51,.247,navy,.045);
    for(const y of [.689,.756,4.369,h-.91,h-.523]){
      const r=y<1?.105:.073;
      rod([0,y,0],[0,y+.045,0],r,y<1?orange:steel)
    }
    block(0,.455,.134,.161,.238,.027,steel);
    block(0,.511,.155,.091,.032,.02,graphite);
    block(0,h-.5,-.077,1.32,.081,.284,navy);
    for(const s of [-1,1]){
      strut([0,h-.89,0],[s*.54,h-.5,-.159],.029,steel);
      strut([s*.62,h-.5,-.175],[s*.62,h,-.135],.042,navy)
    }
    const panel=frame(x,h,z,angle,.394);
    panel.block(0,0,0,1.91,.774,.209,graphite,.047);
    panel.block(0,.391,.056,1.94,.04,.344,steel);
    for(const a of [-.6,0,.6])panel.block(a,0,-.121,.072,.63,.079,steel);
    panel.tile(bulbs,0,0,.108,1.797,.693);
    panel.tile(halos,0,0,.2,5.2,3.32);
    contact(x,z,1.24,1.24)
  }
  for(const s of [-1,1])for(const z of [-2.7,12.85])light(s*10.4,z);
  function drink(f,x,y,z,c){
    const p=f.at(x,y+.002,z);
    frame(...p.toArray(),0,-pi/2).tile(shadows,0,0,0,.169,.146);
    const part=(h,h2,r,c,top=r)=>f.rod([x,y+h,z],[x,y+h2,z],r,c,top,10);
    part(0,.162,.039,c);part(.162,.191,.039,c,.026);
    part(.069,.094,.0398,cream);
    part(.19,.21,.03,graphite);part(.21,.226,.016,orange)
  }
  function cooler(x,z,a){
    const f=frame(x,0,z,a),{block,rod}=f;
    block(0,.232,0,.612,.421,.382,x<0?orange:0x149a9a,.047);
    block(0,.445,0,.64,.073,.408,cream,.031);
    block(0,.055,0,.581,.072,.35,graphite,.021);
    block(0,.326,.192,.178,.057,.021,cream);
    for(const s of [-1,1]){
      block(s*.211,.415,.201,.058,.103,.028,navy);
      block(s*.207,.047,0,.144,.082,.362,graphite,.019);
      block(s*.314,.354,0,.033,.031,.194,steel);
      for(const u of [-1,1])rod([s*.314,.354,.071*u],[s*.325,.246,.071*u],.014,graphite);
      rod([s*.325,.246,-.071],[s*.325,.246,.071],.015,graphite)
    }
    drink(f,-.17,.482,.019,0x197e86);drink(f,-.041,.482,-.048,navy);
    contact(x,z,.876,1.19)
  }
  function kitBag(f,u,col){
    const {at,block,strut}=f;
    const p=at(u,.498,.01);frame(...p.toArray(),0,-pi/2).tile(shadows,0,0,0,.446,.866);
    block(u,.605,0,.571,.214,.298,navy,.093);
    block(u,.527,0,.583,.052,.296,graphite,.025);
    block(u,.711,0,.43,.01,.018,steel);
    block(u+.144,.72,0,.057,.012,.02,col);
    for(let s of [-1,1]){
      const x=u+s*.146;
      block(x,.605,.15,.044,.162,.014,graphite);
      block(x,.688,.134,.044,.034,.02,graphite);
      block(x,.566,.16,.037,.023,.013,col);
      block(u+s*.267,.596,0,.081,.151,.199,col,.034);
      for(let d of [-1,1]){
        strut([x,.674,d*.135],[x,.721,d*.073],.013,graphite);
        strut([x,.721,d*.073],[u+s*.077,.785,d*.02],.013,graphite)
      }
    }
    block(u,.787,0,.168,.034,.066,graphite,.018);
    for(let i=-1;i<=1;i++)strut([u+i*.027-.009,.585,.149],[u+i*.027+.01,.622,.149],.008,cream)
  }
  function towel(f,u,col){
    // Cross sections follow the front lip of the seat with a loose hem.
    const drape=[[.502,-.157],[.521,-.149],[.521,.101],[.525,.207],[.511,.233],
      [.477,.24],[.384,.248],[.361,.246],[.343,.251],[.331,.254],[.329,.243]];
    const pos=[],tint=[];
    let row;
    for(const [j,[y,z]] of drape.entries()){
      const pts=[];
      for(let k=0;k<=8;k++){
        const bend=sin(k*1.63+j*.35);
        pts.push(f.at(u+(k-4)*.044,y+bend*(j<5?.005:.003),z+(j>4?.009*bend:.001)))
      }
      if(j)for(let k=0;k<8;k++){
        const color=rgb(j===8?cream:col);
        for(const v of [row[k],pts[k],pts[k+1],row[k],pts[k+1],row[k+1]]){
          pos.push(v.x,v.y,v.z);tint.push(color.r,color.g,color.b)
        }
      }
      row=pts
    }
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    g.setAttribute('uv',new T.BufferAttribute(new Float32Array(pos.length*2/3),2));
    g.setAttribute('color',new T.Float32BufferAttribute(tint,3));
    g.computeVertexNormals();solids.push(g)
  }
  // Bent tubular frames and slatted, bolted seats face the court.
  function bench(s,z,i){
    const x=10.372*s,a=-s*pi/2,f=frame(x,0,z,a),{block,rod,strut}=f;
    for(let j=-1;j<=1;j++){
      block(0,.468,.144*j,2.93,.054,.134,[0xad5439,0xc96a41,0xc5613c][j+1],.012);
      block(0,.647+(j+1)*.142,-.242-j*.018,2.93,.126,.05,j===0?0xbc5a38:0xcd6842,.012)
    }
    for(const u of [-1.17,1.17]){
      block(u,.028,0,.192,.056,.431,graphite);
      block(u,.409,-.012,.108,.073,.482,navy);
      for(const dz of [-1,1]){
        strut([u,.03,dz*.15],[u,.391,dz*.173],.033,steel);
        rod([u,.484,dz*.15],[u,.5,dz*.15],.012,steel)
      }
      rod([u,.414,-.231],[u,.971,-.301],.028,navy);
      for(const j of [-1,1])rod([u,.788+j*.142,-.248-j*.018],[u,.788+j*.142,-.211-j*.018],.013,steel);
      contact(x,z+u,.919,1.148)
    }
    if(i===0){
      cooler(x,z+1.903,a);
      kitBag(f,s===1?-.61:.263,s===1?0x13b7ad:orange)
    }else{
      towel(f,.66*s,s===1?0x159e9e:orange);
      drink(f,-1.16,.495,.108,orange);drink(f,-1.04,.495,.087,0x229da8)
    }
    contact(x,z,1.174,4.308)
  }
  for(const s of [-1,1]){bench(s,1.33,0);bench(s,6.12,1)}
  // Protect the pier with low basalt breakwaters. Every seaward palm
  // grows out of a recessed planting bed with a capped concrete perimeter.
  const greens=[0x194847,0x195953,0x31866c,0x22544e],leafVerts=[],leafTint=[],motion=[];
  function tri(a,b,c,shade,light,tip,phase){
    for(const [p,chroma] of [[a,shade],[b,light],[c,tip]]){
      leafVerts.push(p.x,p.y,p.z);leafTint.push(chroma.r,chroma.g,chroma.b);
      motion.push(p.flex||0,phase)
    }
  }
  function flax(x,y,z,scale){
    const base=V(x,y,z),phase=rand(0,6);
    for(let i=0;i<15;i++){
      const a=i*2.4+phase,len=rand(.24,.56)*scale,reach=len*rand(.32,1);
      const up=len*rand(.4,1.1),w=len*.092;
      const p=V(x+cos(a)*reach,y+up,z+sin(a)*reach);p.flex=.24;
      const l=V(x-sin(a)*w,y+.11*scale,z+cos(a)*w),r=V(x+sin(a)*w,y+.11*scale,z-cos(a)*w);
      const mid=rgb(greens[i%4]);tri(l,base,p,mid,rgb(0x102e37),rgb(0x63966a),phase);
      tri(base,r,p,rgb(0x103538),mid,mid,phase)
    }
  }
  function planter(x,z,w,d,a){
    const {at,block}=frame(x,0,z,a);
    block(0,-1.23,0,w,2.2,d,0x394251,.16);
    block(0,-.243,0,w+.12,.172,d+.1,steel,.052);
    block(0,-.101,0,w-.27,.124,d-.26,0x3e3341,.051);
    for(const s of [-1,1]){
      block(0,-.096,s*(d-.145)*.5,w,.172,.158,0x857a77,.036);
      block((w-.14)*.5*s,-.096,0,.142,.159,d-.28,0x857a77,.028)
    }
    const basalt=[0x584557,0x413953,0x66556a,0x343448];
    for(let i=0;i<21;i++){
      const p=at(rand(-w*.54,w*.54),rand(-1.86,-1.27),-d/2-rand(.02,1.18));
      const g=new T.IcosahedronGeometry(1,0).scale(rand(.67,1.2),rand(.64,1.11),rand(.57,.98));
      add(solids,paint(g,basalt[i%4]),p,new T.Quaternion().setFromEuler(new T.Euler(rand(-.3,.3),rand(0,5),rand(-.4,.4))))
    }
    for(let i=0;i<22;i++){
      const p=at(rand(-w*.47,w*.47),-.076,rand(-d*.36,d*.36));
      flax(...p.toArray(),rand(.72,1.46))
    }
  }
  planter(-7.713,-4.796,6.12,2.16,0);
  planter(8.746,-4.802,5.36,2.18,0);
  for(const s of [-1,1]){
    planter(12.81*s,4.27,5.66,1.739,-s*pi/2);
    for(const x of [4.1,8.9])for(let i=0;i<6;i++)flax(x*s+rand(-.68,.68),-.086,rand(14.55,15.71),rand(.97,1.66))
  }
  function palm(x,z,h,lean,leanZ,scale){
    // Curved trunks are one continuous mesh. Tilted bark scars are
    // painted on the rings rather than overlapping stacks of cylinders.
    const from=V(x,-.25,z);
    const trunk=[],tint=[],N=10,levels=Math.round(h*2.27);
    const bend=u=>V(x+lean*u*u,from.y+(h-from.y)*u,z+leanZ*u*u);
    const edge=(u,k,r)=>{
      const a=k*2*pi/N;
      return bend(u).add(V(cos(a)*r,.047*sin(a*2+u*5),sin(a)*r))
    };
    const bark=[0x563441,0x67404a,0x6a444a,0x633f49];
    let row;
    for(let j=0;j<=levels;j++){
      const u=j/levels,r=(.187-.076*u+.076*Math.exp(-u*16))*scale;
      const pts=Array.from({length:N},(_,k)=>edge(u,k,r*rand(.965,1.036)));
      if(j)for(let k=0;k<N;k++){
        const next=(k+1)%N,lo=rgb(bark[(j+k)%4]),top=rgb(0x452a39);
        for(const [point,col] of [[row[k],lo],[pts[k],top],[pts[next],top],[row[k],lo],[pts[next],top],[row[next],lo]]){
          trunk.push(point.x,point.y,point.z);tint.push(col.r,col.g,col.b)
        }
      }
      row=pts
    }
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(trunk,3));
    g.setAttribute('uv',new T.BufferAttribute(new Float32Array(trunk.length*2/3),2));
    g.setAttribute('color',new T.Float32BufferAttribute(tint,3));
    g.computeVertexNormals();solids.push(g);
    const origin=bend(1);
    beam(bend(1-.39/h),origin.clone().add(V(0,.14,0)),.162*scale,0x2a4039,.235*scale,9);
    const phase=rand(0,2*pi);
    for(let k=0;k<17;k++){
      const u=k/16,a=phase+k*2.4+rand(-.105,.105);
      const horizontal=V(cos(a),0,sin(a)),cross=V(-sin(a),0,cos(a));
      const length=rand(2.58,3.54)*scale*(.86+.25*sin(u*pi));
      const height=(.17+u*3.18)*scale,fall=(rand(1.76,2.66)+.25*sin(u*pi))*scale;
      const sweep=rand(-.53,.53)*scale,twist=rand(-.72,.72),offset=phase+k*.13;
      const path=(t,w=0,drop=0)=>{
        const q=origin.clone().addScaledVector(horizontal,t*length)
          .addScaledVector(cross,w+sweep*t*t);
        // Curl branches away from the backs of the corner floodlights.
        // The extra margin accounts for their slight sway.
        const fromLight=Math.abs(q.x)-8;
        if(fromLight>0&&(z<0||z>14)){
          const gate=Math.min(1,fromLight*.91);
          const edge=(z<0?-3.88:14.11)-origin.z;
          const reach=(q.z-origin.z)/edge;
          if(reach>0)q.z+=gate*edge*(Math.tanh(reach)-reach)
        }
        q.y+=(height*t-fall*t*t)+w*twist*t-drop;
        q.flex=t*t;return q
      };
      const shade=rgb([0x0d2937,0x123644,0x183a40][k%3]);
      const color=rgb([0x0c4851,0x15494e,0x17484a,0x216352][k%4]);
      const rim=rgb([0x337365,0x26695f,0x376f60,0x318572][k%4]);
      const n=z<0?18:16;
      let root=path(0);
      for(let j=0;j<n;j++){
        const t=j/n,q=path((j+1)/n),hump=Math.pow(Math.max(.04,sin((t+.03)*pi)),.66);
        const width=(.06+.34*hump)*scale;
        for(const s of [-1,1]){
          const w=width*rand(.91,1.078),lead=.088+.081*hump+rand(-.014,.016);
          const drop=w*rand(.69,.94),gap=rand(.6,.9)/n;
          const tip=path(t+lead-gap*.5,s*w*.839,drop);
          const edge=path(t+lead+gap*.5,s*w*.888,drop*.95);
          const ridge=path(t+lead+.014,s*w,drop*1.18);
          // Bifacial folded blades with irregular tooth spacing. The stem
          // remains a continuous contour while blade tips separate in wind.
          tri(root,q,ridge,shade,color,rim,offset);
          tri(root,ridge,tip,shade,color,shade,offset);
          tri(q,edge,ridge,color,rim,color,offset)
        }
        root=q
      }
    }
  }
  for(const args of [
      [-6.15,-4.72,6.36,.41,.023,.975],[-9.33,-5.31,8.19,-.45,-.86,1.12],
    [7.54,-4.53,7.27,.28,-.38,1.034],[10.61,-5.16,5.38,.54,-.22,.817],
    [-12.78,3.41,7.61,-.87,-.08,1.01],[12.72,5.04,8.39,.94,.13,1.15],
    [-8.84,15.08,8.17,.54,.11,1.04],[-4.32,15.59,6.13,-.39,.13,.934],
    [4.18,15.32,7.54,.59,.14,1.1],[9.1,15.13,7.02,-.47,.16,.96]
  ])palm(...args);
  join(solids,surface,'fixtures',true);
  join(wire,flat(0xffffff,{map:steelWire,transparent:true,opacity:.678,side:T.DoubleSide,forceSinglePass:true,depthWrite:false}),'fence');
  join(signs,flat(0xffffff,{map:prints}),'club prints');
  join(bulbs,flat(0xffffff,{map:leds}),'floodlights');
  join(halos,flat(0xffffff,{map:lampGlow,blending:T.AdditiveBlending,transparent:true,depthWrite:false}),'light scatter');
  join(shadows,flat(0xffffff,{map:shade,transparent:true,depthWrite:false}),'contact shadows');
  const leaves=new T.BufferGeometry();
  leaves.setAttribute('position',new T.Float32BufferAttribute(leafVerts,3));
  leaves.setAttribute('color',new T.Float32BufferAttribute(leafTint,3));
  leaves.setAttribute('uv',new T.Float32BufferAttribute(motion,2));leaves.computeVertexNormals();
  // Animate in the vertex shader. UV.x is flex from root to tip, UV.y
  // is a frond phase. The caster and the visible leaf share the same wind.
  const tick={value:0};
  const canopy=mesh(leaves,lit(0xffffff,{vertexColors:true,side:T.DoubleSide,roughness:.89}),0,0,0,scene);
  canopy.name='Bay / sea breeze';canopy.castShadow=true;
  canopy.customDepthMaterial=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,side:T.DoubleSide});
  for(const mat of [canopy.material,canopy.customDepthMaterial]){
    mat.onBeforeCompile=shader=>{
      shader.uniforms.uBayTime=tick;
      shader.vertexShader='uniform float uBayTime;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
        #include <begin_vertex>
        float breeze = sin(uBayTime*1.16+uv.y+position.x*0.31+position.z*0.28);
        transformed += vec3(.087*breeze, .041*cos(uv.y+uBayTime*1.28), .023*breeze)*uv.x;
      `)
    }
  }
  return t=>{tick.value=t}
};
