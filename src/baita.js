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
 world.fog=new T.FogExp2();
 const sun=new T.DirectionalLight(),bounce=new T.DirectionalLight(),hemi=new T.HemisphereLight();
 // Aim both lights in the campus frame. A fill aimed at world (0,0,0)
 // would reverse direction when the active court changes.
 sun.target.position.set(4.5,0,-4);sun.castShadow=true;
 sun.shadow.mapSize.set(3072,3072);
 bounce.position.set(6,5,-4);
 world.add(hemi);
 district.add(sun,sun.target,bounce,bounce.target);
 // Downsample the existing volume-rendered hemispheres once. Only one
 // texture is sampled per fragment, with no second sky pass on a switch.
 const skies=[window.valeClouds,window.coastClouds].map(url=>{
   const image=new Image(),map=new T.Texture();
   map.wrapS=T.RepeatWrapping;map.colorSpace=T.SRGBColorSpace;
   image.src=url;
   const ready=image.decode().then(()=>{
     const layer=document.createElement('canvas');
     layer.width=4096;layer.height=1024;
     const ctx=layer.getContext('2d',{alpha:false});
     ctx.drawImage(image,0,0,layer.width,layer.height);
     map.image=layer;map.needsUpdate=true
   });
   return {map,ready}
 });
 const air={clock,clouds:{value:null},solar:{value:new T.Vector3()},twilight:{value:0},registration:{value:new T.Vector2()}};
 const sky=new T.Mesh(new T.SphereGeometry(365,48,32),new T.ShaderMaterial({
   side:T.BackSide,depthWrite:false,uniforms:air,
   vertexShader:`varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(v,1.);}`,
   fragmentShader:`varying vec3 v;uniform sampler2D clouds;uniform float clock,twilight;
    uniform vec3 solar;
    uniform vec2 registration;
    void main(){
      vec3 r=normalize(v);
      vec2 uv=vec2(atan(r.x,-r.z)*.15915494+.5,asin(clamp(r.y,0.,1.))*.63661977);
      float d=distance(r,solar);
      // Register each bank's baked light direction with the actual lamp.
      uv.x+=registration.x+.027*sin(clock*.022)*uv.y*(1.-uv.y)*smoothstep(.05,.4,d);
      uv.y+=registration.y*smoothstep(-.12,.20,uv.y)*(1.-smoothstep(.49,1.,uv.y));
      vec2 dx=dFdx(uv),dy=dFdy(uv);dx.x-=floor(dx.x+.5);dy.x-=floor(dy.x+.5);
      vec3 c=textureGrad(clouds,uv,dx,dy).rgb;
      float facing=smoothstep(-1.,1.,dot(r,solar));
      vec3 horizon=mix(vec3(.81,.868,.91),mix(vec3(.60,.54,.67),vec3(.98,.64,.41),facing),twilight);
      vec3 grade=mix(vec3(.37,.52,.70),vec3(.20,.30,.49),twilight);
      float luma=dot(c,vec3(.2126,.7152,.0722));
      c=mix(c,vec3(luma),.19*twilight);
      c=mix(c,grade,mix(.13,.16,twilight));
      c=mix(horizon,c,smoothstep(-.035,.29,r.y));
      c+=vec3(.38,.29,.135)*exp(-d*5.)+vec3(.34,.26,.115)*exp(-d*28.);
      c/=1.+.34*max(c.r-.78,0.);
      float edge=max(.001,fwidth(d));
      c=mix(c,vec3(1.,.985,.78),1.-smoothstep(.015-edge,.015+edge,d));
      gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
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
 const ready=Promise.all([leaves.ready,...skies.map(b=>b.ready)]);
 function setDusk(enabled){
   const dusk=!!enabled,dir=air.solar.value;
   dir.set(-1,dusk?.36:.82,dusk?.54:.44).normalize();
   air.clouds.value=skies[Number(dusk)].map;
   air.twilight.value=Number(dusk);
   const source=dusk?new T.Vector3(.29156,.18305,-.93883):new T.Vector3(-.72,.87,.38);
   source.normalize();
   air.registration.value.set(
     (Math.atan2(source.x,-source.z)-Math.atan2(dir.x,-dir.z))/(2*pi),
     (Math.asin(source.y)-Math.asin(dir.y))*2/pi
   );
   sun.position.copy(sun.target.position).addScaledVector(dir,151);
   sun.color.setHex(dusk?0xffbd83:0xffe7ca);sun.intensity=dusk?3.53:3.04;
   bounce.color.setHex(dusk?0xbfc6f2:0xbad7ff);bounce.intensity=dusk?.36:.42;
   hemi.color.setHex(dusk?0xc1cdf2:0xe2edff);hemi.groundColor.setHex(dusk?0xd89a87:0xd9cbbd);
   hemi.intensity=dusk?1.35:1.43;
   world.fog.color.setHex(dusk?0xe0bdb3:0xdde8f0);
   world.fog.density=dusk?.0054:.0047;
   // Fit the near and far sidelines in light space. At sunset the court
   // projects to a shorter strip so we can retain crisp pole shadows.
   Object.assign(sun.shadow.camera,{left:-72,right:72,top:dusk?58:73,bottom:dusk?-29:-51,near:8,far:264});
   sun.shadow.camera.updateProjectionMatrix();
   sun.shadow.bias=dusk?-.00010:-.00009;sun.shadow.normalBias=dusk?.033:.027;
   sun.shadow.needsUpdate=true;
   B.setDusk?.(dusk);leaves.setDusk?.(dusk)
 }
 setDusk(false);
 buildBaitaSurface(T,district);
 buildBaitaNets(T,district,B);
 buildBaitaBorder(T,district,B);
 buildBaitaNorth(B,T,district);
 buildBaitaAcademic(B);
 buildBaitaTrack(T,district,B);
 buildBaitaFlag(T,district,B);
 buildBaitaBlocks(B);
 buildBaitaHousing(T,B);

 // The active board and net are supplied by gear.js, with their real collision
 // volumes. Any of the other 27 backstops can become the live one.
 const facing=[],banks=[[],[],[],[]],pose=new T.Object3D();
 for(const x of [-47,-29.8,-12.1,8,24,40,56])for(const z of [-12,20])for(const side of [-1,1]){
   pose.position.set(x,0,z+side*12.425);pose.rotation.y=side===1?pi:0;
   pose.updateMatrix();const frame=pose.matrix.clone();
   facing.push(frame);banks[(z<0?0:2)+(side<0?0:1)].push(frame)
 }
 // Room and offline selections count the courts row by row. Even spots
 // use the north basket, odd spots use the south. Preview stays on court 04.
 const sites=banks.flatMap((row,bank)=>bank%2?[]:row.flatMap((north,i)=>[north,banks[bank+1][i]]));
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
     // A 4 m frame throws its shadow ~11 m east in the evening.
     if(shadow)bounds.max.x+=6;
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
 function bar(x,y,z,u,v,t,r,c,segments=6){
   const delta=new T.Vector3(u-x,v-y,t-z);
   const g=new T.CylinderGeometry(r,r,delta.length(),segments,1,true);
   g.applyQuaternion(new T.Quaternion().setFromUnitVectors(up,delta.normalize()));
   part(g,(x+u)/2,(y+v)/2,(z+t)/2,c)
 }
 // Match the live rack's painted outline even when looking across a
 // sideline. The simplified bolts and weave still batch by baseline.
 const green=0x125046,white=0xfff8ee,red=0xff481c,steel=0xe2e4d7,pad=0x146257;
 box(0,.045,-2.25,.75,.09,.75,green);box(0,1.81,-2.25,.224,3.54,.224,green);
 box(0,1.08,-2.25,.44,2.1,.44,pad);
 for(const y of [.23,.28,1.97])box(0,y,-2.25,.448,.025,.448,steel);
 for(const y of [2.28,3.36])box(0,y,-2.25,.234,.11,.234,steel);
 box(0,3.44,-1.35,.144,.144,1.8,green);bar(0,2.38,-2.25,0,2.99,-.45,.072,green);
 box(0,3.24,-.44,.2,.6,.1,green);box(0,3.03,-.31,.16,.045,.18,red);
 for(const s of [-1,1]){
   for(const v of [-1,1])bar(.29*s,.09,-2.25+.29*v,.29*s,.115,-2.25+.29*v,.036,steel);
   bar(s*.075,3.48,-2.25,s*.74,3.84,-.455,.024,steel);
   bar(s*.075,2.67,-2.25,s*.74,3.12,-.455,.024,steel);
   box(s*.74,3.48,-.455,.043,.8,.055,green);
   box(0,3.425+s*.518,-.405,1.82,.036,.063,green);
   box(s*.896,3.425,-.405,.033,1.061,.063,green);
   box(s*.85,3.425,-.373,.037,.985,.004,white);
   box(0,3.425+s*.473,-.373,1.713,.039,.004,white);
   box(s*.275,3.25,-.373,.046,.446,.004,white);
   box(0,3.25+s*.20,-.373,.58,.046,.004,white);
   box(.886*s,3.07,-.401,.062,.36,.106,pad);
   box(.737*s,2.9,-.35,.17,.078,.025,steel)
 }
 box(0,2.898,-.4,1.836,.094,.111,pad);
 part(new T.TorusGeometry(.236,.011,6,36).rotateX(pi/2),0,3.05,0,red);
 const knots=[.236,.221,.191,.157,.137,.129,.125,.129];
 for(let i=0;i<12;i++){
   for(let j=1;j<knots.length;j++)for(const turn of [-1,1]){
     const a=pi/6*(i+(j%2?0:.5)),b=a+turn*pi/12;
     bar(knots[j-1]*Math.cos(a),3.032-.059*(j-1),knots[j-1]*Math.sin(a),
         knots[j]*Math.cos(b),3.032-.059*j,knots[j]*Math.sin(b),.0032,white,3)
   }
 }
 const showFrames=repeat(T.mergeGeometries(parts),new T.MeshLambertMaterial({vertexColors:true}),'相邻场地 / 篮架');
 const showGlass=repeat(new T.PlaneGeometry(1.8,1.05).translate(0,3.425,-.39),new T.MeshBasicMaterial({
   color:0x86dbf9,opacity:.18,transparent:true,side:T.DoubleSide,depthWrite:false,forceSinglePass:true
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
   trunks.cyl(x,y+h*.222,z,rad,h*.44,0x665442,'bark');
   trunks.cyl(x,y+.58,z,rad+.013,1.16,0xd6d0bf);
   const n=dense?67:26;
   for(let j=0;j<n;j++){
     const az=a+j*2.4,t=j/n,d=r*(.65+.37*rand())*Math.sqrt(1-t*t);
     const u=x+d*Math.cos(az),v=z+d*Math.sin(az)*(z===-44.52?.36:1),b=y+h*(.47+.45*t+.118*rand());
     if(j<5){
       const bx=x+.34*(u-x)+.18*Math.cos(az+1),bz=z+.34*(v-z),by=y+h*(.391+.023*j);
       trunks.beam(x,y+h*(.238+j*.028),z,bx,by,bz,.023*h,0x564738,'bark');
       trunks.beam(bx,by,bz,u,b,v,.014*h,0x453b2f,'bark');
       if(dense)trunks.beam(bx,by,bz,u+.34,b+.34,v-.14,.011*h,0x564335,'bark')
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
 for(const x of [-56,-51,-46,-41,-36,-31,-26.6,-22.3,-18.95,-10.51])
   tree(x,-44.52,x>-20?3.18:2.85,x>-20?1.18:1.41,.2,true);
 for(let x=-59;x<-9.9;x+=.46)shrub(x,.51,-44.35,.96);
 for(let x=-7;x<=2;x+=8.7)tree(x,-68,12+rand()*2.5,4.4,2.88);
 // Mixed-height planting behind the recess. The row of trees on the right
 // starts beyond the entrance, not in front of the residential balconies.
 for(const [x,z,h,r,y] of [[25.4,-47,6.45,2.52,1.08],[37.16,-56.5,6.7,2.26,.81],
   [40.52,-57.8,9.21,3.55,0],[44.52,-56,6.92,2.5,.81],[61.96,-47.7,6.7,2.44,0],
   [64.3,-50.35,8.05,3.36,0],[62.6,-53.74,7.53,2.88,0],[67.15,-47.4,8.9,3.11,0]]){
   tree(x,z,h+rand()*.45,r,y)
 }
 for(let i=0;i<130;i++){
   if(i<64){
     const x=35.28+i%16*.72,layer=Math.floor(i/16);
     shrub(x,1.21+layer*.84+Math.sin(i*3.5)*.39,-55.29-layer*.17,1.77)
   }else if(i<108){
     const j=i-64;
     shrub(60.8+j%11*.46,2.81+Math.floor(j/11)*.45+.47*Math.sin(j),-46.32-.33*Math.floor(j/11),1.85)
   }else shrub(34.84+(i%4)*.24,1.2+(i-108)*.24,-52.12+.32*Math.sin(i),1.27)
 }
 // Tall, layered needle foliage visible in the gap behind the tiled corner.
 for(const [x,z,h] of [[36.8,-59.2,15.92],[40.1,-62.2,11.3]]){
   trunks.cyl(x,.44*h,z,.16,h*.89,0x443930,'stone');
   for(let j=0;j<5;j++)leaves.spray(x,h*.48,z,h*.52,h*1.1,j*pi/5,0,0,2,0x4d7366,.64)
 }
 for(const [x,z] of [[37.4,-48.35],[43.52,-48.35],[40.6,-52.34]])
   shadows.push([x,.425,z,4.76,2.93]);
 shadows.push([40,.427,-54.4,19,3],[52.4,.907,-48.89,12,4.4]);
 leaves.finish();
 for(let z=-42;z<39;z+=5.2)tree(67,z,7+rand()*2.9,3.9,.45,true);
 for(let z=-44;z<40;z+=.53)shrub(66,.77,z,1.41);
 for(let z=-39;z<40;z+=6)tree(71,z,8+rand()*3,3.93);
 // Wrap the existing tree screen around the gap east of Heming.
 const eastSeed=seed;
 for(const [x,z] of [[65,41],[69,45],[66,51],[70,55],[71,61],[76,63],[81,62]])tree(x,z,8.4+rand()*2,4.1);
 for(let z=40;z<55;z+=.61)shrub(66,.47,z,1.58);
 // Terminate the distant planting strip above the drop to track level.
 apron.box(76,.53,56.2,19,1.18,.5,0xa49d90,'stone');
 for(let x=67;x<85;x+=.73)shrub(x,1.31,56.2,2.27);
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
 const practice=baitaPractice(facing,selectFrame);
 let spot;
 function setSpot(index){
   if(spot===index)return;
   const rim=sites[index<0?6:index];
   if(!rim)return;
   spot=index;
   const sign=rim.elements[10];
   district.position.set(-sign*rim.elements[12],0,-sign*rim.elements[14]);
   district.rotation.y=sky.rotation.y=sign<0?pi:0;
   district.updateMatrixWorld(true);
   practice.place(rim)
 }
 function selectFrame(rim){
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
 return {sky,ready,prime,practice,setSpot,setDusk,get spot(){return spot},update(t,quality,camera){
   clock.value=t;
   if(camera){
     camera.updateMatrixWorld();updateLOD(camera);showFrames(camera);showGlass(camera)
   }
 }}
};
