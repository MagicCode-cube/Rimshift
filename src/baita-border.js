// The school film at 02:26 and 02:28 shows the open entrances, short
// hedges and dark green mesh. Positions along each run are photo estimates.
window.buildBaitaBorder=function(T,district,B){
 const rail=B.batch('家炳楼、鹤鸣楼前 / 绿网与树池');
 const green=0x145344,shade=0x184232;
 const pos=[],uv=[],indices=[],hedges=[];
 function section(west,start,end){
   const span=end-start,n=Math.ceil(span/3.65),height=2.2;
   const point=(u,y,v=0)=>west?[-56.75-v,y,u]:[u,y,36.15+v];
   const box=(u,y,v,w,h,d,c,m='metal')=>rail.box(...point(u,y,v),west?d:w,h,west?w:d,c,m);
   const mid=(start+end)/2;
   for(let i=0;i<=n;i++){
     const u=start+span*i/n;
     box(u,1.1,0,.104,2.24,.104,green);
     box(u,.046,0,.19,.15,.19,shade);
     box(u,height+.039,0,.121,.049,.12,0x236553)
   }
   box(mid,height,0,span,.097,.083,green);
   box(mid,.16,0,span,.062,.064,green);
   // Horizontal bars belong to the two panels flanking each opening.
   for(const u of [start+span/(2*n),end-span/(2*n)])
     box(u,1.06,0,span/n,.064,.06,green);
   const k=pos.length/3;
   pos.push(...point(start,.16),...point(end,.16),...point(end,height),...point(start,height));
   uv.push(0,0,span,0,span,height-.16,0,height-.16);
   indices.push(k,k+1,k+2,k,k+2,k+3);
   // A narrow band of planted soil with a painted concrete edging.
   box(mid,.062,1.21,span, .155,1.7,0x52483a,'stone');
   for(const v of [.35,2.08])box(mid,.096,v,span,.24,.135,0xe9e5d7,'stone');
   for(const u of [start,end])box(u,.096,1.21,.14,.24,1.83,0xddd8cb,'stone');
   for(let u=start+.42;u<end-.3;u+=.68)hedges.push(point(u,.37,.79));
 }
 for(const pair of [[-44,-28.3],[-25.4,-1.3],[5.3,25.9]])section(true,...pair);
 for(const pair of [[-50,-4.5],[.6,23.1],[31.2,65]])section(false,...pair);

 // Mip-filter the wire coverage instead of using many thousands of thin
 // line segments. This keeps the fence stable in distant first-person views.
 const canvas=document.createElement('canvas');canvas.width=canvas.height=256;
 const c=canvas.getContext('2d');c.strokeStyle='#16523f';c.lineWidth=1.35;
 c.beginPath();
 for(let i=-256;i<=256;i+=16){
   c.moveTo(i,0);c.lineTo(i+256,256);
   c.moveTo(i,256);c.lineTo(i+256,0)
 }
 c.stroke();
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
 map.wrapS=map.wrapT=T.RepeatWrapping;
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
 g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 g.setIndex(indices);g.computeVertexNormals();
 const m=new T.MeshLambertMaterial({map,side:T.DoubleSide,transparent:true,depthWrite:false,forceSinglePass:true});
 const fence=new T.Mesh(g,m);fence.name='场边 / 菱形铁丝网';fence.receiveShadow=true;district.add(fence);

 const shrubs=new T.InstancedMesh(new T.IcosahedronGeometry(1,1),new T.MeshLambertMaterial(),hedges.length);
 const p=new T.Object3D(),color=new T.Color();
 hedges.forEach(([x,y,z],i)=>{
   p.position.set(x,y+.04*Math.sin(i),z);
   p.rotation.set(0,i*1.35,.17*Math.cos(i));
   p.scale.set(.49,.29+.065*Math.sin(i*17),.47);
   p.updateMatrix();shrubs.setMatrixAt(i,p.matrix);
   shrubs.setColorAt(i,color.setHex([0x3f652f,0x4c7036,0x42612a,0x355f2b,0x467030][i%5]))
 });
 shrubs.name='场边 / 绿篱';shrubs.receiveShadow=shrubs.castShadow=true;district.add(shrubs);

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
};
