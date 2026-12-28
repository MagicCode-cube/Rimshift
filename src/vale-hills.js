// Alpine foothills, tree line, a spring-fed pool and twin falls.
window.buildValeHills=function(e){
 const {T,pi,tau,sin,cos,min,max,abs,pow,rnd,pick,mix,clamp,clock,mesh,texture,
   land,far,spray,shadow,foliage,grassHeight:H}=e;
 const point=(a,r,y)=>[sin(a)*r,y,5-cos(a)*r];
 // Two ridgelines with folded faces and a serrated snow line.
 for(let layer=0;layer<2;layer++){
   let prev;
   const phase=layer*4.4,n=768;
   for(let j=0;j<=n;j++){
     const a=(j%n)*tau/n,k=a+phase,r=layer?77:122;
     const h=layer?12+5*sin(k*6)+2.4*sin(k*14)+1.4*cos(k*24)+.35*sin(118*k):
       31+8*cos(k*7+1.6)+4.2*cos(k*16)+2.1*sin(k*32)+1.52*sin(k*64)+.86*sin(k*144)+.37*cos(k*317);
     const top=point(a,r,h),snow=point(a+.023*sin(k*8),r-3,h*.79+1.6*sin(k*89)+.62*cos(k*165)),base=point(a,r-14,-3);
     const crag=point(a,r-8+cos(k*20)*2,h*.45+3*sin(k*21));
     if(prev){
       const [p,s,b,c]=prev,shade=top[1]>p[1],tint=shade?1.12:.72;
       const low=layer?0x398977:0x4275a4;
       land.face([b,base,c],low,[.64,.72,tint]);
       land.face([base,crag,c],layer?0x459889:0x558ac1,[.71,tint*.94,tint]);
       land.face([c,crag,snow,s],layer?0x549489:0x5886b3,tint);
       const snowcap=!layer&&h>26+1.6*cos(a*13);
       land.face([s,snow,top,p],layer?0x438875:snowcap?(shade?0xfffaff:0xc7dffa):0x648ec1,
         snowcap?[.71,.89,1.13,1.05]:tint);
     }
     prev=[top,snow,base,crag]
   }
 }
 // The central 24 x 18 patch is flat even at full spectator height.
 const N=48;
 for(let j=-N;j<N;j++)for(let i=-N;i<N;i++){
   const x=i*1.6,z=5.2+j*1.6;
   if(abs(x+.8)<11.1&&abs(z-4.4)<8)continue;
   const p=(u,v)=>[u,H(u,v),v],a=p(x,z),b=p(x+1.6,z),c=p(x+1.6,z+1.6),d=p(x,z+1.6);
   const v=.96+.11*sin(x*.31+z*.13)+.085*cos(z*.62)+rnd(-.035,.035);
   const wheat=(x<-3&&z<-6&&z>-14+x*.17&&x>-32)||(z>22&&z<33&&x<25&&x>4);
   const field=wheat?0xe9b945:abs(x)<16&&abs(z-5.2)<13?0x619c36:
     abs(x)>36||abs(z)>40?0x83a949:0x91bb40;
   land.face([a,b,c],field,v);land.face([a,c,d],field,v*.99)
 }
 // Irregular layered crowns have lighter upper leaves and cool undersides.
 function crown(x,y,z,w,h,d,color,n=7,batch=foliage){
   const ring=[],base=[x,y-h,z],tip=[x+w*.15,y+h,z];
   for(let i=0;i<n;i++){
     const a=i*tau/n,t=rnd(.8,1.12);
     ring.push([x+w*t*sin(a),y+rnd(-.3,.27)*h,z+d*t*cos(a)])
   }
   for(let i=0;i<n;i++){
     const a=ring[i],b=ring[(i+1)%n],l=.86+.23*cos(i*tau/n+1.4);
     batch.face([base,a,b],color,[.37,l*.77,l*.71]);
     batch.face([a,b,tip],color,[l,l*.92,1.24])
   }
 }
 function pine(x,y,z,h,slim=false){
   const w=h*(slim?.235:.53),n=x*x+z*z<1100?5:3;
   const c=pick([0x84a4af,0x8db6a4,0xb7bd9c,0x89bba3,0x93bdcb]);
   shadow(x+.18*h,z-.083*h,.41*h,.16*h);
   if(h>3)far.turn(x,y-.36,z,[[0,h*.023],[h*.66,h*.009]],0x684937,7);
   for(let j=0;j<n;j++)
     spray(x,y+h*.454,z,w,h*1.11,j*pi/n+x,0,0,2,c,1.05+.14*cos(j))
 }
 function tree(x,y,z,h,light=false){
   const trunk=far.local(x,y,z);
   trunk.turn(0,0,0,[[-.38,h*.081],[h*.08,h*.053],[h*.31,h*.039],[h*.57,h*.024],[h*.83,.04]],0x64452e,14);
   for(let j=0;j<9;j++){
     const a=trunk.local(0,h*(.26+.041*j),0,j*2.39);
     a.local(0,0,0,0,-.8).turn(0,0,0,[[0,.03*h],[.19*h,.018*h],[.36*h,.006*h]],0x63432e,9);
     a.beam(h*.17,h*.164,h*.29,h*.245,0,h*.014,h*.016,0x76513a);
     a.beam(h*.24,h*.224,h*.26,h*.30,0,h*.008,h*.008,0x76513a)
   }
   shadow(x,z,h*.26,h*.31);shadow(x+h*.45,z-h*.2,h*.54,h*.42);
   const tint=light?0xffffe5:pick([0xc3ee9c,0xc0e499,0xb9f9af,0xd4eb94]);
   const count=h>5?67:44;
   for(let i=0;i<count;i++){
     const a=i*2.399,t=i/count,w=rnd(.279,.426)*h,r=h*rnd(.29,.44)*Math.sqrt(1-t*t);
     const u=x+sin(a)*r,v=z+cos(a)*r,b=y+h*(.54+.43*t+rnd(-.089,.066));
     const k=(.27+.94*t+.23*cos(a+.95))*(light?1.15:1.02);
     for(let j=0;j<4;j++)spray(u,b,v,w,w*.88,a+j*.81,rnd(-.68,.74),rnd(-1.5,1.5),
       light&&j<2?1:0,tint,k*rnd(.85,1.15))
   }
 }
 Object.assign(e,{pine,crown});
 for(let i=0;i<790;i++){
   const a=rnd(0,tau),r=rnd(43,71),[x,,z]=point(a,r,0);
   pine(x,H(x,z)-.39,z,rnd(2,7))
 }
 for(let i=0;i<128;i++){
   const a=rnd(0,tau),r=rnd(23,43),[x,,z]=point(a,r,0);
   if(z<-8&&x>-30&&x<32||z>17&&abs(x)<22)continue;
   pine(x,H(x,z)-.22,z,rnd(3,8),i%4===0)
 }
 for(const [x,z,h,light] of [[-15.5,-3.6,8.4],[-14.3,12,8.4],[14.4,14.4,8],[16,-6,6.3,1],
   [9.6,-12,5.1],[-5.7,-19,4,1],[-27,6,9],[23,1,6],[-8.3,19.5,6.6,1],[9,21,6.6],[-24,22,6.7],[29,14,9.7],
   [-2,-37,4.7],[-13,36,7],[5,-26,4.2,1],[-36,-21,9],[15,34,8]])tree(x,H(x,z)-.1,z,h,light);
 // Glacial slate columns are capped with moss. Their front edge recedes
 // behind the flow, leaving a continuous clear channel down to the pool.
 function crag(x,z,y,w,d,h,n=8){
   const ring=[],c=pick([0x647584,0x72838a,0x797e81,0x677988,0x6d8190]);
   for(let i=0;i<n;i++){
     const a=i*tau/n,q=rnd(.85,1.14),u=sin(a)*w*q,v=cos(a)*d*q,b=y+h+rnd(-.04,.04)*h;
     ring.push([[x+u*1.14,y,z+v*1.16],[x+u,y+.64*h,z+v],[x+u*.88,b-.38,z+v*.9],[x+u*.85,b,z+v*.86]])
   }
   for(let i=0;i<n;i++){
     const a=ring[i],b=ring[(i+1)%n],l=.91+.38*cos(i*tau/n+1.03);
     land.face([a[0],b[0],b[1],a[1]],c,[.29,.49,l,l*.81]);
     land.face([a[1],b[1],b[2],a[2]],c,[l*.85,l,l*1.18,l]);
     land.face([a[2],b[2],b[3],a[3]],0x66923c);
     land.face([a[3],b[3],[x,y+h+.04,z]],0x95bd48,l);
     const [u,v,t]=a[3];
     // Keep a channel between the banks all the way to the plunge pool.
     if(t<-24&&v<16.7&&((u>21.5&&u<30.7)||abs(u/(9.5-t)-.545)<.118))continue;
     for(let j=0;j<3;j++)
       spray(u,v+.08,t,w*.85,.6+.48*d,j*1.04,.6,.23*j,0,0xa7c55d,1.1);
     if(h>5&&i%2===0){
       const s=i*tau/n;
       for(let j=0;j<6;j++){
         const r=.85+.018*j;
         spray(x+(u-x)*r,v-.31*j,z+(t-z)*r,w*.65,1.48,s,.38,s*.43,0,0x85ac4c,.89)
       }
     }
   }
 }
 const rim=x=>17+min(5,abs(x-27)*.42)+.9*cos(x*.49);
 for(let i=0;i<22;i++){
   const x=11+i*2.05,z=-43+sin(i)*1.6,h=rim(x)-max(0,21-x)*1.55;
   crag(x,z,-3,3.8,5.9,h+3);
   for(let k=0;k<4;k++)pine(x+rnd(-1,1),h-.29,z+rnd(-2,1),rnd(2.4,6.2))
 }
 for(let i=0;i<46;i++){
   const x=rnd(10,48),z=rnd(-34,-26),gap=abs(x-26);
   if(gap<8)continue;
   const h=rnd(4,17)*clamp((x-8)/12);
   crag(x,z,-3,rnd(1.4,3.8),rnd(1.8,4.3),h+3);
   pine(x,h-.16,z,rnd(2.5,5.2))
 }
 for(const [x,z,h,w] of [[20,-38,17,3.1],[26.5,-39,18,1.7],[33,-38,19,3],[35,-30,14,4],[19,-31,10,3.8],[17,-28,6,3],[32,-30,6,4],[20,-25,3,2.7],[31,-23,2,2.5]]){
   crag(x,z,-3,w,2.65,h+3);pine(x,h,z,rnd(2.1,4.4))
 }
 // Curved lip, vertical ribbons, then a short cascade over a lower shelf.
 const falls=[];
 function fall(x,z,y,base,w,reach){
   const profile=[[0,0,.9],[.16,.29,.88],[.29,.9,.94],[.43,2,.95],[.56,4,1],[.73,7,1.07],[1,11,1.28]];
   for(let i=0;i<profile.length-1;i++){
     function pos(j,s){
       const [v,d,k]=profile[j];
       return [x+s*k*w*.5,y-(y-base)*d/11,z+v*reach]
     }
     const v=profile[i][1]/11,t=profile[i+1][1]/11;
     falls.push(...pos(i,-1),0,v,...pos(i,1),1,v,...pos(i+1,1),1,t,
       ...pos(i,-1),0,v,...pos(i+1,1),1,t,...pos(i+1,-1),0,t)
   }
 }
 fall(23.4,-38,17.1,2.65,3.1,5.1);fall(28.7,-37.4,17.1,2.75,2.66,5.6);
 for(let i=0;i<5;i++)crag(21+i*2.46,-30,-2,2.2,3.65,4.63);
 fall(23.4,-28.3,2.84,-.58,4.8,4.4);fall(28.5,-28.1,2.88,-.58,3.15,3.8);
 const strip=new T.InterleavedBuffer(new Float32Array(falls),5),g=new T.BufferGeometry();
 g.setAttribute('position',new T.InterleavedBufferAttribute(strip,3,0));g.setAttribute('uv',new T.InterleavedBufferAttribute(strip,2,3));
 const flow=new T.ShaderMaterial({side:T.DoubleSide,uniforms:{clock},
   vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
   fragmentShader:`varying vec2 v;uniform float clock;
    void main(){
      float y=v.y-clock*.57;
      float u=v.x+.009*sin(y*13.+v.x*19.);
      float stripe=sin(u*43.+sin(y*11.))*.17+cos(u*125.+y*4.)*.14;
      float mist=pow(abs(v.x-.5)*2.,4.)+.32*pow(v.y,3.);
      float froth=sin(y*114.+sin(u*71.)*2.)*cos(u*87.-y*55.);
      float foam=.41+stripe+.17*sin(y*28.+sin(u*60.))-.14*cos(u*18.)+mist+froth*.23;
      gl_FragColor=vec4(mix(vec3(.44,.735,.875),vec3(.95,.995,1.),smoothstep(.0,.92,foam)),1.);
    }`
 });
 mesh(g,flow,'twin falls');
 // Water reflects a cool sky with bright broken bands under the spray.
 const pond=mesh(new T.CircleGeometry(1,48),new T.ShaderMaterial({uniforms:{clock},
   vertexShader:`varying vec2 v;void main(){v=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
   fragmentShader:`varying vec2 v;uniform float clock;void main(){
    float wave=sin(v.y*237.+sin(v.x*33.+clock*1.7)*1.5+clock*2.);
    float f=wave*.5+.5*cos(v.x*45.+v.y*51.+clock*.9);
    gl_FragColor=vec4(mix(vec3(.18,.66,.72),vec3(.83,.99,1.),smoothstep(.52,.98,f)+.18*wave),1.);}`
 }),'mill pond');pond.rotation.x=-pi/2;pond.scale.set(14,11,1);pond.position.set(22,-.48,-18);
 for(let i=0;i<40;i++){
   const a=rnd(0,tau),x=22+cos(a)*13,z=-18+sin(a)*10;
   if(z<-25||H(x,z)>.1)continue;
   crag(x,z,-2,1.5,1.3,rnd(1.6,2.35))
 }
 const haze=texture(128,128,c=>{
   const g=c.createRadialGradient(64,64,2,64,64,64);g.addColorStop(0,'#ffffffc0');g.addColorStop(.47,'#d7faff73');g.addColorStop(1,'#c7eeff00');
   c.fillStyle=g;c.fillRect(0,0,128,128)
 });
 const mist=new T.InstancedMesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map:haze,transparent:true,depthWrite:false,side:T.DoubleSide,forceSinglePass:true}),36);
 const o=new T.Object3D();o.rotation.y=-.54;
 for(let i=0;i<36;i++){
   const low=i%2,w=rnd(2,6.35);
   o.scale.set(w,w*.92,1);o.position.set(rnd(20,30),rnd(.1,2.4)+(low?-.73:2.44),low?-23:-28.3);
   o.updateMatrix();mist.setMatrixAt(i,o.matrix)
 }
 mist.name='Clover / waterfall spray';pond.parent.add(mist)
};
