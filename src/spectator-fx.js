// One pool per player. World-space ink remains readable even when a guard
// keeps both feet planted, or a drive and a counter begin on the same tick.
function createWatchPaint(scene){
 const T=THREE,tau=2*Math.PI;
 let seed=9761;
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const palettes=[
   ['#013a42','#00b76a','#27ff8a','#deff3d','#ffffdf'],
   ['#082369','#174dfa','#159fff','#53f7ff','#ecffff'],
   ['#672141','#ed4f26','#ff952b','#ffe85a','#fffce4']
 ];
 function paint(colors){
   const el=document.createElement('canvas');el.width=1024;el.height=256;
   const c=el.getContext('2d');
   // Each half wraps one tapered stroke, with colour at its leading edge.
   for(let j=0;j<2;j++){
     c.save();c.translate(j*512,128);
     for(let k=0;k<colors.length;k++){
       c.fillStyle=colors[k];
       const w=[41,34,25,11,4][k],y=10-k*6,x=20+17*k;
       c.beginPath();c.moveTo(x,y+w*.75);
       c.quadraticCurveTo(235,y-w*1.7,477,y-w*.63);
       c.lineTo(464,y+w*.52);
       c.quadraticCurveTo(258,y+w*.21,x,y+w*.75);c.fill();
       for(let n=0;n<28;n++){
         const a=rand()*370+18,b=y+(rand()-.52)*w*2.35;
         c.beginPath();c.moveTo(a,b);
         c.quadraticCurveTo(a+52,b-6,a+99,b-3);
         c.lineTo(a+77,b+rand()*4);c.fill()
       }
       for(let n=0;n<42;n++){
         const a=40+rand()*423,b=y+(rand()-.5)*208;
         const r=.8+rand()**3*6;
         c.beginPath();c.ellipse(a,b,r*(1+rand()*2.6),r,(rand()-.5)*.49,0,tau);c.fill()
       }
     }
     c.restore()
   }
   const tex=new T.CanvasTexture(el);tex.colorSpace=T.SRGBColorSpace;
   tex.anisotropy=4;return tex
 }
 // Map a strip to the floor and to an open helix. The two gaps in the
 // brush straddle the helix seam, leaving the face and overhead ball clear.
 function strip(floor){
   const g=new T.PlaneGeometry(1,1,80,1),p=g.attributes.position,uv=g.attributes.uv;
   for(let i=0;i<p.count;i++){
     const u=uv.getX(i),v=uv.getY(i),rad=floor?.25+v: .79+.12*v;
     const y=floor?.028:.22+1.05*u+(v-.5)*.94;
     p.setXYZ(i,rad*Math.cos(tau*u),y,rad*Math.sin(tau*u))
   }
   return g
 }
 const maps=palettes.map(paint),ground=strip(true),helix=strip(false);
 const slots=[0,1].map(i=>{
   const root=new T.Group();root.name='Spectator burst '+i;root.visible=false;scene.add(root);
   const add=g=>{
     const m=new T.MeshBasicMaterial({map:maps[0],transparent:true,side:T.DoubleSide,
       forceSinglePass:true,depthWrite:false,toneMapped:false});
     const o=new T.Mesh(g,m);root.add(o);return o
   };
   return {root,foot:add(ground),body:add(helix),age:0,kind:''}
 });
 function start(i,kind,x,z,yaw){
   const s=slots[i],blue=kind==='guard'||kind==='lunge',back=kind==='back';
   s.age=0;s.duration=back?.45:blue?.62:.53;
   s.kind=kind;s.root.visible=true;s.root.position.set(x,0,z);s.root.rotation.y=yaw;
   s.body.material.map=s.foot.material.map=maps[back?2:blue?1:0];
   s.sign=blue?-1:1;
 }
 function update(dt,actors,amount){
   for(const [i,s] of slots.entries()){
     if(!s.root.visible)continue;
     const u=(s.age+=dt)/s.duration;
     if(u>=1||!amount){s.root.visible=false;continue}
     const attack=1-(1-u)**3,fade=amount*Math.min(1,(1-u)*2.5);
     const p=actors[i].root.position,guard=s.kind==='guard';
     const r=(.4+attack*.66)*(guard?1.18:1);
     s.foot.scale.set(r,1,r);s.foot.rotation.y=attack*3.1*s.sign;
     s.foot.material.opacity=fade;
     s.body.position.copy(p).sub(s.root.position).applyAxisAngle(s.root.up,-s.root.rotation.y);
     s.body.position.y=.12+u*.16;
     s.body.rotation.y=s.sign*attack*6.7;
     const a=.5+Math.sin(Math.PI*u)*.27+attack*.24;
     s.body.scale.set(a,guard?1.15:.81,a);
     s.body.material.opacity=fade*(guard?.98:.89)
   }
 }
 return {start,update,reset(){for(const s of slots)s.root.visible=false}}
}
