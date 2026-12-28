// Clover Vale. One unit = one metre. The lane, arcs and boundaries use
// exactly the same origin as Sunset Bay. Off-court scenery never collides.
window.buildVale=function(world){
 const T=THREE,{PI:pi,sin,cos,min,max,abs,pow,sqrt}=Math,tau=2*pi;
 let seed=41433;
 const rnd=(a=0,b=1)=>a+(b-a)*((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const pick=list=>list[Math.floor(rnd(0,list.length))];
 const mix=(a,b,t)=>a+(b-a)*t,clamp=x=>max(0,min(1,x));
 const clock={value:0},colors=new Map();
 function rgb(hex){
   if(!colors.has(hex))colors.set(hex,new T.Color(hex));
   return colors.get(hex)
 }
 function mesh(geo,mat,name){
   const o=new T.Mesh(geo,mat);o.name='Clover / '+name;world.add(o);return o
 }
 function texture(w,h,draw){
   const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);
   const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=8;return tex
 }
 world.fog=new T.FogExp2(0xc0e5f5,.0094);
 const sun=new T.DirectionalLight(0xfff0cc,2.13);
 sun.position.set(-14,17,12.4);sun.target.position.set(0,0,5);
 sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);
 Object.assign(sun.shadow.camera,{left:-16,right:16,bottom:-14,top:14,near:.1,far:52});
 sun.shadow.normalBias=.018;sun.shadow.bias=-.00015;
 const bounce=new T.DirectionalLight(0xc4e4ff,.82);bounce.position.set(5,5,-4);
 world.add(new T.HemisphereLight(0xe4f6ff,0xd1d8ac,1.77),sun,sun.target,bounce);
 const clouds=new T.Texture(),image=new Image();
 clouds.wrapS=T.RepeatWrapping;image.src=window.valeClouds;
 const materials=valeMaterials(T,mesh,clock);
 const ready=Promise.all([materials.ready,image.decode().then(()=>{clouds.image=image;clouds.needsUpdate=true})]);
 const sky=mesh(new T.SphereGeometry(195,48,32),new T.ShaderMaterial({
   side:T.BackSide,depthWrite:false,uniforms:{clouds:{value:clouds},clock},
   vertexShader:`varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(v,1.);}`,
   fragmentShader:`varying vec3 v;uniform sampler2D clouds;uniform float clock;
    void main(){
      vec3 r=normalize(v);
      vec2 uv=vec2(atan(r.x,-r.z)*.15915494+.5,asin(clamp(r.y,0.,1.))*.63661977);
      uv.x+=.052*sin(clock*.018)*uv.y*(1.-uv.y);
      vec2 dx=dFdx(uv),dy=dFdy(uv);dx.x-=floor(dx.x+.5);dy.x-=floor(dy.x+.5);
      vec3 c=textureGrad(clouds,uv,dx,dy).rgb;
      float d=distance(r,normalize(vec3(-.72,.87,.38)));
      gl_FragColor=vec4(c+vec3(.44,.34,.21)*exp(-d*6.),1.);
    }`
 }),'summer sky');sky.renderOrder=3;

 // Bake broad mowing stripes, chalk, turf variation and leaf shadows at load.
 const turf=texture(2560,1920,(c,w,h)=>{
   c.scale(w/24,h/18);c.translate(12,3.8);
   c.fillStyle='#54872f';c.fillRect(-12,-4,24,19);
   for(let i=0;i<16;i++){
   c.fillStyle=i%2?'#83bb3d':'#65a532';c.fillRect(i*1.5-12,-3.8,1.501,18)
   }
   c.fillStyle='#12572e5e';c.fillRect(-2.45,-1.575,4.9,5.8);
   c.fillStyle='#1744275c';c.beginPath();c.rect(-12,-3.8,24,18);c.rect(-9,-1.575,18,13.5);c.fill('evenodd');
   for(let i=0;i<26000;i++){
     c.fillStyle=rnd()<.5?'#edf76410':'#073e2410';
     c.fillRect(rnd(-12,12),rnd(-3.8,14.2),rnd(.006,.17),rnd(.012,.29))
   }
   c.strokeStyle=c.fillStyle='#fff9de';c.lineWidth=.061;
   const line=(x,y,u,v)=>{c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.stroke()};
   const arc=(x,y,r,a,b)=>{c.beginPath();c.arc(x,y,r,a,b);c.stroke()};
   c.strokeRect(-9,-1.575,18,13.5);c.strokeRect(-2.45,-1.575,4.9,5.8);
   const start=Math.acos(6.6/6.75);
   arc(0,0,6.75,start,pi-start);arc(0,0,1.25,0,pi);arc(0,11.925,1.8,pi,tau);
   arc(0,4.225,1.8,0,pi);c.setLineDash([.32,.22]);arc(0,4.225,1.8,pi,tau);c.setLineDash([]);
   for(const s of [-1,1]){
     line(1.25*s,-.4,1.25*s,0);line(6.6*s,-1.575,6.6*s,6.75*sin(start));
     for(const z of [.2,1.1,2.05,3,3.9])line(2.45*s,z,2.63*s,z)
   }
   // The club crest is a three-leaf clover inside a seamed basketball.
   function crest(x,z,scale){
     c.save();c.translate(x,z);c.scale(scale,scale);c.lineWidth=.038;
     arc(0,0,.62,0,tau);arc(0,0,.565,3.39,6.03);
     line(-.615,-.04,-.426,-.04);line(.615,-.04,.426,-.04);
     for(const a of [-1.22,0,1.22]){
       c.save();c.rotate(a);c.beginPath();c.moveTo(0,.012);
       c.bezierCurveTo(-.39,-.25,-.115,-.5,0,-.339);
       c.bezierCurveTo(.115,-.5,.39,-.25,0,.012);c.fill();c.restore()
     }
     c.beginPath();c.moveTo(0,-.05);c.quadraticCurveTo(.04,.19,-.106,.36);c.stroke();
     for(const s of [-1,1]){c.beginPath();c.moveTo(s*.49,.36);c.quadraticCurveTo(0,.04,-s*.2,.57);c.stroke()}
     c.restore()
   }
   crest(0,2.86,1.02);crest(0,10.94,.76);
   c.font='italic 1000 .52px Arial';c.textAlign='center';
   c.fillText('R I M S H I F T     / /     C L O V E R    V A L E',0,13.14);
   for(const s of [-1,1]){
     c.save();c.translate(s*9.76,5.175);c.rotate(-s*pi/2);
     c.fillText('C L O V E R    /    0 3',0,.17);crest(-3.81,0,.75);crest(3.81,0,.75);c.restore()
   }
   // A leafy canopy just outside the touchlines casts broken shade.
   for(const [x,y,size] of [[-10,-2,4.7],[-10,9,4],[-5,14.7,3.5],[10.6,13,4.6],[12,-3,3]]){
     for(let i=0;i<85;i++){
       const a=rnd(0,tau),r=rnd(0,size),u=x+cos(a)*r,v=y+sin(a)*r;
       c.fillStyle='#0a385320';c.beginPath();c.ellipse(u,v,.79,.48,a,0,tau);c.fill();
       c.fillStyle='#103a4c26';
       for(let j=0;j<45;j++){c.beginPath();c.ellipse(u+rnd(-.9,.9),v+rnd(-.53,.53),.134,.05,rnd(0,pi),0,tau);c.fill()}
     }
   }
   const pixels=c.getImageData(0,0,w,h),d=pixels.data;
   for(let i=0;i<d.length;i+=4){const n=rnd(-19,19);d[i]+=n;d[i+1]+=n;d[i+2]+=.77*n}
   c.putImageData(pixels,0,0)
 });
 // Extra close-range blades, mip filtered at speed and in the distance.
 const grain=texture(512,512,c=>{
   c.fillStyle='#ccc';c.fillRect(0,0,512,512);c.lineWidth=1.3;
   for(let i=0;i<66000;i++){
     const x=rnd(0,512),y=rnd(0,512);
     c.strokeStyle=pick(['#55594864','#ffffffa8','#eceeca75','#8c9a688a']);
     c.beginPath();c.moveTo(x,y);c.lineTo(x+rnd(-3,4),y-rnd(1,7));c.stroke()
   }
 });
 grain.wrapS=grain.wrapT=T.RepeatWrapping;
 const grass=new T.MeshStandardMaterial({map:turf,roughness:1,color:0xefefef});
 grass.onBeforeCompile=s=>{
   s.uniforms.grain={value:grain};
   s.fragmentShader='uniform sampler2D grain;\n'+s.fragmentShader.replace('#include <map_fragment>',
     '#include <map_fragment>\n diffuseColor.rgb*=.57+.76*texture2D(grain,vMapUv*vec2(15.,11.25)).rgb;')
 };
 const court=mesh(new T.PlaneGeometry(24,18),grass,'striped turf');
 court.position.z=5.2;court.rotation.x=-pi/2;court.receiveShadow=true;

 // Pack static colour gradients and sun / sky shading into vertices.
 // Separate moving parts have their own batches and share the same clock.
 function batch(textured=false){
   const p=[],col=[],idx=[],tile=[];
   function face(points,hex,f=1){
     if(textured)materials.project(tile,points,hex);
     const n=p.length/3,c=rgb(hex);
     for(let i=0;i<points.length;i++){
       const a=points[i],v=typeof f==='number'?f:f[i];
       p.push(a[0],a[1],a[2]);col.push(c.r*v,c.g*v,c.b*v);
       if(i>=2)idx.push(n,n+i-1,n+i)
     }
   }
   function finish(name,cast=false,mat=textured?materials.surface:new T.MeshBasicMaterial({vertexColors:true,side:T.DoubleSide})){
     const g=new T.BufferGeometry();
     if(textured)g.setAttribute('tile',new T.Float32BufferAttribute(tile,3));
     g.setAttribute('position',new T.Float32BufferAttribute(p,3));
     g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.setIndex(idx);
     const o=mesh(g,mat,name);o.castShadow=cast;
     p.length=col.length=idx.length=tile.length=0;return o
   }
   return {face,finish}
 }
 const land=batch(true),near=batch(true),blades=batch(true),flags=batch(),foliage=batch();
 // Local construction frames for sloped roofs, railings and mill sails.
 const origin=(x,y,z)=>[x,y,z];
 function frame(b,at=origin){
   function local(x,y,z,a=0,roll=0){
     const u=cos(a),v=sin(a),c=cos(roll),s=sin(roll);
     return frame(b,(i,j,k)=>at(x+(i*c-j*s)*u+k*v,y+i*s+j*c,z+k*u-(i*c-j*s)*v))
   }
   function poly(pts,color,k){b.face(pts.map(p=>at(...p)),color,k)}
   function box(x,y,z,w,h,d,color){
     const X=w*.5,Y=h*.5,Z=d*.5;
     const a=at(x-X,y-Y,z+Z),e=at(x-X,y+Y,z+Z),g=at(x+X,y+Y,z+Z),f=at(x+X,y-Y,z+Z);
     const A=at(x-X,y-Y,z-Z),E=at(x-X,y+Y,z-Z),G=at(x+X,y+Y,z-Z),F=at(x+X,y-Y,z-Z);
     b.face([e,g,G,E],color,1.12);b.face([a,f,g,e],color,[.69,.69,.92,.92]);
     b.face([A,F,G,E],color,.54);b.face([a,A,E,e],color,.96);b.face([f,F,G,g],color,.52);b.face([a,f,F,A],color,.41)
   }
   // Cross sections are [height,radius] from the foot up.
   function turn(x,y,z,profile,color,n=16,phase=0){
     let prev;
     for(const [h,r,c=color] of profile){
       const ring=[];
       for(let i=0;i<n;i++){
         const a=i*tau/n+phase;
         ring.push(at(x+r*sin(a),y+h,z+r*cos(a)))
       }
       if(prev)for(let i=0;i<n;i++){
         const j=(i+1)%n,k=.75+.31*cos((i+.5)*tau/n+phase+.84);
         b.face([prev[i],prev[j],ring[j],ring[i]],c,[k*.85,k*.85,k,k])
       }
       prev=ring
     }
   }
   function beam(x,y,u,v,z,w,d,c){
     local((x+u)/2,(y+v)/2,z,0,Math.atan2(v-y,u-x)).box(0,0,0,Math.hypot(u-x,v-y),w,d,c)
   }
   return {at,local,box,poly,turn,beam}
 }
 const far=frame(land),rail=frame(near);
 const grassHeight=(x,z)=>{
   const edge=max(abs(x)-12,abs(z-5.2)-9);
   if(edge<=0)return -.038;
   return -.038+clamp(edge/18)*(1.36+.97*cos(x*.137+z*.088)+.61*sin(z*.24-x*.035))+
     max(0,edge-15)*(.046+.043*cos(.122*x+.06*z))+
     clamp((-z-4)/8)*clamp((x-3)/10)*-2.8
 };
 const env={T,pi,tau,sin,cos,min,max,abs,pow,sqrt,rnd,pick,mix,clamp,clock,mesh,texture,
   frame,land,far,near,rail,blades,flags,foliage,grassHeight,world,turf,spray:materials.spray,shadow:materials.shade};
 buildValeHills(env);
 const turnSails=buildValeFarm(env);
 buildValeFence(env);
 land.finish('valley and homesteads');near.finish('timber rails and garden',true);
 foliage.finish('leaves and wildflowers');
 materials.finish();
 const detail=buildValeAir(env);
 return {sky,sun,ready,update(t,quality){clock.value=t;turnSails(t);detail(quality)}}
};
