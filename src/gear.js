/* Metric hoop, woven net and pebbled game ball. World origin is under the rim. */
window.createGear = function () {
  const T=THREE, V=(...a)=>new T.Vector3(...a), pi=Math.PI, tau=2*pi;
  const hoop=new T.Group(), R=.12, H=3.05, hoopR=.236, tubeR=.0105;
  let seed=127;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const surface=(color,roughness=.54,metalness=.1,props={})=>
    new T.MeshStandardMaterial({color,roughness,metalness,...props});
  function sheet(w,h){
    const c=document.createElement('canvas'); c.width=w;c.height=h;
    return c.getContext('2d');
  }
  function map(ctx,color=true) {
    const tex=new T.CanvasTexture(ctx.canvas);
    tex.wrapS=T.RepeatWrapping;
    tex.anisotropy=4;
    if(color) tex.colorSpace=T.SRGBColorSpace;
    return tex;
  }

  // Distances to two great circles and the double curved channels, on a unit sphere.
  function groove(x,y,z) {
    return Math.min(Math.abs(y),Math.abs(z),Math.abs(Math.abs(x)-(.22+.39*z*z)));
  }
  function createLeather() {
    const w=2560,h=w/2,k=w/tau;
    const c=sheet(w,h),b=sheet(w,h);
    c.fillStyle='#ed5b20';c.fillRect(0,0,w,h);
    b.fillStyle='#747474';b.fillRect(0,0,w,h);
    // Stagger the pebbles in rings, contracting the counts toward each pole.
    const spacing=8.5;
    for(let i=0;i<176;i++){
      const y=h*(i+.5)/176, radius=Math.sin(y*pi/h), n=Math.round(w*radius/spacing);
      if(n<10)continue;
      const dx=w/n, start=random();
      for(let j=0;j<n;j++){
        const px=(j+start+random()*.19)*dx, py=y+(random()-.5)*1.6, a=3.1+random()*.8;
        c.fillStyle=['#fd742b','#fb6c25','#fe7226','#f86824','#fb7029'][Math.floor(random()*5)];
        for(const ctx of [c,b]){
          ctx.beginPath();ctx.ellipse(px,py,a/radius,a,0,0,tau);
          if(ctx===b)ctx.fillStyle='#cacaca';
          ctx.fill();
        }
      }
    }
    const ink='#241d24';
    function logo(x){
      c.save(); c.translate(x,h/2);c.fillStyle=ink;c.textAlign='center';
      c.font='900 italic 86px "Arial Black", Arial, sans-serif';
      c.fillText('RIMSHIFT',-6,-70,370);
      c.fillRect(-168,-52,336,4);
      c.font='bold 17px Arial'; c.fillText('P R O    /    O U T D O O R      •      R S 7',0,-25);
      c.save(); c.translate(0,-184); c.transform(1,0,-.55,1,0,0);
      for(let i=-1;i<=1;i++) c.fillRect(i*37-14,-19,27,38);c.restore();
      c.font='italic 900 46px Arial'; c.fillText('7',0,95);
      c.strokeStyle=ink; c.lineWidth=4;c.beginPath();c.arc(0,79,33,0,tau);c.stroke();
      c.font='bold 13px Arial';c.fillText('OFFICIAL SIZE & WEIGHT',0,141);
      c.fillStyle='#521f0b';c.beginPath();c.arc(0,209,13,0,tau);c.fill();
      c.fillStyle='#191418';c.beginPath();c.arc(0,209,6,0,tau);c.fill();
      c.restore();
    }
    logo(w/4);logo(3*w/4);
    // Paint the dark channel core, the raised leather edge and a recessed bevel.
    const img=c.getImageData(0,0,w,h), height=b.getImageData(0,0,w,h);
    const sn=new Float32Array(w),cs=new Float32Array(w);
    for(let i=0;i<w;i++){sn[i]=Math.sin(i/k);cs[i]=-Math.cos(i/k)}
    for(let j=0;j<h;j++){
      const y=Math.cos(j/k),r=Math.sin(j/k);
      for(let i=0;i<w;i++){
        const idx=(j*w+i)*4,d=groove(cs[i]*r,y,sn[i]*r);
        if(d>.039)continue;
        const edge=Math.min(1,Math.max(0,(d-.021)/.016));
        const light= d<.015 ? 0 : d<.019 ? .18 : d<.023 ? .05 : d<.03 ? .60 : 1;
        const f=light*(.75+.25*edge);
        img.data[idx]=img.data[idx]*f+(1-f)*28;
        img.data[idx+1]=img.data[idx+1]*f+(1-f)*23;
        img.data[idx+2]=img.data[idx+2]*f+(1-f)*27;
        const a=height.data[idx]*edge+(1-edge)*(d<.016 ? 44:18);
        height.data[idx]=height.data[idx+1]=height.data[idx+2]=a;
      }
    }
    c.putImageData(img,0,0);b.putImageData(height,0,0);
    return surface(0xffffff,.64,.015,{map:map(c),bumpMap:map(b,false),bumpScale:.00125});
  }
  const leather=createLeather(), skin=new T.SphereGeometry(R,192,128);
  const vertices=skin.attributes.position;
  for(let i=0;i<vertices.count;i++){
    const p=V().fromBufferAttribute(vertices,i);
    const d=groove(p.x/R,p.y/R,p.z/R),f=1-.009*Math.max(0,1-(d/.032)**2);
    vertices.setXYZ(i,p.x*f,p.y*f,p.z*f);
  }
  skin.computeVertexNormals();
  function makeBall(){
    const group=new T.Group(), ball=new T.Mesh(skin,leather);
    ball.castShadow=ball.receiveShadow=true;group.add(ball);return group;
  }

  const navy=surface(0x152840,.44,.28),rubber=surface(0x213856,.8,.025),stripe=surface(0xff6a28),
    ivory=surface(0xfff8ee,.45,.12,{emissive:0x2a211d}),steel=surface(0x8c9aaa,.31,.52),
    rim=surface(0xff4015,.34,.19,{emissive:0x5f1003});
  const buckets=new Map();
  function part(geometry,material,x,y,z,rotation){
    const g=geometry.index ? geometry.toNonIndexed():geometry;
    if(rotation)g.applyQuaternion(rotation);
    g.translate(x,y,z);
    if(!buckets.has(material)) buckets.set(material,[]);
    buckets.get(material).push(g);
  }
  function box(x,y,z,w,h,d,m,r){
    part(r?new T.RoundedBoxGeometry(w,h,d,2,r):new T.BoxGeometry(w,h,d),m,x,y,z);
  }
  const fromY=v=>new T.Quaternion().setFromUnitVectors(V(0,1,0),v.normalize());
  function bar(a,b,r,m,rect=false) {
    const delta=b.clone().sub(a),center=a.clone().add(b).multiplyScalar(.5);
    const g=rect ? new T.BoxGeometry(r*2,delta.length(),r*2):new T.CylinderGeometry(r,r,delta.length(),10);
    part(g,m,center.x,center.y,center.z,fromY(delta));
  }
  const pole=-2.25;
  box(0,.045,pole,.75,.09,.75,navy,.025);
  box(0,1.81,pole,.224,3.54,.224,navy,.02);
  box(0,1.08,pole,.44,2.1,.44,rubber,.05);
  for(const s of [-1,1]){
    for(const z of [-1,1])bar(V(.29*s,.09,pole+.29*z),V(.29*s,.115,pole+.29*z),.036,steel);
    box(.155*s,1.08,pole+.217,.01,1.98,.01,navy);
    bar(V(.075*s,2.67,pole),V(.74*s,3.12,-.455),.024,steel);
    bar(V(.075*s,3.48,pole),V(.74*s,3.84,-.455),.024,steel);
    box(.74*s,3.48,-.455,.043,.8,.055,navy);
    for(const y of [3.12,3.84])box(.74*s,y,-.418,.09,.095,.03,navy,.01);
  }
  for(const y of [.23,.28,1.97])box(0,y,pole,.448,.025,.448,stripe,.012);
  for(const y of [2.28,3.36])box(0,y,pole,.234,.11,.234,steel,.01);
  for(const y of [2.38,3.44])bar(V(0,y,pole),V(0,y<3?2.99:3.44,-.45),.072,navy,true);
  box(0,3.27,-.452,.19,.66,.112,navy);
  const print=sheet(256,1024);
  print.save();print.translate(128,512);print.rotate(-pi/2);print.fillStyle='#fff4e0';
  print.font='italic 900 132px "Arial Black",Arial';print.textAlign='center';
  print.fillText('RIMSHIFT',-54,48,768);print.fillStyle='#ff6535';
  print.transform(1,0,-.45,1,0,0);
  for(let x=352;x<500;x+=52)print.fillRect(x,-54,34,101);
  print.restore();
  const badge=new T.Mesh(new T.PlaneGeometry(.31,1.24),
    new T.MeshBasicMaterial({map:map(print),transparent:true,alphaTest:.4}));
  badge.position.set(0,1.095,pole+.222);hoop.add(badge);

  // The glass face lies 37.5 cm behind the rim centre.
  const sheetGlass=sheet(1024,600);
  sheetGlass.fillStyle='rgba(134,219,249,.18)';sheetGlass.fillRect(0,0,1024,600);
  for(const [x,w] of [[35,48],[99,16],[840,112],[972,23]]){
    sheetGlass.fillStyle='rgba(255,255,255,.14)';
    sheetGlass.beginPath();sheetGlass.moveTo(x,0);sheetGlass.lineTo(x+w,0);
    sheetGlass.lineTo(x+w-340,600);sheetGlass.lineTo(x-340,600);sheetGlass.fill();
  }
  const glass=new T.Mesh(new T.PlaneGeometry(1.8,1.05),
      new T.MeshBasicMaterial({map:map(sheetGlass),transparent:true,side:T.DoubleSide,depthWrite:false,forceSinglePass:true}));
  glass.position.set(0,3.425,-.39);hoop.add(glass);
  for(const s of [-1,1]){
    box(.896*s,3.425,-.405,.033,1.061,.063,navy,.008);
    box(.85*s,3.425,-.373,.037,.985,.004,ivory);
    box(.275*s,3.25,-.373,.046,.446,.004,ivory);
    box(0,3.425+.518*s,-.405,1.82,.036,.063,navy,.008);
    box(0,3.425+.473*s,-.373,1.713,.039,.004,ivory);
    box(0,3.25+.2*s,-.373,.58,.046,.004,ivory);
    box(.886*s,3.07,-.401,.062,.36,.106,rubber,.015);
    box(.737*s,2.9,-.35,.17,.078,.025,stripe,.008);
    for(let y of [3.12,3.84])bar(V(s*.74,y,-.41),V(s*.74,y,-.363),.021,steel);
  }
  box(0,2.898,-.4,1.836,.094,.111,rubber,.015);
  box(0,2.996,-.356,.186,.126,.036,rim,.008);
  box(0,3.035,-.297,.14,.031,.13,rim,.008);
  for(let s of [-1,1]){
    bar(V(.06*s,2.965,-.34),V(.11*s,3.045,-.208),.009,rim);
    for(let y of [2.968,3.025])bar(V(.071*s,y,-.349),V(.071*s,y,-.33),.009,steel);
  }
  part(new T.TorusGeometry(hoopR,tubeR,12,96).rotateX(pi/2),rim,0,H,0);
  function polar(i,y,r){return V(Math.sin(tau*i/12)*r,y,Math.cos(tau*i/12)*r)}
  for(let i=0;i<12;i++){
    const p=polar(i,H-.013,hoopR);
    part(new T.TorusGeometry(.009,.0027,6,12).rotateY(i*tau/12),rim,p.x,p.y,p.z);
  }
  for(const [material,components] of buckets){
    const mesh=new T.Mesh(T.mergeGeometries(components),material);
    mesh.castShadow=mesh.receiveShadow=true;hoop.add(mesh);
    for(const g of components)g.dispose();
  }
  buckets.clear();
  const standardGlass=glass.material;
  // Retain original material objects on the bay and meadow racks.
  const wraps=hoop.children.filter(o=>[rubber,navy,steel,stripe].includes(o.material))
    .map(mesh=>({mesh,base:mesh.material,coated:null}));
  // Separate campus fittings share a single draw. Contact planes stay fixed.
  const satin=surface(0xb9c0ba,.34,.61);
  for(const s of [-1,1]){
    for(const y of [3.12,3.84]){
      box(s*.74,y,-.454,.104,.121,.043,satin,.008);
      part(new T.CylinderGeometry(.035,.035,.008,20).rotateX(pi/2),satin,s*.74,y,-.37);
      part(new T.CylinderGeometry(.016,.016,.012,6).rotateX(pi/2),satin,s*.74,y,-.358);
    }
    for(const v of [-1,1]){
      part(new T.CylinderGeometry(.026,.026,.022,6),satin,s*.29,.124,pole+v*.29);
      part(new T.CylinderGeometry(.012,.012,.014,12),satin,s*.29,.141,pole+v*.29);
    }
    box(.215*s,1.978,pole+.206,.026,.041,.018,satin,.004);
    bar(V(.075*s,2.67,pole),V(.116*s,2.697,pole+.108),.033,satin);
    bar(V(.075*s,3.48,pole),V(.116*s,3.502,pole+.108),.033,satin)
  }
  const fittings=new T.Mesh(T.mergeGeometries(buckets.get(satin)),satin);
  fittings.receiveShadow=true;fittings.visible=false;hoop.add(fittings);
  buckets.clear();
  // Continuous strands share their knots. Deform the bottom rings in the
  // direction of travel while leaving all twelve steel fastenings stationary.
  const cables=[],levels=[.018,.081,.144,.202,.258,.313,.37,.429];
  const radii=[.236,.221,.191,.157,.137,.129,.125,.129];
  function knot(i,j){
    return polar(i+(j%2)*.5,-levels[j],radii[j]);
  }
  for(let i=0;i<12;i++){
    for(let j=0;j<levels.length-1;j++){
      for(const s of [-1,1]){
        const a=knot(i,j),b=knot(i+(j%2?1:0)+(s<0?-1:0),j+1);
        const mid=a.clone().lerp(b,.5), diff=b.clone().sub(a);
        cables.push(new T.CylinderGeometry(.0029,.0029,diff.length()+.002,5,1,true)
          .applyQuaternion(fromY(diff)).translate(mid.x,mid.y,mid.z));
      }
    }
    for(let j=1;j<levels.length;j++){
      const a=knot(i,j);
      cables.push(new T.CylinderGeometry(.0053,.005,.011,5).translate(a.x,a.y,a.z));
    }
  }
  const ropes=T.mergeGeometries(cables);
  const net=new T.Mesh(ropes,surface(0xfffcf4,.76,0,{emissive:0x655957}));
  net.position.y=H;hoop.add(net);
  const points=ropes.attributes.position,rest=points.array.slice();
  const swing=V(),impulse=V(),push=V();
  let inside=false,bloom=0,netMoved=false;
  function animate(t,dt) {
    if(!netMoved)return;
    const h=Math.min(.04,dt);
    impulse.addScaledVector(swing,-h*143).multiplyScalar(Math.exp(-7*h));
    swing.addScaledVector(impulse,h);bloom*=Math.exp(-h*12);
    if(swing.lengthSq()+impulse.lengthSq()+bloom*bloom<.0000005){
      points.array.set(rest);points.needsUpdate=true;netMoved=false;return;
    }
    for(let i=0;i<rest.length;i+=3){
      const x=rest[i],y=rest[i+1],z=rest[i+2];
      const f=Math.max(0,(-y-.021)/.41);
      const widen=1+f*bloom*.37;
      points.array[i]=x*widen+f*swing.x;
      points.array[i+1]=y+f*swing.y;
      points.array[i+2]=z*widen+f*swing.z;
    }
    points.needsUpdate=true;
  }
  const colliders=[
    [-.918,2.85,-.46,.918,2.945,-.344],
    [-.91,2.945,-.44,.91,3.966,-.375],
    [-.093,2.93,-.365,.093,3.052,-.235],
    [-.224,0,pole-.224,.224,2.14,pole+.224],
    [-.118,2.14,pole-.118,.118,3.6,pole+.118],
    [-.375,0,pole-.375,.375,.09,pole+.375],
    [-.092,2.94,-.508,.092,3.6,-.435]
  ].map(c=>new T.Box3(V(...c.slice(0,3)),V(...c.slice(3))));
  const arms=[new T.Line3(V(0,2.38,pole),V(0,2.99,-.45)),new T.Line3(V(0,3.44,pole),V(0,3.44,-.45))];
  const stays=[];
  for(const s of [-1,1]){
    stays.push(new T.Line3(V(.075*s,2.67,pole),V(.74*s,3.12,-.455)),
      new T.Line3(V(.075*s,3.48,pole),V(.74*s,3.84,-.455)));
    colliders.push(new T.Box3(V(.74*s-.023,3.04,-.484),V(.74*s+.023,3.89,-.42)));
  }
  const q=V(),n=V();
  function collide(pos,vel,rad,e,friction){
    n.copy(pos).sub(q);
    const d2=n.lengthSq();
    if(d2>=rad*rad || d2<1e-14)return false;
    const d=Math.sqrt(d2); n.multiplyScalar(1/d);
    pos.addScaledVector(n,rad-d+.000001);
    const vn=n.dot(vel);
    if(vn>=0)return false;
    vel.multiplyScalar(friction).addScaledVector(n,-vn*(friction+e));
    return true;
  }
  function step(pos,vel,dt){
    const steps=Math.max(1,Math.ceil(dt*(vel.length()+9.81*dt)/.035)),h=dt/steps;
    let event='';
    for(let i=0;i<steps;i++){
      const oldY=pos.y;
      pos.addScaledVector(vel,h);pos.y-=4.905*h*h;vel.y-=9.81*h;
      if(pos.y<R){
        pos.y=R;
        if(vel.y<0){
          vel.y=vel.y<-.3 ? -.75*vel.y:0;
          vel.x*=.93;vel.z*=.93;event='floor';
        }
      }
      if(pos.z<-.105 && pos.z>pole-.51 && Math.abs(pos.x)<1.05){
        for(const b of colliders){
          b.clampPoint(pos,q);
          if(collide(pos,vel,R,.69,.955))event='board';
        }
        if(pos.y>2.16 && Math.abs(pos.x)<.21){
          for(const line of arms){
            line.closestPointToPoint(pos,true,q);
            if(collide(pos,vel,R+.072,.55,.95))event='board';
          }
        }
        if(pos.z<-.31 && pos.y>2.5){
          for(const line of stays){
            line.closestPointToPoint(pos,true,q);
            if(collide(pos,vel,R+.024,.55,.95))event='board';
          }
        }
      }
      if(pos.y>H+.16||pos.y<H-.57||Math.abs(pos.z)>.42||Math.abs(pos.x)>.42){
        inside=false;continue;
      }
      let r=Math.hypot(pos.x,pos.z);
      if(r>.00001 && Math.abs(pos.y-H)<R+tubeR){
        q.set(pos.x*hoopR/r,H,pos.z*hoopR/r);
        if(collide(pos,vel,R+tubeR,.61,.955)){
          event='rim';netMoved=true;impulse.addScaledVector(n,-.072);
        }
        r=Math.hypot(pos.x,pos.z);
      }
      if(oldY>=H && pos.y<H && r<hoopR-R && vel.y<0){
        event='goal';inside=true;netMoved=true;
        impulse.set(vel.x*.13,-.91,vel.z*.13).clampLength(0,1.4);
      }
      if(inside){
        const f=Math.min(1,Math.max(0,(H-pos.y)/.22));
        const drag=Math.exp(-h*(41+18*f));
        vel.x*=drag;vel.z*=drag;vel.y*=Math.exp(-h*4.2*f);
        push.set(pos.x,0,pos.z);
        vel.addScaledVector(push,-192*f*h);
        impulse.addScaledVector(push,102*h*f);
        bloom=Math.max(bloom,f);
      }else if(pos.y<H-.09 && pos.y>H-.46 && r<.30 && r>.12){
        // Exterior net contact is soft. Transfer only the inward velocity.
        const inward=(vel.x*pos.x+vel.z*pos.z)/r;
        if(inward<0){
          push.set(pos.x/r,0,pos.z/r).multiplyScalar(inward);
          vel.addScaledVector(push,-Math.min(1,h*20));
          impulse.addScaledVector(push,h*4);netMoved=true;
        }
      }
    }
    return event;
  }
  function swish(){netMoved=true;bloom=1;impulse.set(0,-.91,0)}
  function setCourt(id,board){
    glass.material=board||standardGlass;fittings.visible=id==='baita';
    for(const item of wraps){
      if(board&&!item.coated)item.coated=board.userData.finish(item.base,item.base===rubber?'wrap':item.base===steel?'steel':'paint');
      item.mesh.material=board?item.coated:item.base
    }
    const meadow=id==='vale',school=id==='baita';
    badge.visible=!school;
    navy.color.setHex(school?0x125046:meadow?0x123930:0x152840);
    rubber.color.setHex(school?0x146257:meadow?0x196046:0x213856);
    steel.color.setHex(school?0xe2e4d7:0x8c9aaa);
    stripe.color.setHex(school?0xe1e6da:meadow?0xffbe38:0xff6a28);
    if(board)for(const item of wraps)item.coated.color.copy(item.base.color);
  }
  function settleNet(){
    inside=false;impulse.set(0,0,0);swing.set(0,0,0);bloom=0;
    if(netMoved){points.array.set(rest);points.needsUpdate=true;netMoved=false}
  }
  return {hoop,makeBall,step,animate,swish,setCourt,settleNet};
};


