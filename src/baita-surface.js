// 北侧高位照片 AV4I5120 shows the cross aisles, six badminton courts,
// and transverse volleyball courts. All paint is flush with the game plane.
window.buildBaitaSurface=function(T,district,probe){
 const {PI:pi,sin,cos}=Math;
 let seed=762913;
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const canvas=document.createElement('canvas');
 canvas.width=canvas.height=3072;
 const c=canvas.getContext('2d'),size=34;
 c.scale(canvas.width/size,canvas.height/size);
 const red='#b76150',white='#eeeada';
 const fill=(x,z,w,d,color)=>{c.fillStyle=color;c.fillRect(x,z,w,d)};
 const line=(x,z,u,v)=>{c.beginPath();c.moveTo(x,z);c.lineTo(u,v);c.stroke()};
 const arc=(x,z,r,a,b)=>{c.beginPath();c.arc(x,z,r,a,b);c.stroke()};
 function panel(x,z,w,d,color,width){
   c.save();c.translate(x,z);
   fill(-w/2,-d/2,w,d,color);
   c.strokeStyle=white;c.lineWidth=width;c.strokeRect(-w/2,-d/2,w,d);
 }
 fill(0,0,size,size,red);
 panel(8,15,15,28,'#618e77',.055);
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
   // A narrow weathered paint edge, interrupted at the two pivot zones.
   c.save();
   c.strokeStyle='#59423630';c.lineWidth=.012;
   for(const side of [-1,1]){
     for(let j=0;j<93;j++){
       const z=random()*5.72-1.57,x=side*(2.45+(random()-.5)*.068);
       line(x,z,x+.006*side,z+.013+random()*.071)
     }
   }
   for(let j=0;j<155;j++){
     const a=theta+random()*(pi-2*theta);
     arc(0,0,6.75+(random()-.5)*.069,a,a+.002+random()*.014)
   }
   c.restore();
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
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=12;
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
 texture.generateMipmaps=true;texture.anisotropy=4;texture.needsUpdate=true;
 // Tile the physical wear field separately from the painted markings.
 // One full period spans several baskets, avoiding mirrored shoe marks.
 const damage=document.createElement('canvas');
 damage.width=damage.height=2048;
 const pen=damage.getContext('2d',{alpha:false});
 pen.fillStyle='#808080';pen.fillRect(0,0,2048,2048);
 pen.scale(80,80);pen.lineCap='round';
 for(let i=0;i<580;i++){
   const x=random()*25.6,z=random()*25.6,a=random()*2*pi;
   pen.save();pen.translate(x,z);pen.rotate(a);
   pen.strokeStyle=i%4?'#27231e4d':'#fff4d541';
   pen.lineWidth=random()*.015+.006;
   const r=.052+random()*.21;
   for(let j=0;j<3;j++){
     pen.beginPath();pen.arc(0,0,r+j*.018,0,.24+random()*.75);pen.stroke()
   }
   pen.restore()
 }
 for(let i=0;i<17;i++){
   let x=1+random()*23,z=1+random()*23,a=random()*2*pi;
   for(let j=0;j<29;j++){
     const u=x+.061*cos(a),v=z+.061*sin(a);
     pen.strokeStyle=j%4?'#201d1b75':'#39363137';
     pen.lineWidth=.004+.012*random();
     pen.beginPath();pen.moveTo(x,z);pen.lineTo(u,v);pen.stroke();
     if(j%8===1){pen.beginPath();pen.moveTo(x,z);pen.lineTo(x+.1*cos(a+.8),z+.1*sin(a+.8));pen.stroke()}
     a+=(random()-.5)*1.58;x=u;z=v
   }
 }
 const wearMap=new T.CanvasTexture(damage);
 wearMap.wrapS=wearMap.wrapT=T.RepeatWrapping;wearMap.anisotropy=6;
 const material=new T.MeshStandardMaterial({map,roughness:.796});
 material.onBeforeCompile=shader=>{
   Object.assign(shader.uniforms,probe);
   shader.uniforms.aggregate={value:texture};shader.uniforms.wearMap={value:wearMap};
   const vars='varying vec2 site;varying vec3 courtAxis;varying vec4 sunScale;\n';
   shader.vertexShader=vars+'uniform float probeReady;\n'+shader.vertexShader.replace('#include <begin_vertex>',
     '#include <begin_vertex>\n site=position.xz;courtAxis=modelViewMatrix[0].xyz;')
     .replace('#include <shadowmap_vertex>',`
       #include <shadowmap_vertex>
       #if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
         // For the sole horizon-aligned directional shadow, rows of its
         // orthographic transform give UV per metre, metres per depth
         // unit, and the change in depth along the level receiver.
         mat4 lamp=directionalShadowMatrix[0];
         mat3 rows=transpose(mat3(lamp));
         float incline=-normalize(rows[1]).y/normalize(rows[2]).y;
         sunScale=vec4(length(rows[0]),length(rows[1]),1./length(rows[2]),incline);
         if(probeReady>.5)vDirectionalShadowCoord[0]=lamp*worldPosition;
       #endif
     `);
   shader.fragmentShader=vars+'uniform samplerCube campusMap;uniform float captureSign,probeReady;uniform sampler2D aggregate,wearMap;\n'+shader.fragmentShader
     .replace('#include <shadowmap_pars_fragment>',`
       #include <shadowmap_pars_fragment>
       #if defined(USE_SHADOWMAP) && NUM_DIR_LIGHT_SHADOWS > 0
         // Signed distance to the blocker in metres. Correct to each
         // texel centre before comparing, especially for the low sun.
         float gapAt(sampler2D depths,vec3 p,vec2 cell,float slope){
           float z=unpackRGBAToDepth(texelFetch(depths,ivec2(cell),0));
           return (p.z-z)*sunScale.z+(cell.y-p.y)*slope;
         }
         vec4 fourGaps(sampler2D depths,vec3 p,vec2 cell,float slope){
           return vec4(gapAt(depths,p,cell,slope),gapAt(depths,p,cell+vec2(1.,0.),slope),
             gapAt(depths,p,cell+vec2(0.,1.),slope),gapAt(depths,p,cell+1.,slope));
         }
         float coverage(vec4 gaps,vec2 t){
           vec4 occlusion=step(.006,gaps);
           return mix(mix(occlusion.x,occlusion.y,t.x),mix(occlusion.z,occlusion.w,t.x),t.y);
         }
         float courtShadow(sampler2D depths,vec2 size,float strength,float bias,float radius,vec4 q){
           vec3 p=vec3(q.xy*size-.5,q.z);
           if(probeReady<.5||any(lessThan(min(p.xy,size-p.xy),vec2(13.))))
             return getShadow(depths,size,strength,bias,radius,q);
           float slope=sunScale.w/(sunScale.y*size.y);
           vec4 gaps=fourGaps(depths,p,floor(p.xy),slope);
           vec2 span=sunScale.xy*size;
           // Search the outer edge too, so penumbrae extend into the lit
           // side of tall walls. Reject uniform regions in eight reads.
           vec2 dx=vec2(.192*span.x,0.),dy=vec2(0.,.192*span.y);
           vec4 outer=vec4(gapAt(depths,p,round(p.xy+dx),slope),gapAt(depths,p,round(p.xy-dx),slope),
             gapAt(depths,p,round(p.xy+dy),slope),gapAt(depths,p,round(p.xy-dy),slope));
           if(all(lessThan(max(gaps,outer),vec4(.006))))return 1.;
           if(all(greaterThanEqual(min(gaps,outer),vec4(.006))))return 1.-strength;
           // A fixed disk in lamp space stays coherent during camera turns.
           // Its radius grows with separation, with a small antialias floor.
           vec4 weight=step(.006,gaps)+step(.006,outer);
           float separation=dot(max(gaps,0.)+max(outer,0.),vec4(1.))/dot(weight,vec4(1.));
           vec2 extent=span*min(.176,length(vec2(.027,.0056*separation)));
           float shade=coverage(gaps,fract(p.xy));
           vec2 dir=vec2(.91,.4146);
           for(int i=0;i<12;i++){
             vec2 tap=p.xy+extent*dir*sqrt((float(i)+1.)/12.5);
             shade+=coverage(fourGaps(depths,p,floor(tap),slope),fract(tap));
             dir=mat2(-.73737,.67549,-.67549,-.73737)*dir;
           }
           return 1.-strength*shade/13.;
         }
       #endif
     `).replace('#include <lights_fragment_begin>',T.ShaderChunk.lights_fragment_begin
       .replace('getShadow( directionalShadowMap','courtShadow( directionalShadowMap'))
     .replace('#include <map_fragment>',`
       #include <map_fragment>
       vec3 coarse=texture2D(aggregate,site*.037).rgb-.5;
       vec4 fleck=texture2D(aggregate,site*.152).rgba-.5;
       vec4 detail=texture2D(aggregate,site*.389).rgba-.5;
       vec4 bead=texture2D(aggregate,site*.813).rgba-.5;
       float cuts=texture2D(wearMap,site/25.6).r-.502;
       vec2 edge=min(site-vec2(-56.5,-44.),vec2(65.5,36.)-site);
       // Diffuse sky blocked by the four facades, evaluated in site metres.
       // The shorter wings taper out at their ends instead of casting an
       // infinite band into the adjacent courts.
       float walls=exp(-(site.x+73.)*.065)+exp(-(site.y+52.)*.084)
         +exp(-(45.-site.y)*.081)*(1.-smoothstep(31.,46.,abs(site.x-27.)))
         +.66*exp(-(75.-site.x)*.11);
       float apron=1.-smoothstep(.0,.79,min(edge.x,edge.y)+.3*fleck.g);
       // Individual rolled strips and shallow joints on the walkway only.
       float splice=abs(fract(site.x*.25+.1)-.5)*4.;
       float walkway=smoothstep(.10,.24,diffuseColor.r-diffuseColor.g);
       float joint=walkway*(1.-smoothstep(.0,.018+fwidth(site.x),splice))*(1.-smoothstep(.015,.083,fwidth(site.x)));
       float wear=coarse.g+.52*coarse.b+.24*fleck.g+.21*detail.g+.14*detail.b;
       float patches=smoothstep(.31,.67,wear);
       float paint=smoothstep(.40,.74,min(diffuseColor.r,diffuseColor.g));
       float scuff=smoothstep(.33,.51,detail.g*.6+fleck.a*.48+fleck.b*.32);
       float attrition=smoothstep(.15,.55,wear+fleck.b*.25);
       float chip=smoothstep(.19,.42,detail.g*.6+detail.a*.53+fleck.b*.5);
       diffuseColor.rgb*=1.+wear*.21+detail.r*.49+fleck.r*.25+coarse.r*.08+detail.b*.1+bead.r*.53;
       float polish=smoothstep(.05,.46,wear+fleck.g*.27+fleck.a*.14);
       float chalk=smoothstep(.26,.64,coarse.b*.51+fleck.b*.62+detail.b*.42+detail.a*.39);
       diffuseColor.rgb*=1.+cuts*1.81-.17*joint-.29*apron;
       diffuseColor.rgb+=vec3(.076,.062,.047)*chalk;
       diffuseColor.rgb*=vec3(1.-.058*polish,1.-.067*polish,1.-.078*polish);
       diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.22,.19,.156),chip*(paint*.54+attrition*.41+apron*.33));
       diffuseColor.rgb+=vec3(.032,.025,.02)*attrition;
       diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.113,.106,.099),patches*.39+paint*scuff*.34);
       diffuseColor.rgb+=vec3(.019,.018,.016)*smoothstep(.27,.47,detail.a);
     `).replace('#include <roughnessmap_fragment>',`
       #include <roughnessmap_fragment>
       roughnessFactor=clamp(roughnessFactor+.122*detail.r-.069*polish-.042*paint+.076*chip+.12*apron-.065*cuts+.072*chalk,.64,.97);
     `).replace('#include <normal_fragment_maps>',`
       #include <normal_fragment_maps>
       // Fine grit softens to an even rough surface at distance. Both
       // axes are tied to the court so fast dribbles never drag the glint.
       vec2 slope=(detail.ra*.32+fleck.ra*.115+bead.ra*.31+detail.gb*.047)*(1.-smoothstep(4.,15.,length(vViewPosition)));
       normal=normalize(normal+slope.x*courtAxis+slope.y*cross(courtAxis,normal));
     `).replace('#include <aomap_fragment>',`
       reflectedLight.indirectDiffuse*=1.-.52*clamp(walls,0.,1.);
       // Pores and ridges mask grazing reflections on dry acrylic.
       reflectedLight.directSpecular*=.44+.145*paint+.14*polish;
     `).replace('#include <opaque_fragment>',`
       // Diffuse sky return on sealed rubber, strongest at grazing angles.
       float edgeLight=pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),4.);
       vec3 sky=vec3(.42,.55,.72);
       if(probeReady>.5){
         vec3 ray=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
         ray.xz*=captureSign;
         sky=textureLod(campusMap,ray,5.25).rgb;
       }
       outgoingLight+=edgeLight*(.073-.064*roughnessFactor)*sky;
       outgoingLight*=.92+.08*smoothstep(.0,1.8,min(edge.x,edge.y));
       #include <opaque_fragment>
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
