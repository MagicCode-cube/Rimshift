// Static campus meshes. Instance transforms are local to each facade. Surface type
// and colour vary per part so a whole elevation can share one draw per solid.
window.baitaBatches=function(T,root){
 const cube=new T.BoxGeometry(),round=new T.CylinderGeometry(1,1,1,16),up=new T.Vector3(0,1,0);
 const transforms=new T.Object3D(),dir=new T.Vector3(),color=new T.Color(),groups=[];
 // Tapered open sections overlap inside the trunk and under the leaves.
 const twig=new T.CylinderGeometry(.32,.61,1.055,7,1,true);
 const codes={wall:0,brick:1,glass:2,metal:3,stone:4,dark:5,tile:6,paving:7,bark:8};
 // Shared linear (non-colour) detail map. Pigment, mottling, grains and
 // runoff use different scales but share the same two filtered samples.
 function surfaceDetail(){
   const n=256,p=new Uint8Array(n*n*4);
   let seed=4531;
   const noise=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)>>>24);
   for(let i=2;i<p.length;i+=4)p[i]=noise();
   for(const [ch,w,h] of [[0,8,8],[1,32,32],[3,128,8]]){
     const src=Uint8Array.from({length:w*h},noise);
     for(let j=0;j<n;j++){
       const v=j*h/n,y=v|0,b=v-y,lo=y*w,hi=((y+1)%h)*w;
       for(let i=0;i<n;i++){
         const u=i*w/n,x=u|0,a=u-x,next=(x+1)%w;
         p[(j*n+i)*4+ch]=(1-b)*((1-a)*src[lo+x]+a*src[lo+next])+b*((1-a)*src[hi+x]+a*src[hi+next])
       }
     }
   }
   const map=new T.DataTexture(p,n,n);
   map.wrapS=map.wrapT=T.RepeatWrapping;
   map.generateMipmaps=true;map.minFilter=T.LinearMipmapLinearFilter;map.magFilter=T.LinearFilter;
   map.needsUpdate=true;
   return map
 }
 const mat=new T.MeshLambertMaterial(),detail=surfaceDetail(),evening={value:0};
 mat.onBeforeCompile=s=>{
   s.uniforms.detailMap={value:detail};s.uniforms.evening=evening;
   const vars='varying vec3 worldP,sideN;varying vec2 planeUV,panelUV,panelSize;varying float kind;\n';
   s.vertexShader=vars+'attribute float finishType;\n'+s.vertexShader.replace('#include <begin_vertex>',`
     #include <begin_vertex>
     kind=finishType;
     // Work in facade space so paint and joints stay put on every court.
     vec4 part=instanceMatrix*vec4(position,1.);
     worldP=(modelMatrix*part).xyz;
     sideN=normalize(mat3(modelMatrix)*mat3(instanceMatrix)*normal);`);
   s.vertexShader=s.vertexShader.replace('#include <project_vertex>',`
     vec3 axis=abs(normalize(mat3(instanceMatrix)*normal));
     planeUV=axis.y>.72?part.xz:vec2(axis.z>axis.x?part.x:part.z,part.y);
     panelUV=abs(normal.z)>.5?position.xy:position.zy;
     panelSize=vec2(length(abs(normal.z)>.5?instanceMatrix[0].xyz:instanceMatrix[2].xyz),length(instanceMatrix[1].xyz));
     #include <project_vertex>
   `);
   s.fragmentShader=vars+'uniform sampler2D detailMap;uniform float evening;\n'+`
     float hash(vec2 p){vec3 a=fract(vec3(p.xyx)*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
     float seam(vec2 st,float width){
       vec2 aa=max(fwidth(st),vec2(.001));
       vec2 edge=abs(fract(st-.5)-.5);
       vec2 k=(1.-smoothstep(vec2(width)-aa*.5,vec2(width)+aa,edge))*(1.-smoothstep(.2,.8,aa));
       return max(k.x,k.y);
     }
   `+s.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec3 sheen=vec3(0.);
      vec2 uv=planeUV;
      vec2 inset=(.5-abs(panelUV))*panelSize;
      float edge=min(inset.x,inset.y);
      if(kind>1.5&&kind<2.5){
        // Approximate the reflected tree line and sky without a second
        // scene pass. Reflected light is independent of direct wall light.
        vec3 eye=normalize(cameraPosition-worldP),ray=reflect(-eye,sideN);
        float grazing=1.-abs(dot(eye,sideN));
        float frame=.58+.42*smoothstep(.0,.118,edge);
        float glass=hash(floor(uv*vec2(1.38,.29)));
        float sky=smoothstep(.04,.44,ray.y+.09*(glass-.5));
        vec3 horizon=mix(vec3(.045,.079,.102),vec3(.143,.069,.053),evening);
        vec3 high=mix(vec3(.076,.146,.204),vec3(.058,.067,.129),evening);
        diffuseColor.rgb*=frame*(.42+.38*glass+.16*panelUV.y);
        sheen=mix(horizon,high,sky)*(.12+sky+.95*grazing*grazing)*(.41+.49*glass)*frame;
      }else if(kind>7.5){
        vec4 bark=texture2D(detailMap,uv*vec2(.55,.35))-.5;
        diffuseColor.rgb*=.91+.51*bark.a+.23*bark.g+.27*bark.b;
      }else if(kind<1.5||kind>5.5||(kind>3.5&&kind<4.5)){
        vec4 patina=texture2D(detailMap,uv*.068)-.5;
        vec4 grit=texture2D(detailMap,uv*.83)-.5;
        float surface=.12*patina.r+.083*patina.g+.064*grit.r+.097*grit.g+.23*grit.b;
        float up=abs(sideN.y);
        float base=1.-smoothstep(.0,1.3,worldP.y+.27*patina.r);
        float runoff=(.094*patina.a+.044*grit.a)*(1.-up);
        diffuseColor.rgb*=1.+surface+runoff-base*(1.-up)*.24;
        if(kind<1.5||kind>5.5){
          vec2 st=uv*(kind>6.5?vec2(1.6):kind>5.5?vec2(5.,9.):kind>.5?vec2(4.,11.):vec2(3.3,6.6));
          // Measure the pixel footprint before staggering the brick rows.
          float resolved=1.-smoothstep(.22,1.,length(fwidth(st)));
          if(kind>.5&&kind<1.5)st.x+=.5*mod(floor(st.y),2.);
          float wear=(hash(floor(st))-.5)*resolved;
          diffuseColor.rgb*=1.+wear*(kind>6.5?.135:.105)-seam(st,.022)*(kind>6.5?.38:kind<.5?.072:.21);
          if(kind<1.5&&panelSize.y>.75&&up<.5)diffuseColor.rgb*=.79+.21*smoothstep(0.,.26,edge);
          if(kind>6.5&&up>.7){
            float grazing=1.-abs(normalize(cameraPosition-worldP).y);
            sheen=mix(vec3(.055,.078,.099),vec3(.095,.064,.043),evening)*grazing*grazing*(.5+.25*grit.r);
          }
        }
      }
   `).replace('#include <opaque_fragment>',`
      outgoingLight+=sheen;
      #include <opaque_fragment>
   `);
 };
 function batch(name,x=0,y=0,z=0,rotationY=0,cutoff=0){
   const group=new T.Group();group.name=name;group.position.set(x,y,z);group.rotation.y=rotationY;root.add(group);
   const sets=new Map();groups.push({group,sets,cutoff});
   function put(g,x,y,z,w,h,d,c,m,rx,ry,rz,q){
     // UV-mapped plaster uses the same instancing path, in separate draws.
     const key=m.isMaterial?(g===cube?m:m.uuid+'-round'):g;
     if(!sets.has(key))sets.set(key,{geo:g,material:m.isMaterial?m:mat,matrix:[],rgb:[],type:[]});
     const bucket=sets.get(key);
     transforms.position.set(x,y,z);transforms.scale.set(w,h,d);
     if(q)transforms.quaternion.copy(q);else transforms.rotation.set(rx,ry,rz);
     transforms.updateMatrix();
     transforms.matrix.toArray(bucket.matrix,bucket.matrix.length);
     color.set(c).toArray(bucket.rgb,bucket.rgb.length);bucket.type.push(m.isMaterial?0:codes[m]||0);
   }
   return {
     box(x,y,z,w,h,d,c,m='wall',rx=0,ry=0,rz=0){put(cube,x,y,z,w,h,d,c,m,rx,ry,rz)},
     cyl(x,y,z,r,h,c,m='wall',rx=0,ry=0,rz=0){put(round,x,y,z,r,h,r,c,m,rx,ry,rz)},
     beam(x,y,z,u,v,t,w,c,m='wall'){
       dir.set(u-x,v-y,t-z);const h=dir.length();
       put(m==='bark'?twig:cube,(x+u)/2,(y+v)/2,(z+t)/2,w,h,w,c,m,0,0,0,transforms.quaternion.setFromUnitVectors(up,dir.normalize()))
     },
     text(x,y,z,w,h,string,c,vertical=false){
       const el=document.createElement('canvas'),s=String(string),count=s.length;
       el.width=vertical?160:count*160;el.height=vertical?count*160:160;
       const ctx=el.getContext('2d');ctx.font='900 145px "Microsoft YaHei",sans-serif';
       ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#'+color.set(c).getHexString();
       ctx.shadowColor='#202027';ctx.shadowBlur=6;ctx.shadowOffsetX=4;ctx.shadowOffsetY=6;
       for(let i=0;i<count;i++)ctx.fillText(s[i],vertical?80:80+i*160,vertical?80+i*160:80);
       const map=new T.CanvasTexture(el);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
       const panel=new T.Mesh(new T.PlaneGeometry(w,h),new T.MeshBasicMaterial({map,transparent:true,depthWrite:false}));
       panel.position.set(x,y,z);group.add(panel);return panel
     }
   }
 }
 function finish(){
   for(const {group,sets,cutoff} of groups){
     for(const v of sets.values()){
       const g=v.geo.clone(),n=v.type.length;
       g.setAttribute('finishType',new T.InstancedBufferAttribute(new Float32Array(v.type),1));
       const o=new T.InstancedMesh(g,v.material,n);
       o.instanceMatrix.array.set(v.matrix);
       o.instanceColor=new T.InstancedBufferAttribute(new Float32Array(v.rgb),3);
       o.castShadow=!cutoff;o.receiveShadow=true;o.computeBoundingSphere();group.add(o)
     }
     group.traverse(o=>{o.updateMatrix();o.matrixAutoUpdate=false});
     sets.clear()
   }
   // The playable half court spans just 15 m. Hysteresis keeps trim from
   // flickering as the player dribbles along a distance threshold.
   const lod=groups.filter(g=>g.cutoff);
   return camera=>{
     if(!camera)return;
     for(const {group,cutoff} of lod){
       const range=cutoff+(group.visible?3:0);
       group.visible=group.getWorldPosition(dir).distanceToSquared(camera.position)<range*range
     }
   }
 }
 return {batch,finish,setDusk(value){evening.value=value?1:0}}
};
