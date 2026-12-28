// Static campus meshes. Instance transforms are local to each facade. Surface type
// and colour vary per part so a whole elevation can share one draw per solid.
window.baitaBatches=function(T,root){
 const cube=new T.BoxGeometry(),round=new T.CylinderGeometry(1,1,1,16),up=new T.Vector3(0,1,0);
 const transforms=new T.Object3D(),dir=new T.Vector3(),color=new T.Color(),groups=[];
 const codes={wall:0,brick:1,glass:2,metal:3,stone:4,dark:5,tile:6,paving:7};
 const mat=new T.MeshLambertMaterial();
 mat.onBeforeCompile=s=>{
   const vars='varying vec3 worldP,localP,sideN;varying float kind;\n';
   s.vertexShader=vars+'attribute float finishType;\n'+s.vertexShader.replace('#include <begin_vertex>',`
     #include <begin_vertex>
     kind=finishType;localP=position;
     worldP=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz;
     sideN=normalize(mat3(modelMatrix)*mat3(instanceMatrix)*normal);`);
   s.fragmentShader=vars+`
     float hash(vec2 p){vec3 a=fract(vec3(p.xyx)*.1031);a+=dot(a,a.yzx+33.33);return fract((a.x+a.y)*a.z);}
     float seam(vec2 st,float width){
       vec2 aa=max(fwidth(st),vec2(.001));
       vec2 edge=abs(fract(st-.5)-.5);
       vec2 k=(1.-smoothstep(vec2(width)-aa*.5,vec2(width)+aa,edge))*(1.-smoothstep(.2,.8,aa));
       return max(k.x,k.y);
     }
   `+s.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec3 n=abs(sideN);
      vec2 uv=n.y>.72?worldP.xz:vec2(n.z>n.x?worldP.x:worldP.z,worldP.y);
      if(kind>1.5&&kind<2.5){
        float band=hash(floor(uv*vec2(.30,.26)));
        float glint=smoothstep(.15,.43,localP.y+.12*localP.x);
        diffuseColor.rgb*=.72+.38*band+.27*(localP.y+.5);
        diffuseColor.rgb+=vec3(.023,.042,.062)*glint;
      }else if(kind>3.5&&kind<4.5){
        float grain=hash(floor(uv*62.))-.5;
        diffuseColor.rgb*=1.+grain*.2*(1.-smoothstep(.5,2.,length(fwidth(uv*62.))));
      }else if(kind<1.5||kind>5.5){
        vec2 st=uv*(kind>6.5?vec2(1.6):kind>5.5?vec2(3.1,5.):kind>.5?vec2(4.,9.):vec2(3.3,6.6));
        if(kind>.5&&kind<1.5)st.x+=.5*mod(floor(st.y),2.);
        float wear=(hash(floor(st))-.5)*(1.-smoothstep(.25,1.,length(fwidth(st))));
        diffuseColor.rgb*=1.+wear*(kind>6.5?.15:.073)-seam(st,.019)*(kind>6.5?.36:.18);
      }
   `);
 };
 function batch(name,x=0,y=0,z=0,rotationY=0,cutoff=0){
   const group=new T.Group();group.name=name;group.position.set(x,y,z);group.rotation.y=rotationY;root.add(group);
   const sets=new Map();groups.push({group,sets,cutoff});
   function put(g,x,y,z,w,h,d,c,m,rx,ry,rz,q){
     if(!sets.has(g))sets.set(g,{matrix:[],rgb:[],type:[]});
     const bucket=sets.get(g);
     transforms.position.set(x,y,z);transforms.scale.set(w,h,d);
     if(q)transforms.quaternion.copy(q);else transforms.rotation.set(rx,ry,rz);
     transforms.updateMatrix();
     transforms.matrix.toArray(bucket.matrix,bucket.matrix.length);
     color.set(c).toArray(bucket.rgb,bucket.rgb.length);bucket.type.push(codes[m]||0);
   }
   return {
     box(x,y,z,w,h,d,c,m='wall',rx=0,ry=0,rz=0){put(cube,x,y,z,w,h,d,c,m,rx,ry,rz)},
     cyl(x,y,z,r,h,c,m='wall',rx=0,ry=0,rz=0){put(round,x,y,z,r,h,r,c,m,rx,ry,rz)},
     beam(x,y,z,u,v,t,w,c,m='wall'){
       dir.set(u-x,v-y,t-z);const h=dir.length();
       put(cube,(x+u)/2,(y+v)/2,(z+t)/2,w,h,w,c,m,0,0,0,transforms.quaternion.setFromUnitVectors(up,dir.normalize()))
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
     for(const [geo,v] of sets){
       const g=geo.clone(),n=v.type.length;
       g.setAttribute('finishType',new T.InstancedBufferAttribute(new Float32Array(v.type),1));
       const o=new T.InstancedMesh(g,mat,n);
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
 return {batch,finish}
};
