window.buildCoast=function(scene){
 const T=THREE, V=(...a)=>new T.Vector3(...a), pi=Math.PI;
 let seed=341,rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296), r=(a,b)=>a+(b-a)*rand();
 const world=new T.Group();scene.add(world);
 const flat=(color,opts)=>new T.MeshBasicMaterial({color,...opts}), lit=(color,opts)=>new T.MeshStandardMaterial({color,roughness:.72,...opts});
 const dark=lit(0x263344),iron=lit(0x526372),wood=lit(0xce6843);
 function mesh(g,m,x=0,y=0,z=0,p=world){const obj=new T.Mesh(g,m);obj.position.set(x,y,z);p.add(obj);return obj}
 function box(x,y,z,w,h,d,m){return mesh(new T.BoxGeometry(w,h,d),m,x,y,z)}
 function pipe(a,b,rad,m,top=rad,n=8){
 const dir=b.clone().sub(a),mid=a.clone().lerp(b,.5), o=mesh(new T.CylinderGeometry(top,rad,dir.length(),n),m,...mid.toArray());o.quaternion.setFromUnitVectors(V(0,1,0),dir.normalize());return o}
 function texture(w,h,draw){
 const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);
 const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=8;return tex}
 scene.fog=new T.FogExp2(0xffb299,.016);
 const hemi=new T.HemisphereLight(0xfff1ff,0xffc7b9,1.58);scene.add(hemi);
 const sun=new T.DirectionalLight(0xffd0a0,2.38);sun.position.set(9,8,-12);sun.target.position.set(0,0,3);scene.add(sun,sun.target);
 sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);
 Object.assign(sun.shadow.camera,{left:-13,right:13,bottom:-11,top:11,near:.1,far:44});sun.shadow.normalBias=.018;sun.shadow.bias=-.00015;sun.shadow.radius=3;
 const front=new T.DirectionalLight(0xbde3ff,.87);front.position.set(-5,7,5);scene.add(front);
 const sky=new T.Mesh(new T.SphereGeometry(160,48,32),new T.ShaderMaterial({
 side:T.BackSide,depthWrite:false,vertexShader:`varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}`,
 fragmentShader:`varying vec3 v;
 float hash(vec2 p){vec3 a=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
 float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
 float fb(vec2 p){float f=0.,a=.5;for(int i=0;i<6;i++){f+=a*noise(p);p=mat2(1.69,1.1,-1.1,1.69)*p+5.;a*=.5;}return f;}
 void main(){vec3 dir=normalize(v);float h=max(0.,dir.y);
 vec3 light=normalize(vec3(.30,.19,-1.));float dist=length(dir-light);
 vec3 c=mix(vec3(1.,.79,.52),vec3(1.,.50,.43),smoothstep(.0,.21,h));
 c=mix(c,vec3(.41,.44,.74),smoothstep(.10,.51,h));
 c=mix(c,vec3(.07,.22,.52),smoothstep(.38,.95,h));
 vec2 p=dir.xz/(.08+h)*vec2(.86,1.65);
 float cl=fb(p+1.9);float f=cl+.12*fb(5.*p);
 float mask=smoothstep(.555,.605,f)*smoothstep(.015,.22,h);
 vec3 clouds=mix(vec3(1.,.74,.53),mix(vec3(1.,.51,.44),vec3(.57,.45,.69),smoothstep(.12,.55,h)),smoothstep(.58,.71,f));
 c=mix(c,clouds,mask*.88);
 c+=vec3(.37,.28,.09)*exp(-dist*4.)+vec3(.5,.4,.18)*exp(-dist*13.);
 c=mix(c,vec3(1.,1.,.86),1.-smoothstep(.064,.066,dist));
 gl_FragColor=vec4(c,1.);}`}));
 sky.renderOrder=-10;scene.add(sky);
 const water=mesh(new T.PlaneGeometry(230,230),new T.ShaderMaterial({vertexShader:`varying vec3 v;void main(){v=(modelMatrix*vec4(position,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(v,1.);}`,fragmentShader:`varying vec3 v;void main(){vec3 d=normalize(v-cameraPosition);float t=fract(sin(dot(floor(v.xz*vec2(1.4,10.)),vec2(13.149,23.721)))*48743.);float g=pow(max(0.,dot(normalize(d.xz),normalize(vec2(.3,-1.)))),40.);vec3 c=mix(vec3(.16,.42,.59),vec3(1.,.65,.53),pow(1.-abs(d.y),14.));c+=.07*t+vec3(1.,.61,.3)*smoothstep(.35,1.2,t*g);gl_FragColor=vec4(c,1.);}`}),0,-1.9,0,scene);water.rotation.x=-pi/2;
 // A printed acrylic surface. All lines share the hoop's metric coordinate system.
 const court=texture(2560,2048,(c,w,h)=>{
 c.scale(w/24,h/18);c.translate(12,3.8);
 const rect=(x,z,a,b,col)=>{c.fillStyle=col;c.fillRect(x,z,a,b)};
 const path=(pts,width,col,close=false)=>{c.beginPath();for(let [x,z] of pts)c.lineTo(x,z);if(close)c.closePath();c.strokeStyle=col;c.lineWidth=width;c.stroke()};
 const ink='#fff2db', line=(pts,l=.05)=>path(pts,l,ink);
 const arc=(x,z,r,a=0,b=2*pi,col=ink,l=.05)=>{c.strokeStyle=col;c.lineWidth=l;c.beginPath();c.arc(x,z,r,a,b);c.stroke()};
 const text=(s,x,y,sz,color)=>{c.fillStyle=color;c.textAlign='center';c.font='italic 1000 '+sz+'px "Arial Black",Arial';c.fillText(s,x,y)};
 rect(-12,-4,24,19,'#193046');rect(-9,-1.575,18,13.5,'#12617a');
 c.fillStyle='#237e90';c.beginPath();c.arc(0,0,6.75,0,pi);c.lineTo(-6.75,-1.575);c.lineTo(6.75,-1.575);c.fill();
 for(let side of [-1,1]){
 c.save();c.scale(side,1);
 for(let i=0;i<5;i++)path([[3+i*.55,11.92],[8.98,6+i*.53]],.15,'#2d8d99');
 for(let i=0;i<32;i++)path([[9.35,-1.5+i*.42],[9.7,-1.84+i*.42]],.08,'#f97549');
 c.restore()}
 rect(-2.45,-1.575,4.9,5.8,'#e05732');rect(-2.425,-1.55,4.85,1.55,'#c73b2b');
 for(let i=0;i<12;i++)path([[-2.42,i*.33],[-1.95,i*.33-.3]],.08,'#f27942');
 arc(0,4.225,1.8,0,pi);c.setLineDash([.32,.22]);arc(0,4.225,1.8,pi,2*pi);c.setLineDash([]);
 line([[-9,-1.575],[9,-1.575],[9,11.925],[-9,11.925],[-9,-1.575]]);
 line([[-2.45,-1.575],[-2.45,4.225],[2.45,4.225],[2.45,-1.575]]);
 arc(0,0,1.25,0,pi);for(let s of [-1,1]){
 line([[1.25*s,0],[1.25*s,-.4]]);
 for(let z of [.2,1.1,2.05,3,3.9])line([[2.45*s,z],[2.62*s,z]]);
 line([[s*6.6,-1.575],[s*6.6,Math.sqrt(6.75**2-6.6**2)]]);
 c.save();c.translate(s*7.84,3.8);c.rotate(-s*pi/2);
 text('S U N S E T    /    0 2',0,.19,.42,'#51acb7');
 for(let i=0;i<5;i++)path([[-3.4+i*.18,.28],[-3.16+i*.18,-.21]],.09,'#f77c47');
 c.restore();
 text('02',s*5.45,-.58,.72,'#51a0a5')}
 let a=Math.acos(6.6/6.75);arc(0,0,6.75,a,pi-a);arc(0,11.925,1.8,pi,2*pi);
 text('R I M S H I F T     / /     S U N S E T    B A Y',0,13.07,.62,ink);
 text('S U N S E T',-4.9,-2.16,.5,ink);text('C O U R T',4.9,-2.16,.5,ink);
 text('RIMSHIFT',0,3.1,.69,'#ffb465');text('B A S K E T B A L L',0,3.46,.21,'#ffd680');
 for(let i=0;i<490;i++){c.globalAlpha=r(.02,.13);arc(r(-9,9),r(-2,10),r(.08,.38),r(0,4),r(4,6),rand()<.5?'white':'black',r(.004,.028))}c.globalAlpha=1;
 let pix=c.getImageData(0,0,w,h),d=pix.data;
 for(let i=0;i<d.length;i+=4){let n=r(-12,12);d[i]+=n;d[i+1]+=n;d[i+2]+=n}c.putImageData(pix,0,0)
 });
 const deck=mesh(new T.PlaneGeometry(24,18),lit(0xeeeeee,{map:court,roughness:.54}),0,0,5.2,scene);deck.rotation.x=-pi/2;deck.receiveShadow=true;
 box(0,-.35,5.2,24,.68,18,dark);
 // Oceanfront towers and layered coastal hills.
 for(let row=0;row<3;row++){
 let data=[],base=59+row*16;
 for(let j=0;j<=300;j++){
 const a=j*pi/150,h=3+row*1.1+2*Math.cos(a*11+row)+Math.sin(a*19)+r(0,1.4),x=base*Math.sin(a),z=base*Math.cos(a);
 data.push(x,-3,z,x,h,z)}
 let geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(data,3));let inds=[];for(let k=0;k<600;k+=2)inds.push(k,k+1,k+2,k+1,k+2,k+3);geo.setIndex(inds);mesh(geo,flat([0x745276,0x714979,0x9a5271][row],{side:T.DoubleSide}))}
 const city=Array.from({length:6},(_,i)=>{
 const map=texture(256,512,(c,w,h)=>{
 c.fillStyle=['#354467','#2a3357','#704465','#555078','#434b72','#273657'][i];c.fillRect(0,0,w,h);
 for(let y=10;y<h;y+=17)for(let x=6;x<250;x+=14){
 c.fillStyle=rand()<.18?['#ffb56c','#ffd583','#fa8572'][i%3]:rand()<.4?'#151d41':'#6e6685';c.fillRect(x,y,10,9)}
 let g=c.createLinearGradient(0,0,60,0);g.addColorStop(0,'#ff9b61ec');g.addColorStop(.16,'#f9855e99');g.addColorStop(1,'#ed4c4300');c.fillStyle=g;c.fillRect(0,0,w,h)
 });return flat(0xffffff,{map})});
 for(let i=0;i<140;i++){
 let ang=r(-pi,pi),dist=r(30,60),x=Math.sin(ang)*dist,z=Math.cos(ang)*dist;
 if(z<0&&x>-.48*dist&&x<.68*dist)continue;
 let h=r(4,20)+(z>0?5:0),w=r(2.6,6),m=city[i%6];
 box(x,h/2-2,z,w,h,w,m);
 if(rand()<.46){box(x,h-1.6,z,w*.67,1,w*.66,m);pipe(V(x,h-1,z),V(x,h+1.5,z),.065,iron)}
 }
 const fenceTex=texture(128,128,c=>{c.lineWidth=6;c.strokeStyle='#142238';c.beginPath();c.moveTo(0,0);c.lineTo(128,128);c.moveTo(128,0);c.lineTo(0,128);c.stroke()});
 fenceTex.wrapS=fenceTex.wrapT=T.RepeatWrapping;
 const fence=(x,z,l,angle,h)=>{
 let m=fenceTex.clone();m.repeat.set(l/.19,h/.24);m.needsUpdate=true;
 let net=mesh(new T.PlaneGeometry(l,h),flat(0xffffff,{map:m,transparent:true,opacity:.58,side:T.DoubleSide,depthWrite:false}),x,h/2,z,scene);net.rotation.y=angle;
 let count=Math.round(l/2.5);
 let vec=(a,y)=>V(x+Math.cos(angle)*a,y,z-Math.sin(angle)*a);
 for(let i=0;i<=count;i++){let p=vec(i*l/count-l/2,0);pipe(p,p.clone().setY(h+.1),.044,dark);pipe(p.clone().setY(h-.04),p.clone().setY(h+.02),.051,iron)}
 for(let y of [.08,h*.53,h])pipe(vec(-l/2,y),vec(l/2,y),.033,dark);
 box(x,.11,z,l,.22,.16,dark).rotation.y=angle};
 fence(0,-3.5,22.6,0,1.55);fence(0,13.8,22.6,0,3.1);
 for(let s of [-1,1])fence(11.3*s,5.15,17.3,pi/2,3.1);
 // Hand-cut palm leaflets in layered crowns.
 const trunk=lit(0x533847),leafMats=[0x083646,0x115252,0x16384a,0x216456].map(c=>lit(c,{side:T.DoubleSide}));
 function palm(x,z,h){
 let tilt=r(-1.3,1.3),p=V(x,-2,z);
 for(let i=1;i<=16;i++){let q=V(x+tilt*(i/16)**2,-2+(h+2)*i/16,z);pipe(p,q,.22-i*.006,trunk,.19-i*.006);p=q}
 for(let k=0;k<20;k++){
 let a=2.4*k,A=V(Math.cos(a),0,Math.sin(a)),B=V(-A.z,0,A.x),len=r(2.4,4.3)*Math.min(1,h/6),up=k/20*3.35-.55,fall=r(1.3,2.7),v=[];
 const pt=t=>p.clone().addScaledVector(A,t*len).add(V(0,up*t-fall*t*t,0));
 for(let j=0;j<21;j++){
 let t=j/21,q=pt(t),q1=pt(t+.053),w=(.11+.33*Math.sin(pi*t))*(.8+rand()*.35);
 for(let s of [-1,1]){
 let tip=pt(t+.13).addScaledVector(B,s*w);tip.y-=w*.87;
 let edge=pt(t+.155).addScaledVector(B,s*w*.86);edge.y-=w;
 v.push(...q.toArray(),...tip.toArray(),...q1.toArray(),...q1.toArray(),...tip.toArray(),...edge.toArray())}}
 let geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(v,3));geo.computeVertexNormals();mesh(geo,leafMats[k%4])}}
 for(let [x,z,h] of [[-5,-5,6.4],[-8,-7,8],[6.8,-5.7,7],[9,-7,5.6],[-13,3,8],[13,4,8],[-9,15,9],[7,15,7],[2,18,8],[-15,-10,7],[16,-15,8]])palm(x,z,h);
 const led=flat(0xfff8d4),orange=lit(0xf55428);
 const glow=texture(128,128,c=>{let g=c.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'#fff9ceef');g.addColorStop(.25,'#ffc98055');g.addColorStop(1,'#ff7b4100');c.fillStyle=g;c.fillRect(0,0,128,128)});
 for(let s of [-1,1]){
 for(let z of [-2.7,12.85]){
 const x=s*10.4;pipe(V(x,0,z),V(x,6.5,z),.096,dark,.061);
 box(x,6.5,z,1.8,.72,.16,dark);
 for(let j=-2;j<=2;j++)for(let y of [6.36,6.65])box(x+j*.33,y,z,.27,.21,.19,led);
 let light=new T.Sprite(new T.SpriteMaterial({map:glow,blending:T.AdditiveBlending,depthWrite:false}));light.position.set(x,6.5,z+.18*Math.sign(4-z));light.scale.set(4,2.8,1);scene.add(light)}
 for(let z of [1.8,6.1]){
 for(let i=-1;i<=1;i++)box(10.17*s+i*.17,.47,z,.155,.06,2.8,wood);
 for(let y of [.73,.91])box(10.46*s,y,z,.07,.155,2.8,wood);
 for(let i of [-1,1]){
 box(10.16*s,.23,z+i*1.13,.45,.46,.085,dark);box(10.46*s,.53,z+i*1.13,.07,.88,.065,iron)}
 box(10.16*s,.26,z+1.9,.45,.5,.5,orange);box(10.16*s,.53,z+1.9,.47,.06,.52,led)}
 }
 const banner=(x,y,z,rot,w,col,title)=>{
 let tex=texture(1024,176,(c,W,H)=>{c.fillStyle=col;c.fillRect(0,0,W,H);
 c.fillStyle=col==='#172038'?'#ff6436':'#281e39';for(let i=-1;i<12;i++){c.beginPath();c.moveTo(i*98,0);c.lineTo(i*98+36,0);c.lineTo(i*98-80,H);c.lineTo(i*98-116,H);c.fill()}
 c.fillStyle=col;c.fillRect(116,0,792,H);c.fillStyle='#fff4dc';c.font='italic 1000 88px Arial';c.textAlign='center';c.fillText(title,512,119)});
 mesh(new T.PlaneGeometry(w,w*.172),flat(0xffffff,{map:tex,side:T.DoubleSide}),x,y,z).rotation.y=rot};
 for(let s of [-1,1]){banner(4.95*s,.72,-3.43,0,5.2,s<0?'#172038':'#e94427',s<0?'RIMSHIFT':'SUNSET BAY');banner(s*11.19,1.88,4,pi/2,6,'#172038','RIMSHIFT');banner(s*5,1.14,13.7,pi,6,'#e94427','SUNSET BAY')}
 // Batch static geometry by material.
 const groups=new Map();
 for(let o of world.children){o.updateMatrix();let g=o.geometry.index?o.geometry.toNonIndexed():o.geometry;g.applyMatrix4(o.matrix);
 if(!g.attributes.uv)g.setAttribute('uv',new T.BufferAttribute(new Float32Array(g.attributes.position.count*2),2));
 if(!g.attributes.normal)g.computeVertexNormals();
 if(!groups.has(o.material))groups.set(o.material,[]);groups.get(o.material).push(g)}
 world.clear();
 for(let [m,gs] of groups){let o=mesh(T.mergeGeometries(gs),m);o.castShadow=m.isMeshStandardMaterial;for(let g of gs)g.dispose()}
 const shadowTex=texture(128,128,c=>{let g=c.createRadialGradient(64,64,1,64,64,64);g.addColorStop(0,'#120d21bf');g.addColorStop(.48,'#150c1e85');g.addColorStop(1,'#11091e00');c.fillStyle=g;c.fillRect(0,0,128,128)});
 return {sky,sun,shadow:()=>{let o=mesh(new T.PlaneGeometry(1,1),flat(0xffffff,{map:shadowTex,transparent:true,depthWrite:false}),0,.008,0,scene);o.rotation.x=-pi/2;return o}};
}
