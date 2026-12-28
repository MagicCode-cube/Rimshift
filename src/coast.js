window.buildCoast=function(scene){
 const T=THREE, V=(...a)=>new T.Vector3(...a), pi=Math.PI;
 let seed=341,rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296), r=(a,b)=>a+(b-a)*rand();
 const flat=(color,opts)=>new T.MeshBasicMaterial({color,...opts}), lit=(color,opts)=>new T.MeshStandardMaterial({color,roughness:.72,...opts});
 function mesh(g,m,x=0,y=0,z=0,p=scene){const obj=new T.Mesh(g,m);obj.position.set(x,y,z);p.add(obj);return obj}
 function texture(w,h,draw){
 const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);
 const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=8;return tex}
 scene.fog=new T.FogExp2(0xf7a994,.0105);
 const hemi=new T.HemisphereLight(0xdbe4ff,0xffbd9b,1.64);scene.add(hemi);
 const sun=new T.DirectionalLight(0xffca8e,2.74);sun.position.set(6.5,8.4,-14.5);sun.target.position.set(0,0,5);scene.add(sun,sun.target);
 sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);
 Object.assign(sun.shadow.camera,{left:-15,right:15,bottom:-9,top:13,near:.1,far:52});sun.shadow.normalBias=.018;sun.shadow.bias=-.00015;sun.shadow.radius=3;
 const front=new T.DirectionalLight(0xd5e5ff,1.07);front.position.set(-5,6,6);scene.add(front);
 const atmosphere=buildAtmosphere(scene,mesh);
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
 const deck=mesh(new T.PlaneGeometry(24,18),lit(0xeeeeee,{map:court,roughness:.69}),0,0,5.2,scene);deck.rotation.x=-pi/2;deck.receiveShadow=true;
 mesh(new T.BoxGeometry(24,.69,18),lit(0x263344),0,-.35,5.2);
 buildHarbour({scene,mesh,flat,texture});
 const breeze=buildSideline({scene,mesh,lit,flat,texture});
 const shadowTex=texture(128,128,c=>{let g=c.createRadialGradient(64,64,1,64,64,64);g.addColorStop(0,'#120d21bf');g.addColorStop(.48,'#150c1e85');g.addColorStop(1,'#11091e00');c.fillStyle=g;c.fillRect(0,0,128,128)});
 return {sky:atmosphere.sky,sun,ready:atmosphere.ready,update(t){breeze(t);atmosphere.update(t)},shadow:()=>{let o=mesh(new T.PlaneGeometry(1,1),flat(0xffffff,{map:shadowTex,transparent:true,depthWrite:false}),0,.008,0,scene);o.rotation.x=-pi/2;return o}};
}
