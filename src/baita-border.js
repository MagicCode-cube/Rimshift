// The school film at 02:26 and 02:28 shows the open entrances, short
// hedges and dark green mesh. Positions along each run are photo estimates.
window.buildBaitaBorder=function(T,district,B,leaves){
 const rail=B.batch('家炳楼、鹤鸣楼前 / 绿网与树池');
 const green=0x145344,shade=0x184232;
 const pos=[],uv=[],indices=[],hedges=[];
 function section(edge,start,end,offset){
   const side=edge!=='south',east=edge==='east',recess=offset!==undefined;
   const span=end-start,n=Math.ceil(span/3.65),height=2.2;
   const point=(u,y,v=0)=>side?[(offset??(east?65:-56.75))+(east?v:-v),y,u]:[u,y,(offset??36.15)+v];
   const box=(u,y,v,w,h,d,c,m='metal')=>rail.box(...point(u,y,v),side?d:w,h,side?w:d,c,m);
   const mid=(start+end)/2;
   for(let i=0;i<=n;i++){
     if(side&&(recess||(i===n&&end===36.15)))continue; // shared corner posts
     const u=start+span*i/n;
     box(u,1.1,0,.104,2.24,.104,green);
     box(u,.046,0,.19,.15,.19,shade);
     box(u,height+.039,0,.121,.049,.12,0x236553)
   }
   box(mid,height,0,span,.097,.083,green);
   box(mid,.16,0,span,.062,.064,green);
   // Horizontal bars belong to the two panels flanking each opening.
   for(const u of new Set([start+span/(2*n),end-span/(2*n)]))
     box(u,1.06,0,span/n,.064,.06,green);
   const k=pos.length/3;
   pos.push(...point(start,.16),...point(end,.16),...point(end,height),...point(start,height));
   uv.push(0,0,span,0,span,height-.16,0,height-.16);
   indices.push(k,k+1,k+2,k,k+2,k+3);
   if(east||recess)return;
   // A narrow band of planted soil with a painted concrete edging.
   box(mid,.062,1.21,span, .155,1.7,0x52483a,'stone');
   for(const v of [.35,2.08])box(mid,.096,v,span,.24,.135,0xe9e5d7,'stone');
   for(const u of [start,end])box(u,.096,1.21,.14,.24,1.83,0xddd8cb,'stone');
   for(let u=start+.42;u<end-.3;u+=.68)hedges.push(point(u,.37,.79));
 }
 for(const pair of [[-44,-28.3],[-25.4,-1.3],[5.3,36.15]])section('west',...pair);
 for(const pair of [[-56.75,-4.5],[.6,10.4],[21.6,23.1],[31.2,65]])section('south',...pair);
 section('east',20,36.15);
 // Three-sided recess behind the stone, open to the court.
 for(const x of [10.4,21.6])section('west',36.15,38.55,x);
 section('south',10.4,21.6,38.55);
 const stone=B.batch('鹤鸣楼前 / 题刻与台阶',16,0,37.45,Math.PI);
 for(let i=0;i<3;i++){
   const d=2.93-i*.31,w=10.14-i*.28;
   stone.box(0,.075+i*.15,d/2-.65,w,.15,d,0x746e66,'stone');
   stone.box(0,.14+i*.15,d-.65,w+.04,.034,.084,0xb7afa2,'stone');
   for(let j=-4;j<=4;j++)stone.box(j,.152+i*.15,d-.83,.012,.005,.24,0x504d47,'dark')
 }
 stone.box(0,.52,0,8.35,.15,.68,0x282929,'stone');
 stone.box(0,1.39,0,8.04,1.62,.45,0x434448,'stone');
 stone.box(0,2.214,0,8.06,.035,.465,0x706f6c,'stone');
 // Build the mineral grain once, with separate scales for inclusions and runoff.
 let seed=715;
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 function weather(ctx,w,h){
   const layer=document.createElement('canvas');
   ctx.save();ctx.globalCompositeOperation='overlay';
   for(const [sx,sy,a] of [[23,9,.16],[139,4,.085],[121,55,.12],[w,h,.32]]){
     layer.width=sx;layer.height=sy;
     const brush=layer.getContext('2d'),noise=brush.createImageData(sx,sy),p=noise.data;
     for(let i=0;i<p.length;i+=4){
       p[i]=p[i+1]=p[i+2]=random()*255;p[i+3]=255
     }
     brush.putImageData(noise,0,0);ctx.globalAlpha=a;ctx.drawImage(layer,0,0,w,h)
   }
   ctx.restore();
   const stain=ctx.createLinearGradient(0,0,0,h);
   stain.addColorStop(0,'#c7ab8455');stain.addColorStop(.12,'#60463300');
   stain.addColorStop(.78,'#39332200');stain.addColorStop(1,'#17191299');
   ctx.fillStyle=stain;ctx.fillRect(0,0,w,h);
   const map=new T.CanvasTexture(ctx.canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
   return map
 }
 const rock=document.createElement('canvas');rock.width=rock.height=512;
 const rc=rock.getContext('2d');rc.fillStyle='#98644e';rc.fillRect(0,0,512,512);
 for(let i=0;i<80;i++){
   let y=random()*512;rc.beginPath();rc.moveTo(0,y);
   for(let x=0;x<=512;x+=12)rc.lineTo(x,y+=random()*5-2.5);
   rc.strokeStyle=i%3?'#361e121f':'#e6b48740';rc.lineWidth=random()*4;rc.stroke()
 }
 const rockMap=weather(rc,512,512);
 const rocks=new T.InstancedMesh(new T.CylinderGeometry(.91,1,1,26,18),new T.MeshStandardMaterial({
   map:rockMap,bumpMap:rockMap,bumpScale:.022,roughness:.88
 }),8);
 const verts=rocks.geometry.attributes.position;
 for(let i=0;i<verts.count;i++){
   const x=verts.getX(i),z=verts.getZ(i),y=verts.getY(i),angle=Math.atan2(z,x);
   const top=Math.max(0,y*12-5);
   const r=1+.068*Math.sin(angle*5)+.047*Math.cos(23*y+3*angle)+.024*Math.sin(12*angle-y*28)-top*(.12+.053*Math.sin(7*angle));
   verts.setXYZ(i,x*r,y+top*(x*.026+.013*Math.sin(5*angle)),z*r)
 }
 rocks.geometry.computeVertexNormals();
 const pose=new T.Object3D();let index=0;
 for(const s of [-1,1]){
   for(const [x,z,r,h] of [[4.21,.04,.46,1.52],[3.92,.59,.39,1.23],[3.52,.88,.29,.69],[4.43,.69,.26,.88]]){
     pose.position.set(16-s*x,.45+h/2,37.45-z);pose.scale.set(r,h,r);pose.rotation.y=random()*6;
     pose.updateMatrix();rocks.setMatrixAt(index,pose.matrix);
     rocks.setColorAt(index++,new T.Color().setScalar(.65+random()*.35))
   }
 }
 rocks.name='题刻两侧 / 棕色柱石';rocks.receiveShadow=rocks.castShadow=true;district.add(rocks);
 // Probable reading from the school film and the published school spirit.
 const lettering=document.createElement('canvas');lettering.width=2048;lettering.height=416;
 const ink=lettering.getContext('2d');
 ink.fillStyle='#47474a';ink.fillRect(0,0,2048,416);
 ink.font='192px STXingkai, "华文行楷", KaiTi, STKaiti, FangSong, serif';ink.textAlign='center';ink.textBaseline='middle';
 for(const [i,pair] of ['超越','不断','人先','勇为'].entries()){
   for(let j=0;j<2;j++){
     ink.save();ink.translate(487+i*358+random()*16,107+192*j+random()*8);
     ink.rotate((random()-.5)*.11);
     ink.fillStyle='#e2d9c0';ink.fillText(pair[j],1,2);
     ink.fillStyle='#211f20';ink.fillText(pair[j],-3,-4);
     ink.fillStyle='#aaa69c';ink.fillText(pair[j],0,0);ink.restore()
   }
 }
 for(let i=0;i<340;i++){
   ink.fillStyle=i%3?'#221f1b0e':'#bfa6930a';
   ink.fillRect(random()*2048,0,random()*7,random()**3*330)
 }
 const glyphs=weather(ink,2048,416);
 const inscription=new T.Mesh(new T.PlaneGeometry(8.04,1.62),new T.MeshStandardMaterial({map:glyphs,roughness:.7,bumpMap:glyphs,bumpScale:-.005}));
 inscription.position.set(16,1.39,37.196);inscription.rotation.y=Math.PI;
 inscription.receiveShadow=true;district.add(inscription);

 // Mip-filter the wire coverage instead of using many thousands of thin
 // line segments. This keeps the fence stable in distant first-person views.
 const canvas=document.createElement('canvas');canvas.width=canvas.height=512;
 const c=canvas.getContext('2d');c.scale(2,2);c.strokeStyle='#0f372f';c.lineWidth=1.44;
 c.beginPath();
 for(let i=-256;i<=256;i+=16){
   c.moveTo(i,0);c.lineTo(i+256,256);
   c.moveTo(i,256);c.lineTo(i+256,0)
 }
 c.stroke();
 c.translate(-.25,-.25);c.strokeStyle='#52816f';c.lineWidth=.43;c.stroke();
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
 map.wrapS=map.wrapT=T.RepeatWrapping;
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 g.setIndex(indices);g.computeVertexNormals();
 const m=new T.MeshLambertMaterial({map,side:T.DoubleSide,transparent:true,depthWrite:false,forceSinglePass:true});
 const fence=new T.Mesh(g,m);fence.name='场边 / 菱形铁丝网';fence.receiveShadow=true;district.add(fence);

 // Alternating crowns over woody stems. Keep the bed's original clearances.
 hedges.forEach(([x,y,z],i)=>{
   const top=.14+.061*Math.sin(i*.72)+.046*Math.sin(i*7.31);
   const hex=[0x849e67,0x7d995a,0x90a66c,0x739369,0x8ca676][i%5];
   for(let j=0;j<4;j++){
     const a=i*1.61+j*2.39,b=y+top*.72+.057*Math.cos(a);
     const u=x+.217*Math.cos(a),v=z+.216*Math.sin(a);
     rail.beam(x,.144,z,u,b,v,.032,0x4d402b,'bark');
     for(let k=0;k<3;k++){
       leaves.spray(u,b,v,.668+.12*Math.sin(a+k),.45+top,a+k*1.04,.47*k-.38,.48*Math.sin(a),3,hex,.51+.233*Math.sin(a+k))
     }
   }
 });
 leaves.finish();

 // The slim rectangular pole beside the west gate is visible in K25A1242229.
 // Its purpose and any lettering are unclear, so keep the panel unlit.
 rail.cyl(-57.4,1.95,-3.3,.063,3.98,0xb1b5b2,'metal');
 rail.box(-57.37,3.46,-3.3,.13,1.13,.37,0xebe8dd,'metal');
 rail.box(-57.37,.19,-3.3,.28,.41,.28,0x99978c,'stone');
 // Two small dark fixtures visible above the classroom wings in IMG_20240516.
 for(const s of [-1,1]){
   const z=2+s*16.1;
   rail.box(-73.34,20.18,z,.09,.38,.09,0x454947,'metal');
   rail.box(-73.25,20.42,z,.28,.34,.52,0x303433,'metal',0,0,-.35);
   rail.box(-73.108,20.37,z,.03,.24,.41,0xa6aeae,'glass',0,0,-.35)
 }
 // AV4I5120, along one side of the central passage. Leave the court clear.
 for(const z of [-43.36,4,34.8]){
   const x=-.94;
   rail.cyl(x,.43,z,.267,.82,0x1467ab,'metal');
   rail.cyl(x,.08,z,.286,.11,0x124873,'metal');
   rail.cyl(x,.848,z,.294,.07,0x278cca,'metal');
   rail.cyl(x,.887,z,.202,.015,0x1d3035,'dark');
   for(const s of [-1,1])rail.box(x+.26*s,.59,z,.064,.12,.17,0x278bcb,'metal')
 }

 // Tapered, radiused wheelie-bin shells. Keep the two original footprints.
 const shell=new T.RoundedBoxGeometry(.763,.852,.706,3,.043);
 const shellPos=shell.getAttribute('position');
 for(let i=0;i<shellPos.count;i++){
   const k=.903+.192*shellPos.getY(i);
   shellPos.setX(i,shellPos.getX(i)*k);shellPos.setZ(i,shellPos.getZ(i)*k)
 }
 shell.computeVertexNormals();
 const shells=new T.InstancedMesh(shell,new T.MeshStandardMaterial({roughness:.71}),2);
 shells.name='场边 / 翻盖桶身';shells.castShadow=shells.receiveShadow=true;district.add(shells);
 // Two flip-top bins inside the east fence. Front faces the court (-X).
 for(const z of [31,32.15]){
   const x=64.45,body=z===31?0x138057:0x107751,lip=0x189462,deep=0x0b583f;
   const box=(u,y,v,w,h,d,c,rx=0,rz=0)=>rail.box(x+u,y,z+v,w,h,d,c,'metal',rx,0,rz);
   const axle=(u,y,v,r,len,c)=>rail.cyl(x+u,y,z+v,r,len,c,'metal',Math.PI/2);
   shells.setMatrixAt(z===31?0:1,new T.Matrix4().makeTranslation(x,.54,z));
   shells.setColorAt(z===31?0:1,new T.Color(body));
   box(0,.911,0,.779,.022,.718,deep);
   for(const s of [-1,1]){
     box(-.349,.57,.254*s,.017,.716,.03,body,0,.073);
     box(.02,.57,.323*s,.055,.73,.023,body,s*.068);
     box(-.369,.861,.228*s,.037,.14,.037,lip,0,.073);
     box(-.23,.094,.21*s,.126,.184,.073,deep);
     axle(.257,.131,.32*s,.13,.076,0x202c2b);
     axle(.257,.131,.36*s,.066,.016,0x667474);
     axle(.257,.131,.37*s,.027,.014,0x313e3d);
     box(.394,1.003,.282*s,.156,.064,.068,deep);
     axle(.443,1.049,.276*s,.046,.09,lip);
   }
   axle(.257,.131,0,.022,.63,0x515f5b);
   axle(.443,1.049,0,.026,.55,deep);
   box(0,.96,0,.796,.072,.737,deep);
   box(0,1.013,0,.824,.043,.762,lip);
   box(.021,1.054,0,.735,.058,.694,body);
   for(const v of [-.235,0,.235])box(.04,1.09,v,.59,.022,.047,lip);
   box(-.418,1.01,0,.107,.041,.262,deep);
   box(-.455,1.032,0,.055,.034,.274,lip)
 }
};
