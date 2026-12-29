// 北侧高位照片 AV4I5120 shows the cross aisles, six badminton courts,
// and transverse volleyball courts. All paint is flush with the game plane.
window.buildBaitaSurface=function(T,district){
 const {PI:pi,sin,cos}=Math;
 let seed=762913;
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const canvas=document.createElement('canvas');
 canvas.width=canvas.height=2048;
 const c=canvas.getContext('2d'),size=34;
 c.scale(canvas.width/size,canvas.height/size);
 const red='#b65d50',white='#f1eddb';
 const fill=(x,z,w,d,color)=>{c.fillStyle=color;c.fillRect(x,z,w,d)};
 const line=(x,z,u,v)=>{c.beginPath();c.moveTo(x,z);c.lineTo(u,v);c.stroke()};
 const arc=(x,z,r,a,b)=>{c.beginPath();c.arc(x,z,r,a,b);c.stroke()};
 function panel(x,z,w,d,color,width){
   c.save();c.translate(x,z);
   fill(-w/2,-d/2,w,d,color);
   c.strokeStyle=white;c.lineWidth=width;c.strokeRect(-w/2,-d/2,w,d);
 }
 fill(0,0,size,size,red);
 panel(8,15,15,28,'#639177',.055);
 c.beginPath();c.arc(0,0,1.8,0,2*pi);c.fillStyle=red;c.fill();c.stroke();
 line(-7.5,0,7.5,0);
 const theta=Math.acos(6.6/6.75);
 for(let end=0;end<2;end++){
   c.save();c.rotate(end*pi);c.translate(0,-12.425);
   fill(-2.45,-1.575,4.9,5.8,red);
   c.strokeRect(-2.45,-1.575,4.9,5.8);
   arc(0,4.225,1.8,0,pi);
   arc(0,0,1.25,0,pi);
   arc(0,0,6.75,theta,pi-theta);
   for(const s of [-1,1]){
     line(6.6*s,-1.575,6.6*s,6.75*sin(theta));
     line(1.25*s,-.375,1.25*s,0);
     for(const z of [.175,1.025,1.875,2.725,3.575])line(2.45*s,z,2.58*s,z)
   }
   // Short translucent pivot scuffs around the block and the stripe.
   for(let i=0;i<420;i++){
     const a=random()*2*pi,r=random()**.6*2.35;
     const x=r*cos(a),z=r*sin(a)*.52+(i%3?.64:4.65);
     c.lineWidth=.004+.018*random();
     c.strokeStyle=i%4?'#281c192a':'#ffe6c830';
     arc(x,z,.11+random()*.2,a,a+.18+.9*random())
   }
   // Heel rubs concentrate at the free-throw stripe and both elbows.
   // Keep the grit itself in site space so neighbouring courts differ.
   for(let i=0;i<210;i++){
     const a=random()*2*pi,r=random()**.7,elbow=i%3===0;
     const x=r*cos(a)*(elbow?.83:1.55)+(elbow?(i%2?2.45:-2.45):0);
     const z=r*sin(a)*.74+(i%4?4.6:.74);
     c.save();c.translate(x,z);c.rotate(a+.24);
     const rub=c.createLinearGradient(-.14,0,.13,0);
     rub.addColorStop(0,'#1c130e00');rub.addColorStop(.76,i%5?'#2317121a':'#ffe6c82d');rub.addColorStop(1,'#2d161400');
     c.fillStyle=rub;
     for(let k=0;k<4;k++)c.fillRect(-.14,k*.019,.14+random()*.16,.008+random()*.012);
     c.restore()
   }
   c.restore()
 }
 c.restore();
 panel(21,10,9,18,'#639367',.052);
 for(const z of [-3,0,3])line(-4.5,z,4.5,z);
 c.restore();
 panel(30,8,6.1,13.4,'#59865f',.046);
 for(const s of [-1,1]){
   line(2.59*s,-6.7,2.59*s,6.7);
   for(const z of [1.98,5.94])line(-3.05,s*z,3.05,s*z);
   line(0,1.98*s,0,6.7*s)
 }
 c.restore();

 // Drain slots and the darker longitudinal passage in the same texture.
 fill(17,21,5,11,'#97493e');
 for(const x of [18.1,20.9]){
   fill(x,21,.035,11,'#d7a086');
   for(let z=21;z<32;z+=.4)fill(x-.018,z,.065,.09,'#573736')
 }
 fill(23.86,23.72,.28,.56,'#70423b');
 for(let i=0;i<9;i++)fill(23.88,23.75+i*.058,.24,.028,'#352f2d');
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8;
 // R and A encode two independent axes of aggregate. G and B are
 // periodic value noise sampled at different scales across the whole site.
 const n=512,bytes=new Uint8Array(n*n*4);
 for(let i=0;i<n*n;i++){
   bytes[i*4]=random()*256;bytes[i*4+3]=random()*256
 }
 for(const [ch,cells] of [[1,16],[2,64]]){
   const grid=Float32Array.from({length:cells*cells},()=>random()*255);
   const at=(x,y)=>grid[(x%cells)+(y%cells)*cells];
   for(let y=0;y<n;y++){
     const v=y*cells/n,b=v|0,t=v-b;
     for(let x=0;x<n;x++){
       const u=x*cells/n,a=u|0,s=u-a;
       bytes[4*(y*n+x)+ch]=((1-s)*at(a,b)+s*at(a+1,b))*(1-t)+((1-s)*at(a,b+1)+s*at(a+1,b+1))*t
     }
   }
 }
 const texture=new T.DataTexture(bytes,n,n);
 texture.wrapS=texture.wrapT=T.RepeatWrapping;
 texture.magFilter=T.LinearFilter;texture.minFilter=T.LinearMipmapLinearFilter;
 texture.generateMipmaps=true;texture.anisotropy=2;texture.needsUpdate=true;
 const material=new T.MeshStandardMaterial({map,roughness:.85});
 material.onBeforeCompile=shader=>{
   shader.uniforms.aggregate={value:texture};
   const vars='varying vec2 site;varying vec3 courtAxis;\n';
   shader.vertexShader=vars+shader.vertexShader.replace('#include <begin_vertex>',
     '#include <begin_vertex>\n site=position.xz;courtAxis=modelViewMatrix[0].xyz;');
   shader.fragmentShader=vars+'uniform sampler2D aggregate;\n'+shader.fragmentShader
     .replace('#include <map_fragment>',`
       #include <map_fragment>
       vec3 coarse=texture2D(aggregate,site*.037).rgb-.5;
       vec4 fleck=texture2D(aggregate,site*.152).rgba-.5;
       vec4 detail=texture2D(aggregate,site*.389).rgba-.5;
       float wear=coarse.g+.52*coarse.b+.24*fleck.g+.21*detail.g+.14*detail.b;
       float patches=smoothstep(.31,.67,wear);
       float paint=smoothstep(.40,.74,min(diffuseColor.r,diffuseColor.g));
       float scuff=smoothstep(.33,.51,detail.g*.6+fleck.a*.48+fleck.b*.32);
       diffuseColor.rgb*=1.+wear*.22+detail.r*.46+fleck.r*.21+coarse.r*.073+detail.b*.095;
       diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.113,.106,.099),patches*.39+paint*scuff*.34);
       diffuseColor.rgb+=vec3(.019,.018,.016)*smoothstep(.27,.47,detail.a);
     `).replace('#include <roughnessmap_fragment>',`
       #include <roughnessmap_fragment>
       roughnessFactor+=.12*detail.r-.13*patches-.054*paint;
     `).replace('#include <normal_fragment_maps>',`
       #include <normal_fragment_maps>
       // Fine grit softens to an even rough surface at distance. Both
       // axes are tied to the court so fast dribbles never drag the glint.
       vec2 slope=(detail.ra*.21+fleck.ra*.072)*(1.-smoothstep(3.,12.,length(vViewPosition)));
       normal=normalize(normal+slope.x*courtAxis+slope.y*cross(courtAxis,normal));
     `)
 };

 // Adjacent quads share exact X/Z edges. No stacked planes or z-fighting.
 const pos=[],uv=[],indices=[];
 function tile(x1,z1,x2,z2,u,v,w=0,h=0,turn=false){
   const k=pos.length/3;
   pos.push(x1,0,z1,x1,0,z2,x2,0,z2,x2,0,z1);
   for(const [a,b] of [[-.5,-.5],[-.5,.5],[.5,.5],[.5,-.5]])
     uv.push((u+w*(turn?b:a))/size,1-(v+h*(turn?-a:b))/size);
   indices.push(k,k+1,k+2,k,k+2,k+3)
 }
 function aisle(x1,z1,x2,z2){
   const strip=(a,b,u=29,v=25,w=0,h=0)=>{if(b>a)tile(a,z1,b,z2,u,v,w,h)};
   if(x1<=-3.7&&x2>=-.4){
     strip(x1,-3.7);strip(-3.7,-.4,19.5,26.5,3.3,10);strip(-.4,x2)
   }else if(z2-z1>=28&&x1>-56&&x2<65&&x2-x1>.39){
     const z=(z1+z2)*.5;
     tile(x1,z1,x2,z-9,29,25);
     tile(x1,z-9,x2,z-7,24,24,x2-x1,2);
     tile(x1,z-7,x2,z+7,29,25);
     tile(x1,z+7,x2,z+9,24,24,x2-x1,2);
     tile(x1,z+9,x2,z2,29,25)
   }else strip(x1,x2)
 }
 function band(z1,z2,z,panels){
   let last=-56.5;
   for(const [x,w,h,u,v,turn] of panels){
     const a=x-w/2,b=x+w/2;
     aisle(last,z1,a,z2);
     aisle(a,z1,b,z-h/2);aisle(a,z+h/2,b,z2);
     tile(a,z-h/2,b,z+h/2,u,v,turn?h:w,turn?w:h,turn);
     last=b
   }
   aisle(last,z1,65.5,z2)
 }
 const volleyball=x=>[x,18.6,9.6,21,10,true];
 band(-44,-29,-36.5,[volleyball(-43),volleyball(-16),
   ...Array.from({length:6},(_,i)=>[4.2+7.1*i,6.7,14,30,8]),volleyball(55)]);
 const courts=[-47,-29.8,-12.1,8,24,40,56].map(x=>[x,15.6,28.6,8,15]);
 band(-29,4,-12,courts);band(4,36,20,courts);
 const geometry=new T.BufferGeometry();
 geometry.setAttribute('position',new T.Float32BufferAttribute(pos,3));
 geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 geometry.setIndex(indices);geometry.computeVertexNormals();
 const surface=new T.Mesh(geometry,material);
 surface.name='白塔 / 篮球场群与北侧小球场';surface.receiveShadow=true;district.add(surface)
};

