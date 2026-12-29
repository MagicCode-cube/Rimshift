// Both texture atlases use local WebP data, so offline file launches and
// LAN matches have identical assets. Reuse them across all field meshes.
window.valeMaterials=function(T,mesh,clock,foliageOnly=false){
 const decoded=[];
 function image(url){
   const img=new Image(),map=new T.Texture();
   img.src=url;map.anisotropy=4;
   decoded.push(img.decode().then(()=>{map.image=img;map.needsUpdate=true}));
   return map
 }
 const atlas=foliageOnly?null:image(valeAtlas.surface),leaves=foliageOnly?baitaBoughs(T):image(valeAtlas.leaves);
 leaves.colorSpace=T.SRGBColorSpace;
 const occlusion=document.createElement('canvas');
 occlusion.width=occlusion.height=foliageOnly?1:1536;
 const ctx=occlusion.getContext('2d'),shadeMap=new T.CanvasTexture(occlusion);
 ctx.fillStyle='white';ctx.fillRect(0,0,1536,1536);ctx.setTransform(16,0,0,16,768,768);
 function shade(x,z,w,d){
   if(Math.abs(x)>46||Math.abs(z)>46)return;
   ctx.save();ctx.translate(x,z);ctx.scale(w,d);
   const g=ctx.createRadialGradient(0,0,0,0,0,1.3);
   g.addColorStop(0,'#182940ea');g.addColorStop(.6,'#1d334c9a');g.addColorStop(1,'#29365700');
   ctx.fillStyle=g;ctx.fillRect(-1.3,-1.3,2.6,2.6);ctx.restore()
 }
 const types=new Map();
 function type(i,scale,colors){for(const c of colors)types.set(c,[i,scale])}
 type(0,1.58,[0x875035,0x562e23,0xb77843,0xc38b51,0x9b5b32,0x8e552f,0x75442b,0x64452e,0x63432e,0x76513a,0x684937,0x196050]);
 type(1,2.1,[0xffefce,0xffdda0]);
 type(2,2.36,[0xc84526,0xc84828,0xb94126,0xd8562b,0xe46c37,0x2d4550]);
 type(3,2.32,[0x998474,0x99836c,0x96897d,0xaca18c]);
 type(4,6.43,[0x647584,0x72838a,0x797e81,0x677988,0x6d8190,0x5886b3,0x648ec1,0x558ac1]);
 type(5,2.2,[0x619c36,0x91bb40,0x83a949,0xe9b945,0x95bd48,0x66923c,0xffefbf,0xffe6af,0xe7a533,0xf2bb43]);
 const surface=new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true});
 surface.onBeforeCompile=s=>{
   s.uniforms.surfaces={value:atlas};
   s.uniforms.shadeMap={value:shadeMap};
   s.vertexShader='attribute vec3 tile;varying vec3 st;varying vec3 pos;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n st=tile;pos=position;');
   s.fragmentShader='uniform sampler2D surfaces,shadeMap;varying vec3 st;varying vec3 pos;\n'+s.fragmentShader.replace('#include <color_fragment>',`
     #include <color_fragment>
     if(st.z>=0.){
       vec2 slot=vec2(mod(st.z,3.),2.-floor(st.z/3.));
       vec2 uv=(slot+fract(st.xy)*.97+.015)/3.;
       vec3 g=textureGrad(surfaces,uv,dFdx(st.xy)*.323,dFdy(st.xy)*.323).rgb;
       diffuseColor.rgb*=max(vec3(.23),vec3(1.)+(g-.793)*1.62);
       if(st.z>4.5){
         vec3 ao=texture2D(shadeMap,.5+pos.xz*vec2(1.,-1.)/96.).rgb;
         diffuseColor.rgb*=mix(vec3(1.),ao,1.-smoothstep(41.,48.,max(abs(pos.x),abs(pos.z))));
       }
     }`)
 };
 // Project long-grain wood along the longest edge, tile roofs along eaves.
 function project(data,points,hex){
   const type=types.get(hex);
   if(!type){for(let i=0;i<points.length;i++)data.push(0,0,-1);return}
   const [id,size]=type,a=points[0],b=points[1],c=points[points.length-1];
   const edge=p=>[p[0]-a[0],p[1]-a[1],p[2]-a[2]];
   let u=edge(b),v=edge(c),w=Math.hypot(...u),h=Math.hypot(...v);
   if(id===0&&w<h||id===2&&Math.abs(u[1])>Math.abs(v[1])){[u,v]=[v,u];[w,h]=[h,w]}
   const dot=(p,q)=>(p[0]*q[0]+p[1]*q[1]+p[2]*q[2])/size;
   for(const p of points){
     if(id===5||id===4||id===1||id===3){
       const vertical=id!==5;
       data.push((p[0]+p[2]*.74)/size,(vertical?p[1]:p[2]+p[1])/size,id);
     }else data.push(dot(p,u)/Math.max(.001,w),dot(p,v)/Math.max(.001,h),id)
   }
 }

 // Multiple intersecting, tilted sprays per branch preserve silhouettes
 // from the sideline and from above. Wind acts on tips, never on trunks.
 const pos=[],uv=[],col=[],idx=[],motion=[],color=new T.Color();
 // Only the school passes foliageOnly. Three crossing sprays at a branch
 // tip share a facing so their different card normals never show through.
 const exposure=[],evening={value:0};
 let lastX,lastY,lastZ,sun;
 function spray(x,y,z,w,h,angle,lean,roll,slot,hex,shade){
   const n=pos.length/3,cos=Math.cos,sin=Math.sin;
   const C=cos(angle),S=sin(angle),u=cos(roll),v=sin(roll);
   color.setHex(hex);
   if(foliageOnly&&(x!==lastX||y!==lastY||z!==lastZ)){
     sun=slot===2?.35:Math.min(1,Math.max(0,.41-.4*C+.2*S+.11*sin(x*2.7+z)));
     lastX=x;lastY=y;lastZ=z
   }
   for(const [a,b] of [[0,0],[1,0],[1,1],[0,1]]){
     const i=(a-.5)*w,j=(b-.5)*h,A=i*u-j*v,B=j*u+i*v;
     pos.push(x+C*A+S*B*sin(lean),y+B*cos(lean),z-S*A+C*B*sin(lean));
     uv.push((slot%2+.01+.98*a)/2,(1-Math.floor(slot/2)+.01+.98*b)/2);
     const k=shade*(foliageOnly?.44+b*.98:slot<2?.53+b*.78:.77+b*.42);
     col.push(color.r*k,color.g*k,color.b*k);
     if(foliageOnly)exposure.push(sun+.28*(B/h));
     motion.push(b*(slot===2?.042:slot===3?.036:foliageOnly?Math.min(.046,w*.024):.077))
   }
   idx.push(n,n+1,n+2,n,n+2,n+3)
 }
 function finish(){
   const geo=new T.BufferGeometry();
   geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
   geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
   geo.setAttribute('color',new T.Float32BufferAttribute(col,3));
   geo.setAttribute('wind',new T.Float32BufferAttribute(motion,1));
   if(foliageOnly)geo.setAttribute('exposure',new T.Float32BufferAttribute(exposure,1));
   geo.setIndex(idx);
   const Leaf=foliageOnly?T.MeshLambertMaterial:T.MeshBasicMaterial;
   const m=new Leaf({vertexColors:true,side:T.DoubleSide,map:leaves,alphaTest:foliageOnly?.29:.39,alphaToCoverage:true});
   m.customProgramCacheKey=()=>foliageOnly?'baita-canopy':'vale-canopy';
   m.onBeforeCompile=s=>{
     s.uniforms.clock=clock;
     s.vertexShader='attribute float wind; uniform float clock;\n'+s.vertexShader.replace('#include <begin_vertex>',`
       #include <begin_vertex>
       float breeze=clock*1.73+position.x*.71+position.z*.91;
       transformed.x+=wind*(sin(breeze)+.32*sin(2.1*breeze));
       transformed.z+=wind*.48*cos(breeze*.61);
     `)
     if(foliageOnly){
       s.uniforms.evening=evening;
       s.vertexShader=s.vertexShader.replace('#include <beginnormal_vertex>','vec3 objectNormal=vec3(0.,1.,0.);');
       // The three cards at a tip represent a volume. Use their shared
       // exposure and the sun's actual occlusion, never a flat card normal.
       s.fragmentShader=s.fragmentShader.replace('#include <shadowmap_pars_fragment>',
         '#include <shadowmap_pars_fragment>\n#include <shadowmask_pars_fragment>')
         .replace('#include <opaque_fragment>',`
           float access=getShadowMask();
           outgoingLight=diffuseColor.rgb*mix(vec3(.37,.48,.66),vec3(1.19,1.17,1.05),access);
           #include <opaque_fragment>
         `);
       s.vertexShader='attribute float exposure; uniform float evening;\n'+s.vertexShader.replace('#include <color_vertex>',`
         #include <color_vertex>
         vec3 ray=normalize(vec3(-1.,mix(.82,.36,evening),mix(.44,.54,evening)));
         vec3 sight=normalize(mat3(modelMatrix)*ray);
         float through=max(dot(sight,normalize((modelMatrix*vec4(position,1.)).xyz-cameraPosition)),0.);
         through=through*through*through;
         float direct=smoothstep(.03,1.,exposure);
         vec3 shade=mix(vec3(.53,.67,.95),vec3(.39,.39,.70),evening);
         vec3 lit=mix(vec3(1.35,1.08,.81),vec3(1.47,.74,.45),evening);
         vColor.rgb*=mix(shade,lit,direct)+through*vec3(.69,.43,.115)*(.38+.84*direct);
       `);
       s.fragmentShader=s.fragmentShader.replace('#include <color_fragment>',`
         #include <color_fragment>
         float green=dot(diffuseColor.rgb,vec3(.22,.68,.10));
         diffuseColor.rgb=mix(diffuseColor.rgb,vec3(green),.16);
         diffuseColor.rgb+=vec3(.004,.006,.008);
       `)
     }
   };
   mesh(geo,m,'leaf sprays and spruce boughs');
   pos.length=uv.length=idx.length=col.length=motion.length=exposure.length=0
 }
 return {surface,project,spray,finish,shade,ready:Promise.all(decoded),setDusk(value){evening.value=value?1:0}}
};
