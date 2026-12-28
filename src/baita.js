// The survey frame follows the court axes. See docs/baita-references.md.
// The menu uses the centre aisle. In play, a rigid transform of the entire
// campus puts the chosen rim at the unmodified game's origin, facing +Z.
window.buildBaita=function(world){
 const T=THREE,pi=Math.PI,clock={value:0},district=new T.Group();
 world.add(district);
 const B=baitaBatches(T,district);
 let seed=501219;
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 function mesh(g,m,name){
   const o=new T.Mesh(g,m);o.name='白塔 / '+name;district.add(o);return o
 }
 world.fog=new T.FogExp2(0xdfe9ed,.00408);
 const sun=new T.DirectionalLight(0xffe7c9,2.63);
 sun.position.set(-105,91,35.575);sun.target.position.set(2,0,-4.425);sun.castShadow=true;
 sun.shadow.mapSize.set(3072,3072);
 Object.assign(sun.shadow.camera,{left:-74,right:74,top:74,bottom:-74,near:1,far:265});
 sun.shadow.bias=-.00015;sun.shadow.normalBias=.044;
 const bounce=new T.DirectionalLight(0xc5ddf6,.42);bounce.position.set(6,5,-4);
 world.add(new T.HemisphereLight(0xe4f0ff,0xd3cbc4,1.56));
 district.add(sun,sun.target,bounce);
 const clouds=new T.Texture(),image=new Image();
 clouds.wrapS=T.RepeatWrapping;image.src=window.valeClouds;
 const sky=new T.Mesh(new T.SphereGeometry(365,48,32),new T.ShaderMaterial({
   side:T.BackSide,depthWrite:false,uniforms:{clouds:{value:clouds},clock},
   vertexShader:`varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(v,1.);}`,
   fragmentShader:`varying vec3 v;uniform sampler2D clouds;uniform float clock;
    void main(){
      vec3 r=normalize(v);
      vec2 uv=vec2(atan(r.x,-r.z)*.15915494+.5,asin(clamp(r.y,0.,1.))*.63661977);
      uv.x+=.035*sin(clock*.018)*uv.y*(1.-uv.y);
      vec2 dx=dFdx(uv),dy=dFdy(uv);dx.x-=floor(dx.x+.5);dy.x-=floor(dy.x+.5);
      vec3 c=textureGrad(clouds,uv,dx,dy).rgb;
      float d=distance(r,normalize(vec3(-1.07,.91,.40)));
      c=mix(vec3(.9,.93,.95),mix(c,vec3(.69,.78,.85),.26),smoothstep(-.05,.4,r.y));
      gl_FragColor=vec4(c+vec3(.57,.4,.24)*exp(-d*6.),1.);
    }`
 }));sky.renderOrder=3;world.add(sky);
 const leaves=valeMaterials(T,(g,m,n)=>{
   const o=mesh(g,m,n);g.computeBoundingBox();
   // Keep the high density colour pass. In the sun pass one out of every
   // three intersecting leaf cards suffices to trace each branch silhouette.
   o.castShadow=g.boundingBox.min.z<64;
   if(o.castShadow){
     const depth=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,map:m.map,alphaTest:m.alphaTest,side:T.DoubleSide});
     depth.onBeforeCompile=s=>{s.vertexShader=s.vertexShader.replace('#include <project_vertex>',`
       #include <project_vertex>
       if ((gl_VertexID / 4) % 3 != 0) gl_Position=vec4(2.,2.,2.,1.);
     `)};
     o.customDepthMaterial=depth
   }
   return o
 },clock,true);
 const ready=Promise.all([leaves.ready,image.decode().then(()=>{clouds.image=image;clouds.needsUpdate=true})]);
 buildBaitaSurface(T,district);
 buildBaitaNets(T,district,B);
 buildBaitaBorder(T,district,B);
 buildBaitaNorth(B);
 buildBaitaAcademic(B);
 buildBaitaTrack(T,district,B);
 buildBaitaFlag(T,district,B);
 buildBaitaBlocks(B);

 // The active board and net are supplied by gear.js, with their real collision
 // volumes. Instance the 27 non-interactive backstops around it.
 const facing=[],banks=[[],[],[],[]],pose=new T.Object3D();
 for(const x of [-47,-29.8,-12.1,8,24,40,56])for(const z of [-12,20])for(const side of [-1,1]){
   pose.position.set(x,0,z+side*12.425);pose.rotation.y=side===1?pi:0;
   pose.updateMatrix();const frame=pose.matrix.clone();
   facing.push(frame);banks[(z<0?0:2)+(side<0?0:1)].push(frame)
 }
 // Site indices are shared by solo play and the room server. North-west,
 // north-east, south-west, south-east. The fifth frame is preview only.
 const sites=[banks[0][0],banks[0][6],banks[3][0],banks[3][6],banks[0][3]];
 const batches=[];
 function repeat(g,m,name,shadow=true){
   // Cull by baseline, so looking at the school does not also submit every
   // backstop behind the player. Use tight boxes for these very long rows.
   const view=new T.Frustum(),vp=new T.Matrix4(),rows=[];
   for(const frames of banks){
     const o=new T.InstancedMesh(g,m,frames.length);o.name=name;
     frames.forEach((v,i)=>o.setMatrixAt(i,v));o.castShadow=shadow;o.receiveShadow=true;district.add(o);
     o.computeBoundingBox();o.computeBoundingSphere();
     const bounds=o.boundingBox.clone().expandByScalar(6);
     batches.push({o,frames});
     rows.push({o,bounds})
   }
   return camera=>{
     view.setFromProjectionMatrix(vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse).multiply(district.matrixWorld));
     for(const row of rows)row.o.visible=view.intersectsBox(row.bounds)
   }
 }
 const parts=[],tint=new T.Color(),up=new T.Vector3(0,1,0);
 function part(g,x,y,z,c){
   g.translate(x,y,z);tint.set(c);
   const v=new T.BufferAttribute(new Float32Array(g.attributes.position.count*3),3);
   for(let i=0;i<v.count;i++)v.setXYZ(i,tint.r,tint.g,tint.b);
   g.setAttribute('color',v);parts.push(g)
 }
 function box(x,y,z,w,h,d,c){part(new T.BoxGeometry(w,h,d),x,y,z,c)}
 function bar(x,y,z,u,v,t,r,c){
   const delta=new T.Vector3(u-x,v-y,t-z);
   const g=new T.CylinderGeometry(r,r,delta.length(),6,1,true);
   g.applyQuaternion(new T.Quaternion().setFromUnitVectors(up,delta.normalize()));
   part(g,(x+u)/2,(y+v)/2,(z+t)/2,c)
 }
 const green=0x105649,white=0xfaf8ed,red=0xe55529;
 box(0,.085,-2.25,.78,.17,.74,green);box(0,1.76,-2.25,.235,3.52,.23,green);
 box(0,1.08,-2.25,.402,2.1,.4,0x176457);
 box(0,3.43,-1.34,.17,.16,1.83,green);bar(0,2.32,-2.25,0,3.04,-.42,.075,green);
 box(0,3.24,-.44,.2,.6,.1,green);box(0,3.03,-.31,.16,.045,.18,red);
 for(const s of [-1,1]){
   bar(s*.07,3.45,-2.25,s*.77,3.86,-.45,.026,white);
   bar(s*.07,2.72,-2.25,s*.77,3.06,-.45,.026,white);
   box(s*.77,3.43,-.44,.05,.94,.06,white);
   box(0,3.425+s*.52,-.41,1.82,.056,.06,green);
   box(s*.89,3.425,-.41,.054,1.04,.06,green);
   box(s*.84,3.425,-.37,.038,.96,.012,white);
   box(0,3.425+s*.469,-.37,1.7,.04,.012,white);
   box(s*.275,3.26,-.37,.044,.444,.012,white);
   box(0,3.26+s*.20,-.37,.58,.044,.012,white)
 }
 part(new T.TorusGeometry(.236,.014,6,36).rotateX(pi/2),0,3.05,0,red);
 for(let i=0;i<10;i++){
   const a=pi*.2*i;
   for(const d of [-.67,.67])bar(.227*Math.cos(a),3.04,.227*Math.sin(a),.12*Math.cos(a+d),2.65,.12*Math.sin(a+d),.005,white)
 }
 const showFrames=repeat(T.mergeGeometries(parts),new T.MeshLambertMaterial({vertexColors:true}),'相邻场地 / 篮架');
 const showGlass=repeat(new T.PlaneGeometry(1.8,1.05).translate(0,3.425,-.396),new T.MeshBasicMaterial({
   color:0x9cd3d2,opacity:.27,transparent:true,side:T.DoubleSide,depthWrite:false,forceSinglePass:true
 }),'相邻场地 / 篮板',false);

 const apron=B.batch('场边通道');
 apron.box(0,-.55,-28,230,1,170,0xb9ad9b,'paving');
 apron.box(0,-6,32,590,1,605,0x82967c,'dark');
 apron.box(-64,-.075,-2,14.6,.12,95,0xd0c3b4,'paving');
 apron.box(5,-.075,40,123,.12,7.8,0x948e83,'stone');
 for(let i=-56;i<61;i+=3.75)apron.box(i,-.06,40,.09,.11,7.8,0x544d4b,'stone');
 for(let i=-44;i<44;i+=3.7)apron.box(-64,-.065,i,14.6,.11,.08,0x544d4b,'stone');
 // Landscaping
 const trunks=B.batch('行道树与树池');
 const shadows=[];
 function tree(x,z,h,r,y=0,dense=false){
   const a=rand()*6.28,hex=[0x92ac6e,0x8eaa57,0xaab651,0x709658,0x83a452][Math.floor(rand()*5)];
   const rad=.022*h;
   trunks.cyl(x,y+h*.222,z,rad,h*.44,0x665442,'stone');
   trunks.cyl(x,y+.58,z,rad+.013,1.16,0xd6d0bf);
   const n=dense?67:26;
   for(let j=0;j<n;j++){
     const az=a+j*2.4,t=j/n,d=r*(.65+.37*rand())*Math.sqrt(1-t*t);
     const u=x+d*Math.cos(az),v=z+d*Math.sin(az),b=y+h*(.47+.45*t+.118*rand());
     if(j<5){
       const bx=x+.34*(u-x)+.18*Math.cos(az+1),bz=z+.34*(v-z),by=y+h*(.391+.023*j);
       trunks.beam(x,y+h*(.238+j*.028),z,bx,by,bz,.023*h,0x564738,'stone');
       trunks.beam(bx,by,bz,u,b,v,.014*h,0x453b2f,'stone');
       if(dense)trunks.beam(bx,by,bz,u+.64,b+.62,v-.39,.011*h,0x564335,'stone')
     }
     const w=r*(dense?.59:.84)*(.87+rand()*.4);
     for(let k=0;k<3;k++)
       leaves.spray(u,b,v,w,w*.91,az+k*1.04,rand()*1.7-.85,rand()*3-1.5,0,hex,
         (.23+.94*t-.21*Math.cos(az+.35))*(.8+.41*rand()))
   }
   shadows.push([x,y+.012,z,2.9*r,2.15*r])
 }
 function shrub(x,y,z,r){
   for(let i=0;i<8;i++)leaves.spray(x+r*(rand()-.5),y+.04+rand()*.17,z+.55*(rand()-.5),r,r*.71,i*.91,.15,rand()*1.5-.82,0,0x97ad54,.33+rand()*.38)
 }
 for(const x of [9.4,15.3,20.3])tree(x,-47,x===9.4?8.3:x===15.3?10.3:8.6,x===20.3?3.9:4.7,1.08,true);
 for(let x=11;x<=33;x+=.5)shrub(x,1.31,-46.42,1.14);
 for(let x=-56;x<-10;x+=5)tree(x,-44.5,2.75,1.48,.2,true);
 for(let x=-59;x<-9.9;x+=.46)shrub(x,.51,-44.35,.96);
 for(let x=-7;x<=2;x+=8.7)tree(x,-68,12+rand()*2.5,4.4,2.88);
 // Leave the table-tennis terrace open, with the foliage behind the tables.
 for(const x of [28,32,36.3,39.3,53,56.5,60,63.5]){
   const rear=x>34&&x<41;
   tree(x,rear?-55.6:-46.8,7.3+rand()*3,rear?2.36:3.58,rear?.61:x<34?1.08:0)
 }
 for(let i=0;i<70;i++){
   if(i<30)shrub(35+i%10*.6,1.13+Math.floor(i/10)*1.1,-55.27,1.78);
   else shrub(52+(i-30)*.4,2.9,-45.42,1.92)
 }
 for(let i=0;i<60;i++){
   if(i<26)shrub(35+i%13*.44,1.8+Math.floor(i/13)*1.2,-55.68,2.23);
   else shrub(52+(i-26)*.45,.95,-45.33,2.23)
 }
 leaves.finish();
 for(let z=-42;z<39;z+=5.2)tree(67,z,7+rand()*2.9,3.9,.45,true);
 for(let z=-44;z<40;z+=.53)shrub(66,.77,z,1.41);
 for(let z=-39;z<40;z+=6)tree(71,z,8+rand()*3,3.93);
 // Wrap the existing tree screen around the gap east of Heming.
 const eastSeed=seed;
 for(const [x,z] of [[65,41],[69,45],[66,51],[70,55]])tree(x,z,8.4+rand()*2,4.1);
 for(let z=40;z<55;z+=.61)shrub(66,.47,z,1.58);
 seed=eastSeed;
 leaves.finish();
 for(let z=-40;z<45;z+=6.2)if(Math.abs(z-2)>5.5)tree(-68,z,6+rand()*3,3.36);
 for(const z of [-39,-35,-31,-27,-20,-16,-12,-8,8,12,16,20,24])tree(-58,z,3.7,1.65,.17);
 for(let x=-48;x<65;x+=6.3)if(Math.abs(x-27)>5.5&&Math.abs(x+2)>2)
   tree(x,x>10&&x<22?39.85:37.4,5+rand()*2.2,2.88,.18);
 for(const x of [-47,-26]){
   trunks.cyl(x,.239,51,4.7,.58,0x873f33,'brick');
   trunks.cyl(x,.53,51,4.36,.1,0x534c36,'stone');
   tree(x,51,9,5.3,.57)
 }
 leaves.finish();
 for(let x=-109;x<60;x+=6.5)if(Math.abs(x+59)>18)tree(x,66,6+rand()*2.9,3.4);
 for(let z=70;z<158;z+=6.4)tree(4+(z-100)*.1,z,6.8+rand()*2,3.7);
 for(let z=-70;z<50;z+=5)if(z < -45||z>38)tree(-64,z,5+rand()*3,3.45);
 leaves.finish();
 // Gallery views taken from the track show a low planted railing, trees on
 // the raised path, and the large planted slope on the basketball-court side.
 for(let z=86;z<123;z+=6.6)tree(-124+(z-100)*.108,z,6.8+rand()*2.7,2.66,-3.82);
 for(let z=87;z<122;z+=.59)shrub(-123+(z-100)*.11,-4.08,z,1.33);
 for(let z=94;z<114;z+=4.5)tree(-117.9+(z-100)*.105,z,5.5+rand()*1.7,1.9,-4.73);
 for(let z=94;z<119;z+=.53)shrub(-117.9+(z-100)*.105,-4.21,z,1.27);
 for(let x=-150;x<-118;x+=4.6)tree(x,126,6+rand()*2.3,3.42,-5);
 for(let z=127;z<=220;z+=6.7)tree(-124+(z-145)*.11,z,6.6+rand()*3,3.55,-5);
 for(let x=-85;x<2;x+=7)tree(x,266,8,4,-5);
 shadows.push([-109.05,-4.98,125,8,15]);
 leaves.finish();

 // Contact shading keeps the rim foot, plants and walls grounded even on
 // machines where dynamic shadow maps are disabled.
 for(const v of facing)shadows.push([v.elements[12],.005,v.elements[14]-2.25*v.elements[10],1.66,1.55]);
 shadows.push([-33,.007,-44.9,80,4],[9,1.09,-48,23,4],
   [-70,.004,1,10,117],[27,.004,44,95,9],[66,.003,-4,5,111]);
 const oc=document.createElement('canvas');oc.width=oc.height=128;
 const ctx=oc.getContext('2d'),g=ctx.createRadialGradient(64,64,1,64,64,64);
 g.addColorStop(0,'#1c20309e');g.addColorStop(.55,'#1b25332d');g.addColorStop(1,'#19253400');
 ctx.fillStyle=g;ctx.fillRect(0,0,128,128);
 const soft=new T.InstancedMesh(new T.PlaneGeometry(1,1).rotateX(-pi/2),
   new T.MeshBasicMaterial({map:new T.CanvasTexture(oc),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1}),shadows.length);
 shadows.forEach(([x,y,z,w,h],i)=>{pose.position.set(x,y,z);pose.rotation.set(0,0,0);pose.scale.set(w,1,h);pose.updateMatrix();soft.setMatrixAt(i,pose.matrix)});
 district.add(soft);
 const updateLOD=B.finish();
 let spot;
 function setSpot(index){
   if(spot===index)return;
   const rim=sites[index<0?4:index];
   if(!rim)return;
   spot=index;
   const sign=rim.elements[10];
   district.position.set(-sign*rim.elements[12],0,-sign*rim.elements[14]);
   district.rotation.y=sky.rotation.y=sign<0?pi:0;
   district.updateMatrixWorld(true);
   // Replace just the selected visual duplicate with the physics hoop. Keep
   // GPU buffers and full-row local-space bounding volumes across matches.
   for(const {o,frames} of batches){
     let count=0;
     for(const frame of frames)if(frame!==rim)o.setMatrixAt(count++,frame);
     o.count=count;o.instanceMatrix.needsUpdate=true
   }
 }
 setSpot(-1);
 // Prime the far side too. The first crossover beyond the rim can rotate
 // the view by 180 degrees in half a second. Uploading the track and signs
 // on that frame would stall the dribble. The normal frame clears this pass
 // before presentation. Keep the two shadow modes independent.
 let primed=0;
 function prime(scene,renderer,quality){
   const bit=quality?1:2;
   if(primed&bit)return;
   const probe=new T.PerspectiveCamera(110,1.65,.1,392);
   probe.position.set(9,111,-3.425).applyMatrix4(district.matrixWorld);
   probe.lookAt(new T.Vector3(8,0,-4.425).applyMatrix4(district.matrixWorld));probe.updateMatrixWorld();
   showFrames(probe);showGlass(probe);
   renderer.render(scene,probe);
   primed|=bit
 }
 return {sky,ready,prime,setSpot,get spot(){return spot},update(t,quality,camera){
   clock.value=t;
   if(camera){
     camera.updateMatrixWorld();updateLOD(camera);showFrames(camera);showGlass(camera)
   }
 }}
};