// Only some portable posts and nets are present in the reverse-angle photo.
window.buildBaitaNets=function(T,district,B){
 const bars=B.batch('北侧 / 移动网柱'),z=-36.5;
 const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=128;
 const c=canvas.getContext('2d');
 c.fillStyle='#25262bb0';
 for(let i=0;i<1024;i+=5)c.fillRect(i,0,1,128);
 for(let i=0;i<128;i+=5)c.fillRect(0,i,1024,1);
 c.fillStyle='#eee6cc';c.fillRect(0,0,1024,6);
 c.fillStyle='#393233';c.fillRect(0,125,1024,3);
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
 const vertices=[],uv=[],indices=[];
 for(const [x,slack] of [[4.2,.055],[39.7,.32]]){
   for(const s of [-1,1]){
     const px=x+s*3.1;
     bars.box(px+s*.15,.067,z,.4,.13,.33,0x195950,'metal');
     bars.cyl(px,.8,z,.024,1.6,0x244d46,'metal');
     bars.cyl(px,1.56,z,.037,.06,0xe6d7b4,'metal');
     bars.beam(px,.47,z,px+s*.27,.13,z,.022,0x256453,'metal')
   }
   for(let j=0;j<=16;j++){
     const t=j/16,px=x+6.2*(t-.5),h=1.55-slack*4*t*(1-t),k=vertices.length/3;
     vertices.push(px,h,z,px,h-.76,z+.05*Math.sin(6*Math.PI*t));
     uv.push(t,1,t,0);
     if(j)indices.push(k-2,k-1,k,k,k-1,k+1)
   }
 }
 const geometry=new T.BufferGeometry();
 geometry.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
 geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 geometry.setIndex(indices);geometry.computeVertexNormals();
 const material=new T.MeshLambertMaterial({map,side:T.DoubleSide,transparent:true,depthWrite:false});
 material.forceSinglePass=true;
 const net=new T.Mesh(geometry,material);net.name='北侧 / 羽毛球网';net.receiveShadow=true;district.add(net);
 for(const s of [-1,1]){
   const pz=z+5*s;
   bars.box(-43,.08,pz+.31*s,.49,.16,.78,0x256057,'metal');
   bars.cyl(-43,1.23,pz,.042,2.46,0x244d46,'metal');
   bars.beam(-43,.9,pz,-43,.14,pz+.57*s,.035,0x195950,'metal')
 }
};
