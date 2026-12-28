// One cosmetic per scene. Kept outside the skin cache and the collision hierarchy.
window.createCrown=function(scene){
 const T=THREE,{PI,sin,cos,hypot}=Math;
 const root=new T.Group();
 root.name='Room champion';root.visible=false;scene.add(root);
 // Warm/cool facets remain legible on shaded courts as well as against the sky.
 const positions=[],colors=[],tint=new T.Color();
 function tri(a,b,c,hex){
   positions.push(...a,...b,...c);tint.setHex(hex);
   for(let j=0;j<3;j++)colors.push(tint.r,tint.g,tint.b)
 }
 function face(a,b,c,d,hex){tri(a,b,c,hex);tri(a,c,d,hex)}
 const p=(angle,r,y,dx=0)=>[sin(angle)*r+cos(angle)*dx,y,cos(angle)*r-sin(angle)*dx];
 const step=PI/3;
 const shades=[0xc47009,0xffd64b,0xffac0a,0xffef8e,0xffb312,0xffd24f];
 const band=[[.132,0,.146,.008,0x9f4f03],[.146,.008,.148,.016,0xffed87],
   [.148,.016,.144,.024,0xf2970d],[.144,.024,.145,.037,0x8c4009],
   [.145,.037,.151,.044,0xffe98a],[.151,.044,.148,.051,0xffb926]];
 for(let i=0;i<36;i++){
   const a=i*step/6,b=a+step/6;
   for(const [r,y,s,z,c] of band)
     face(p(a,r,y),p(b,r,y),p(b,s,z),p(a,s,z),i%9===2?0xffef99:c);
   face(p(a,.132,0),p(a,.119,.007),p(b,.119,.007),p(b,.132,0),0xa25206);
   face(p(a,.119,.007),p(b,.119,.007),p(b,.125,.051),p(a,.125,.051),0xc96a0d)
 }
 for(let i=0;i<6;i++){
   const a=i*step,top=i%3?.14:.174;
   const peak=p(a,.187,top),mid=p(a,.164,.071);
   for(const s of [-1,1]){
     const b=a+s*step*.5;
     const left=p(b,.148,.051),notch=p(b,.155,.077);
     tri(mid,left,notch,0xffbb17);
     tri(mid,notch,peak,s<0?0xffe14e:0xf18a0b);
     tri(mid,p(a,.148,.05),left,shades[(i+3+s)%6]);
     face(peak,notch,p(b,.146,.08),p(a,.18,top+.001),0xfff5aa);
     face(p(a,.125,.051),p(b,.125,.051),p(b,.146,.08),p(a,.18,top+.001),0xc47909);
     face(p(a,.125,.051),p(b,.125,.051),left,p(a,.148,.051),0xf5a815)
   }
   // Bezel, four-cut garnet and a gilded lozenge on each finial.
   for(const [r,y,w,h,depth,palette] of [
     [.173,.078,.032,.044,.008,[0xfff5bf,0xffdc55,0x974009,0xffc43d]],
     [.182,.078,.021,.029,.012,[0xff9473,0xfc2844,0x840a32,0xc80c35]],
     [.189,top,.013,.017,.007,[0xfffcba,0xffcd39,0xe38604,0xfff5af]]
   ]){
     const edge=[p(a,r,y,w),p(a,r,y+h),p(a,r,y,-w),p(a,r,y-h)];
     for(let k=0;k<4;k++)tri(edge[k],edge[(k+1)%4],p(a,r+depth,y),palette[k])
   }
 }
 const geometry=new T.BufferGeometry();
 geometry.setAttribute('position',new T.Float32BufferAttribute(positions,3));
 geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));
 const metal=new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide,transparent:true,forceSinglePass:true});
 const mesh=new T.Mesh(geometry,metal);root.add(mesh);
 function light(star){
   const canvas=document.createElement('canvas');canvas.width=canvas.height=128;
   const c=canvas.getContext('2d'),g=c.createRadialGradient(64,64,0,64,64,64);
   g.addColorStop(0,'#fffada');g.addColorStop(.28,'#ffb117a0');g.addColorStop(1,'#ff8b0000');
   c.fillStyle=g;c.fillRect(0,0,128,128);
   if(star){
     c.fillStyle='#fffee6';c.beginPath();
     for(let i=0;i<8;i++){
       const a=i*PI/4,r=i%2?7:62;
       c.lineTo(64+r*cos(a),64+r*sin(a))
     }
     c.closePath();c.fill()
   }
   const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
   const glow=new T.Sprite(new T.SpriteMaterial({map,transparent:true,depthWrite:false,blending:T.AdditiveBlending}));
   glow.renderOrder=1;root.add(glow);return glow
 }
 const halo=light(false),spark=light(true);
 halo.position.y=.075;halo.scale.set(.73,.47,1);
 spark.position.set(.131,.14,.132);spark.scale.setScalar(.131);
 const dir=new T.Vector3(),toBall=new T.Vector3(),up=new T.Vector3(0,1,0);
 const smooth=T.MathUtils.smoothstep;
 let lastActor,lastSkin,head;
 function hide(){root.visible=false}
 function show(actor,camera,ball,t){
   if(!actor?.root.visible)return hide();
   if(actor!==lastActor||actor.skin!==lastSkin){
     head=actor.root.getObjectByName('head');lastActor=actor;lastSkin=actor.skin
   }
   if(!head)return hide();
   head.getWorldPosition(root.position);
   root.position.y+=.367+.016*sin(3.1*t);
   dir.subVectors(camera.position,root.position);
   const dist=dir.length();
   // Fade when the free camera moves directly over the player's head.
   let opacity=smooth(dist,.78,1.56)*smooth(hypot(dir.x,dir.z)/Math.max(dist,.001),.53,.81);
   dir.addScaledVector(up,-.08);
   if(opacity>0){
     // Keep the near crown translucent if it crosses the sightline to the rim.
     toBall.set(0,3.05,0).sub(camera.position).negate();
     const k=toBall.dot(dir)/dir.lengthSq();
     if(k>1)opacity*=.18+.82*smooth(toBall.addScaledVector(dir,-k).length()-.12*k,.18,.38)
   }
   if(ball?.visible&&opacity>0){
     // Keep a clear sight line to the ball even if it is behind the crown.
     toBall.subVectors(camera.position,ball.position);
     const k=toBall.dot(dir)/dir.lengthSq();
     if(k>0)opacity*=smooth(toBall.addScaledVector(dir,-k).length()-.18*k,.1,.24)
   }
   if(opacity<.02)return hide();
   root.visible=true;
   root.rotation.set(0,Math.atan2(dir.x,dir.z)+.135*sin(1.38*t),.044*sin(2.1*t),'YXZ');
   metal.opacity=opacity;
   halo.material.opacity=opacity*(.34+.055*sin(t*3.1));
   spark.material.opacity=opacity*(.18+.82*Math.pow(.5+.5*sin(t*3.4),8));
   spark.material.rotation=.18*t
 }
 return {show,hide,root}
};
