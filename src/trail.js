// Fast, world-space paint strokes. All ribbons and flicks share a dynamic mesh.
window.createTrail = function(scene) {
  const T=THREE, V=()=>new T.Vector3(), clamp=x=>Math.max(0,Math.min(1,x));
  let seed=9421;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  function brush() {
    const paper=document.createElement('canvas');
    paper.width=512;paper.height=128;
    const c=paper.getContext('2d');
    c.strokeStyle='#fff';c.lineCap='round';
    function bristle(y,length,width,drift,start=0) {
      c.lineWidth=width;c.beginPath();c.moveTo(start,y);
      c.bezierCurveTo(100,y+drift*.7,290,y-4+drift,length,y+drift);
      c.stroke();
    }
    for(let i=0;i<148;i++) {
      const u=rand()*2-1;
      c.globalAlpha=.5+rand()*.5;
      bristle(64+43*u,506-125*Math.abs(u)-rand()*165,1+rand()*7,rand()*13-5);
    }
    for(let i=0;i<88;i++){
      const u=rand()*2-1;
      c.globalAlpha=.45+rand()*.54;
      bristle(64+u*51,509-rand()*130,.8+rand()*2,rand()*8-4,rand()*230);
    }
    c.globalCompositeOperation='destination-out';
    for(let i=0;i<48;i++){
      c.globalAlpha=.15+rand()*.72;
      bristle(64+96*(rand()-.5),512,.3+rand()*1.7,rand()*4,rand()*300+70);
    }
    const tex=new T.CanvasTexture(paper);
    tex.anisotropy=4;return tex;
  }

  const geo=new T.BufferGeometry(), capacity=4096;
  function channel(key,size){
    const a=new T.BufferAttribute(new Float32Array(size*capacity),size);
    geo.setAttribute(key,a.setUsage(T.DynamicDrawUsage));return a;
  }
  const pos=channel('position',3),uv=channel('uv',2),rgba=channel('color',4);
  const elements=new T.BufferAttribute(new Uint16Array(capacity*3),1).setUsage(T.DynamicDrawUsage);
  geo.setIndex(elements);
  const paint=new T.MeshBasicMaterial({map:brush(),vertexColors:true,
    transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true,toneMapped:false,
    fog:false,alphaTest:.008});
  const mesh=new T.Mesh(geo,paint);
  mesh.name='Kinetic brushwork';mesh.renderOrder=3;mesh.frustumCulled=false;mesh.visible=false;
  scene.add(mesh);
  const color=h=>new T.Color(h);
  const cyan=color(0x67fcff),indigo=color(0x4b25ff),green=color(0x04ff88),lime=color(0xc9ff22),pine=color(0x00c880),mint=color(0xebffbf),
        red=color(0xff3411),gold=color(0xffcf14),cream=color(0xfff793),orange=color(0xff7013);
  const view=V(),eye=V(),a=V(),b=V(),axis=V(),offset=V(),fwd=V(),lastNormal=V();
  let ni=0,nv=0;
  function pair(p,w,u,c,d,k,alpha,connect){
    const i=nv;nv+=2;
    pos.setXYZ(i,p.x-w.x,p.y-w.y,p.z-w.z);
    pos.setXYZ(i+1,p.x+w.x,p.y+w.y,p.z+w.z);
    uv.setXY(i,u,0);uv.setXY(i+1,u,1);
    const r=c.r+(d.r-c.r)*k,g=c.g+(d.g-c.g)*k,blue=c.b+(d.b-c.b)*k;
    rgba.setXYZW(i,r,g,blue,alpha);rgba.setXYZW(i+1,r,g,blue,alpha);
    if(connect){
      elements.setXYZ(ni,i-2,i-1,i);
      elements.setXYZ(ni+3,i,i-1,i+1);ni+=6;
    }
  }
  // Ring buffers preserve a short arc independently of frame rate.
  const N=64;
  function track(life,shot=false){
    return {life,shot,count:0,start:0,run:false,rate:0,origin:V(),
      points:Array.from({length:N},()=>({p:V(),dir:V(),age:0,phase:0}))};
  }
  const home=track(.4),away=track(.4),fire=track(.34,true),tracks=[home,away,fire];
  const flecks=Array.from({length:132},()=>({age:1,life:0,p:V(),vel:V()}));
  let next=0;
  function scatter(tr,s,count){
    for(let i=0;i<count;i++){
      const q=flecks[next++%flecks.length],u=rand()<.5?-1:1;
      q.age=0;q.life=.14+rand()*(tr.shot?.18:.32);q.p.copy(s.p);
      q.radius=.011+rand()**2*(tr.shot?.036:.075);
      q.c=tr.shot?(rand()<.5?gold:orange):tr.blue?cyan:[mint,lime,green][i%3];
      q.ground=!tr.shot&&rand()<.53;
      if(tr.shot) {
        q.vel.set(rand()*2-1,rand()*2.4-1,rand()*2-1).addScaledVector(s.dir,-1.7);
      }else{
        const out=u*(.4+rand()*2.7);
        q.p.y=q.ground?.043:.56+rand()*.85;
        q.p.x+=s.dir.z*u*.29;q.p.z-=s.dir.x*u*.29;
        q.vel.set(s.dir.z*out,q.ground?rand()*1.8:rand()*3-1,-s.dir.x*out).addScaledVector(s.dir,-rand()*2.7);
      }
    }
  }
  function advance(tr,p,active,dt,t){
    if(tr.shot&&active&&!tr.run)tr.count=0;
    for(let j=0;j<tr.count;j++){
      const s=tr.points[(tr.start+j)%N];
      s.age+=dt;
      if(s.age>=tr.life){tr.count=j;break}
    }
    if(active){
      const prev=tr.points[tr.start];
      if(!tr.run || prev.p.distanceToSquared(p)>2.25)tr.count=0;
      if(!tr.count||prev.age>.007||prev.p.distanceToSquared(p)>.0036){
        tr.start=(tr.start+N-1)%N;tr.count=Math.min(N,tr.count+1);
        const s=tr.points[tr.start];s.p.copy(p);s.age=0;s.phase=t;
        s.dir.subVectors(p,tr.count===1?tr.origin:prev.p);
        if(s.dir.lengthSq()<.00001)s.dir.copy(prev.dir);
        if(s.dir.lengthSq()<.00001)s.dir.set(0,0,-1);
        s.dir.normalize();
        if(tr.count===2)prev.dir.copy(s.dir);
        tr.rate+=dt*(tr.shot?42:145)+(!tr.run&&!tr.shot?13:0);
        const qty=Math.floor(tr.rate);tr.rate-=qty;scatter(tr,s,qty);
      }else prev.p.copy(p);
    }
    tr.run=active;tr.origin.copy(p);
  }
  function stroke(tr,y,side,width,ilk,head,tail,opacity){
    const shot=tr.shot;
    if(tr.count<2)return;
    for(let j=0;j<tr.count;j++){
      const s=tr.points[(tr.start+j)%N],u=s.age/tr.life;
      const wobble=Math.sin(21*s.phase+side*7);
      a.copy(s.p);
      if(!shot){
        const dist=side*(1+.16*wobble+.53*u*u);
        a.x+=s.dir.z*dist;a.z-=s.dir.x*dist;
        a.y=y+(ilk===0?0:.085*wobble+.20*u);
      }
      view.subVectors(eye,a);
      if(ilk===0)axis.set(s.dir.z,0,-s.dir.x);
      else{
        axis.crossVectors(view,s.dir);
        if(axis.lengthSq()<.0001)axis.set(1,0,0);
        else axis.normalize();
        if(j&&axis.dot(lastNormal)<0)axis.negate();
        lastNormal.copy(axis);
      }
      if(shot)a.addScaledVector(axis,side*(.28+u)*(1+.12*wobble));
      const tip=shot?.54+.46*Math.min(1,u*7):.06+.94*Math.sqrt(Math.min(1,u*6.4));
      const size=width*(.94+.06*wobble)*(1-.69*u)*tip;
      const near=clamp((view.length()-(shot?.9:.5))/(shot?.82:.48));
      const end=tr.run?1:clamp(1-tr.points[tr.start].age/tr.life);
      const alpha=opacity*near*end*(1-u*u*u)*(j===tr.count-1?0:1);
      pair(a,offset.copy(axis).multiplyScalar(size),u,head,tail,Math.min(1,1.3*u),alpha,j>0);
    }
  }
  function reset(){
    for(const tr of tracks){tr.count=0;tr.run=false;tr.rate=0;tr.origin.set(0,0,0)}
    for(const q of flecks)q.age=q.life;
    mesh.visible=false;
  }
  function update({dt,t,me,ai,ball,air,attack=true,training,dash,aiDash,goal,blocked=false,eyePosition}){
    if(eyePosition)eye.copy(eyePosition);else{eye.copy(me);eye.y+=1.69}
    ni=nv=0;
    home.blue=!attack;away.blue=attack;
    advance(home,me,dash>0,dt,t);
    if(!training)advance(away,ai,aiDash>0,dt,t);
    else away.count=0;
    advance(fire,ball,air&&!goal&&ball.y>1.3,dt,t);
    for(const tr of tracks){
      if(tr.shot||!tr.count)continue;
      const head=tr.blue?cyan:green,tail=tr.blue?indigo:pine,edge=tr.blue?cream:lime;
      stroke(tr,.024,0,.79,0,head,tail,.75);
      for(let d=-1;d<=1;d+=2){
        stroke(tr,.032,.29*d,.122,0,mint,edge,.95);
        stroke(tr,.037,.58*d,.046,0,edge,head,.95);
        stroke(tr,1+.12*d,.33*d,.28,1,head,tail,.96);
        stroke(tr,1.06+.12*d,.34*d,.072,1,mint,edge,.96);
        stroke(tr,1.21+.12*d,.47*d,.042,1,edge,head,.96);
      }
    }
    const tipInk=blocked?cyan:orange,tailInk=blocked?indigo:red;
    stroke(fire,0,0,.253,1,tipInk,tailInk,.25);
    stroke(fire,0,0,.167,1,tipInk,tailInk,.98);
    stroke(fire,0,.014,.078,1,cream,blocked?cyan:gold,.99);
    stroke(fire,0,-.135,.018,1,blocked?mint:gold,tipInk,.93);
    stroke(fire,0,.134,.023,1,blocked?mint:gold,tipInk,.9);
    for(const q of flecks){
      if(q.age>=q.life)continue;
      q.age+=dt;q.p.addScaledVector(q.vel,dt);q.vel.y-=4.6*dt;
      if(q.p.y<.03){q.p.y=.03;q.vel.y=0}
      const u=clamp(q.age/q.life),r=q.radius*(1-u*u);
      view.subVectors(eye,q.p);
      const alpha=clamp((view.length()-.52)*2)*(1-u**4);
      if(alpha<.01)continue;
      fwd.copy(q.vel).normalize();
      axis.crossVectors(view,fwd).normalize().multiplyScalar(r);
      a.copy(q.p).addScaledVector(fwd,r);
      b.copy(q.p).addScaledVector(fwd,-r*4.6);
      pair(a,axis,0,q.c,q.c,0,alpha,false);
      pair(b,axis.multiplyScalar(.09),.98,q.c,q.c,0,alpha,true);
    }
    mesh.visible=ni>0;
    if(ni){
      geo.setDrawRange(0,ni);
      pos.needsUpdate=uv.needsUpdate=rgba.needsUpdate=elements.needsUpdate=true;
    }
  }
  return {update,reset};
};

