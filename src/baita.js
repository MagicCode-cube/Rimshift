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
 sun.shadow.mapSize.set(3584,3584);
 bounce.position.set(6,5,-4);
 world.add(hemi);
 district.add(sun,sun.target,bounce,bounce.target);
 // Two real upper hemispheres, packed in bounded linear radiance. With a
 // fixed sun, both direct light and the reflection capture stay registered.
 const skies=window.baitaSky.map(({src,azimuth,elevation})=>{
   const image=new Image(),map=new T.Texture(image);
   map.wrapS=T.RepeatWrapping;
   image.src=src;
   return {map,azimuth,elevation,ready:image.decode().then(()=>{map.needsUpdate=true})}
 });
 const air={clock,clouds:{value:null},solar:{value:new T.Vector3()},twilight:{value:0},registration:{value:new T.Vector2()}};
 const sky=new T.Mesh(new T.SphereGeometry(365,48,32),new T.ShaderMaterial({
   side:T.BackSide,depthWrite:false,uniforms:air,
   vertexShader:`varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(v,1.);}`,
   fragmentShader:`varying vec3 v;
    uniform sampler2D clouds;
    uniform float clock,twilight;
    uniform vec3 solar;
    uniform vec2 registration;
    void main(){
      vec3 r=normalize(v);
      // Drift the cloud field in campus space. The celestial disc and
      // the horizon must stay put, as do the shadow and reflection maps.
      float dist=length(r-solar);
      vec2 wind=vec2(.030*sin(.020*clock),.017*sin(.016*clock));
      vec2 ground=r.xz+wind*max(r.y,0.)*smoothstep(.085,.56,dist);
      // Calibrate elevation without translating the skyline or zenith.
      vec2 uv=vec2(atan(ground.x,-ground.y)*.15915494+.5+registration.x,
        atan(max(r.y,0.)*registration.y,length(ground))*.63661977);
      vec2 dx=dFdx(uv),dy=dFdy(uv);dx.x-=floor(dx.x+.5);dy.x-=floor(dy.x+.5);
      vec3 t=textureGrad(clouds,uv,dx,dy).rgb;
      vec3 c=1.30*t*t;
      float mu=clamp(dot(r,solar),0.,1.);
      float glow=pow(mu,5.);
      float grazing=1.-smoothstep(.0,.48,r.y);
      // Warm light on lower clouds falls off with both altitude and
      // angular separation. In the opposite direction keep the sky blue.
      vec3 white=mix(vec3(.83,1.02,1.13),vec3(1.15,.975,.824),twilight);
      white=mix(white,vec3(1.,1.,.99),glow*.84*(1.-twilight));
      c*=white*mix(vec3(1.),vec3(1.05,.925,.70),twilight*glow);
      c+=twilight*grazing*vec3(.097,.05,.024)*(.44+.56*glow);
      // Use the measured position of the HDR sun. Ease out lens colour
      // casts in the tiny saturated centre of the source image.
      vec3 direct=mix(vec3(1.,.986,.945),vec3(1.,.771,.446),twilight);
      float disc=1.-smoothstep(.0042,.005+fwidth(dist),dist);
      c=mix(c,direct*max(1.28,dot(c,vec3(.21,.72,.07))),1.-smoothstep(.024,.116,dist));
      c+=direct*(.46*exp(-15.*dist)+1.08*exp(-62.*dist)+disc*6.);
      c+=glow*vec3(.117,.044,.008)*twilight;
      vec3 horizon=mix(vec3(.673,.757,.835),vec3(.682,.666,.616),twilight);
      horizon+=glow*mix(vec3(.18,.16,.13),vec3(.39,.20,.06),twilight);
      c=mix(horizon,c,smoothstep(-.02,.105,r.y));
      gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
    }`
 }));sky.renderOrder=3;world.add(sky);
 const leaves=valeMaterials(T,(g,m,n)=>{
   const o=mesh(g,m,n);g.computeBoundingBox();
   // Keep the high density colour pass. In the sun pass one out of every
   // three intersecting leaf cards suffices to trace each branch silhouette.
   o.receiveShadow=o.castShadow=g.boundingBox.min.z<64;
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
 const ready=Promise.all([B.ready,leaves.ready,...skies.map(b=>b.ready)]);
 function setDusk(enabled){
   const dusk=!!enabled,dir=air.solar.value;
   dir.set(-1,dusk?.36:.82,dusk?.54:.44).normalize();
   const source=skies[Number(dusk)];
   air.clouds.value=source.map;
   air.twilight.value=Number(dusk);
   air.registration.value.set(
     source.azimuth-Math.atan2(dir.x,-dir.z)/(2*pi),
     Math.tan(source.elevation)/Math.tan(Math.asin(dir.y))
   );
   sun.position.copy(sun.target.position).addScaledVector(dir,151);
   sun.color.setHex(dusk?0xffc58a:0xffeed9);sun.intensity=dusk?3.78:4.08;
   bounce.color.setHex(dusk?0xc1d4ed:0xc1daf6);bounce.intensity=dusk?.29:.41;
   hemi.color.setHex(dusk?0xbcd4fa:0xd3e6ff);hemi.groundColor.setHex(dusk?0xd8b394:0xd1bfa9);
   hemi.intensity=dusk?1.19:1.27;
   world.fog.color.setHex(dusk?0xd7d5d0:0xd5e1eb);
   world.fog.density=dusk?.00262:.00232;
   // Fit the near and far sidelines in light space. At sunset the court
   // projects to a shorter strip so we can retain crisp pole shadows.
   Object.assign(sun.shadow.camera,{left:-72,right:72,top:dusk?58:73,bottom:dusk?-29:-51,near:8,far:264});
   sun.shadow.camera.updateProjectionMatrix();
   sun.shadow.bias=dusk?-.00010:-.00009;sun.shadow.normalBias=dusk?.033:.027;
   sun.shadow.needsUpdate=true;
   B.setDusk?.(dusk);leaves.setDusk?.(dusk)
 }
 setDusk(false);
 buildBaitaSurface(T,district,B.probe);
 buildBaitaNets(T,district,B);
 buildBaitaBorder(T,district,B,leaves);
 buildBaitaNorth(B,T,district);
 buildBaitaAcademic(B);
 const shadeTrack=buildBaitaTrack(T,district,B);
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
 const green=0x144e42,white=0xfff8ee,red=0xff481c,steel=0xe2e4d7,pad=0x146257;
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
   for(const y of [3.12,3.84]){
     box(s*.74,y,-.449,.102,.107,.041,green);
     bar(s*.74,y,-.46,s*.74,y,-.356,.026,steel,8)
   }
   bar(s*.06,2.965,-.34,s*.11,3.045,-.208,.01,red);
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
 const showFrames=repeat(T.mergeGeometries(parts),new T.MeshStandardMaterial({vertexColors:true,roughness:.52,metalness:.14}),'相邻场地 / 篮架');
 const showGlass=repeat(new T.PlaneGeometry(1.8,1.05).translate(0,3.425,-.39),B.board,'相邻场地 / 篮板',false);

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
   const a=rand()*6.28,hex=[0x8dab78,0x89a367,0xacae68,0x74976b,0x85a464][Math.floor(rand()*5)];
   const rad=.021*h;
   const driftX=.043*h*Math.cos(a),driftZ=.037*h*Math.sin(a),tight=z===-44.52;
   const low=Math.min(1.16,h*.29);
   trunks.stem(x,y+low/2,z,rad+.013,low,0xcac5b9);
   trunks.beam(x,y+low*.94,z,x+driftX*.4,y+h*.43,z+driftZ*.4,rad*1.67,0x675945,'bark');
   trunks.beam(x+driftX*.4,y+h*.425,z+driftZ*.4,x+driftX,y+h*.84,z+driftZ,rad*1.09,0x524939,'bark');
   const close=x>-75&&x<74&&z<54&&z>-59;
   const lean=1+.095*Math.sin(x*5+z);
   const n=dense?67:26;
   for(let j=0;j<n;j++){
     const t=j/n,az=a+j*2.4+.22*Math.cos(j*11+a);
     const lobe=.90+.19*Math.sin(az*3+a)+.104*Math.cos(az*5-a);
     const d=r*(.52+.58*rand())*lobe*Math.sqrt(1-t*t);
     const u=x+d*Math.cos(az)+driftX*t,v=z+d*Math.sin(az)*(tight?.36:1)+driftZ*t;
     const b=y+h*((.465+.442*t+.129*rand())*lean+.051*Math.sin(az*3+a));
     if(j<(close?10:5)){
       const f=.28+.034*j,alpha=Math.max(0,Math.min(1,(f-low/h)/(.43-low/h)));
       const k=.4*alpha+.6*Math.max(0,(f-.43)/.41);
       const ox=x+driftX*k,oz=z+driftZ*k;
       const bx=x+.44*(u-x)+r*.103*Math.cos(az+1.35),bz=z+.46*(v-z),by=y+h*(f+.096);
       trunks.beam(ox,y+h*f,oz,bx,by,bz,h*(.025-.0014*j),0x554937,'bark');
       trunks.beam(bx,by,bz,u,b,v,.013*h,0x483e30,'bark');
       if(close){
         const sx=u+.22*r*Math.cos(az+1.55),sz=v+.22*r*Math.sin(az+1.55);
         trunks.beam(bx,by,bz,sx,b+.052*h,sz,.008*h,0x544536,'bark');
         trunks.beam((bx+u)*.5,(by+b)*.5,(bz+v)*.5,u-.13*r,b+.054*h,v-.08*r,.005*h,0x504537,'bark');
         for(let k=0;k<2;k++)leaves.spray(sx,b+.052*h,sz,.62*r,.48*r,az+k*1.6,.4,.4*Math.sin(a+j),1,hex,.51+.13*k)
       }
     }
     const w=r*(dense?.52:.81)*(.83+rand()*.47);
     for(let k=0;k<3;k++)
       leaves.spray(u,b,v,w*1.16,w*(.92+.19*Math.cos(az)),az+k*1.04,rand()*1.7-.85,rand()*3-1.5,0,hex,
         (.35+.79*t-.16*Math.cos(az+.35))*(.8+.41*rand()));
     // Smaller terminal sprays break up the outer canopy, without changing
     // the common planting seed or the neighbouring trees' heights.
     if(close&&j%2===0)leaves.spray(u+.18*r*Math.cos(az),b-.055*h,v+.13*r*Math.sin(az),w*.85,w*.73,az+.54,-.54,.35*Math.sin(a+j),1,hex,.62+.64*t)
   }
   shadows.push([x,y+.012,z,2.9*r,2.15*r])
 }
 function shrub(x,y,z,r){
   for(let i=0;i<8;i++)leaves.spray(x+r*(rand()-.5),y+.04+rand()*.17,z+.55*(rand()-.5),r,r*(.66+.16*Math.cos(x*2+z)),i*.91,.15,rand()*1.5-.82,3,0x90a769,.41+rand()*.43)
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
 for(const z of [31,32.15]){
   shadows.push([64.45,.006,z,1.56,1.29]);
   for(const s of [-1,1])shadows.push([64.69,.004,z+s*.32,.42,.29],[64.22,.004,z+s*.21,.33,.22])
 }
 for(const z of [-43.36,4,34.8])shadows.push([-.94,.006,z,1.06,1.04]);
 shadows.push([16,.008,36.73,13,3.8]);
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
 const captures=[];
 // A static cube per time of day. Capture only the campus, never a player,
 // the ball or UI. Undo the 180 degree court swap in the lookup direction.
 function reflectCampus(renderer,quality){
   const u=B.probe,key=air.twilight.value;
   if(!quality){u.probeReady.value=0;return}
   const sign=district.matrixWorld.elements[0];
   u.probePoint.value.set(4.5,6,-3.425).applyMatrix4(district.matrixWorld);
   if(!captures[key]){
     const target=new T.WebGLCubeRenderTarget(384,{generateMipmaps:true,minFilter:T.LinearMipmapLinearFilter});
     const cube=new T.CubeCamera(.35,420,target);
     cube.position.copy(u.probePoint.value);
     const old=sky.position.clone(),clear=renderer.autoClear;
     sky.position.copy(cube.position);renderer.autoClear=true;
     u.probeReady.value=0;u.campusMap.value=null;
     try{cube.update(renderer,world)}finally{sky.position.copy(old);renderer.autoClear=clear}
     captures[key]={sign,target}
   }
   u.campusMap.value=captures[key].target.texture;
   u.probeReady.value=1;u.captureSign.value=sign*captures[key].sign
 }
 function prime(scene,renderer,quality){
   const bit=quality?1:2;
   shadeTrack(renderer,quality,world,air.solar.value,air.twilight.value);
   if(primed&bit){reflectCampus(renderer,quality);return}
   const probe=new T.PerspectiveCamera(110,1.65,.1,392);
   probe.position.set(9,111,-3.425).applyMatrix4(district.matrixWorld);
   probe.lookAt(new T.Vector3(8,0,-4.425).applyMatrix4(district.matrixWorld));probe.updateMatrixWorld();
   showFrames(probe);showGlass(probe);
   renderer.render(scene,probe);
   reflectCampus(renderer,quality);
   primed|=bit
 }
 return {sky,sun,bounce,hemi,ready,prime,board:B.board,practice,setSpot,setDusk,get spot(){return spot},update(t,quality,camera){
   clock.value=t;
   if(camera){
     camera.updateMatrixWorld();updateLOD(camera);showFrames(camera);showGlass(camera)
   }
 }}
};
