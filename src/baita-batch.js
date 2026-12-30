// Static campus meshes. Instance transforms are local to each facade. Surface type
// and colour vary per part so a whole elevation can share one draw per solid.
window.baitaBatches=function(T,root){
 const cube=new T.BoxGeometry(),round=new T.CylinderGeometry(1,1,1,16),up=new T.Vector3(0,1,0);
 const transforms=new T.Object3D(),dir=new T.Vector3(),color=new T.Color(),groups=[];
 // Tapered open sections overlap inside the trunk and under the leaves.
 const twig=new T.CylinderGeometry(.28,.64,1.06,8,2,true);
 const foot=new T.CylinderGeometry(.86,1,1,14,5,true);
 // Retain every existing trunk centre. Flared whitewashed bases and gently
 // bowed tapered forks stop the successive sections looking like pipework.
 for(const g of [twig,foot]){
   const p=g.attributes.position;
   for(let i=0;i<p.count;i++){
     const t=p.getY(i)+.5,a=Math.atan2(p.getZ(i),p.getX(i));
     const f=g===foot?1+.31*Math.pow(1-t,6)*(1+.44*Math.sin(5*a))+.046*Math.sin(7*a):1+.069*Math.sin(a*3);
     const bend=Math.sin(t*Math.PI)*(g===foot?.067:.67);
     p.setXYZ(i,p.getX(i)*f+bend,p.getY(i),p.getZ(i)*f-.33*bend)
   }
   g.computeVertexNormals()
 }
 const codes={wall:0,brick:1,glass:2,metal:3,stone:4,dark:5,tile:6,paving:7,bark:8,tinted:9};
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
 // Occlusion lookup is strictly local to the visible side of each box.
 // Atlas rectangles are in texels, with two dilated texels on each edge.
 const baked=window.baitaSkylight,skyMap=new T.Texture();
 const access={value:0};
 const ready=(async()=>{
   if(!baked)return;
   const img=new Image();img.src=baked.url;
   try{await img.decode()}catch{return}
   skyMap.image=img;skyMap.flipY=false;
   skyMap.generateMipmaps=false;skyMap.minFilter=T.LinearFilter;
   skyMap.needsUpdate=true;access.value=1
 })();
 const probe={campusMap:{value:null},captureSign:{value:1},probeReady:{value:0},probePoint:{value:new T.Vector3()}};
 const mat=new T.MeshStandardMaterial({roughness:.82}),detail=surfaceDetail(),evening={value:0};
 mat.onBeforeCompile=s=>{
   Object.assign(s.uniforms,probe,{skyMap:{value:skyMap},accessReady:access});
   s.uniforms.detailMap={value:detail};s.uniforms.evening=evening;
   const vars='varying vec3 worldP,sideN,lightUV;varying vec2 planeUV,panelUV,panelSize;varying float kind,paneSeed;\n';
   s.vertexShader=vars+'attribute float finishType;attribute vec4 skylightRect;\n'+s.vertexShader.replace('#include <begin_vertex>',`
     #include <begin_vertex>
     kind=finishType;
     vec3 center=instanceMatrix[3].xyz;
     paneSeed=fract(sin(dot(center,vec3(3.917,7.143,8.294)))*1083.526);
     lightUV=vec3(skylightRect.xy+skylightRect.zw*(position.xy+.5),
       step(.99,normal.z)*step(1e-6,skylightRect.z));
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
   s.fragmentShader=vars+'uniform sampler2D detailMap,skyMap;uniform float evening,accessReady;\n'+`
     uniform samplerCube campusMap;
     uniform float captureSign,probeReady;
     uniform vec3 probePoint;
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
      float relief=0.,ao=1.,grain=.0;
      float openSky=1.;
      if(accessReady*lightUV.z>.5)openSky=texture2D(skyMap,lightUV.xy).r;
      bool tinted=kind>8.5;
      bool pane=(kind>1.5&&kind<2.5)||tinted;
      bool enamel=kind>2.5&&kind<3.5;
      vec2 uv=planeUV;
      vec2 inset=(.5-abs(panelUV))*panelSize;
      float edge=min(inset.x,inset.y);
      if(pane){
        // Interior pleats sit behind the glazing. Move them in parallax, but
        // anchor reflection to the opposite elevation in the capture frame.
        vec3 eye=normalize(cameraPosition-worldP),ray=reflect(-eye,sideN);
        float grazing=1.-abs(dot(eye,sideN));
        float frame=.35+.65*smoothstep(.0,.128,edge);
        float glass=paneSeed;
        float angle=dot(eye,vec3(sideN.z,0.,-sideN.x));
        float room=panelUV.x*panelSize.x-.29*angle/max(.38,abs(dot(eye,sideN)));
        float fold=.5+.5*cos(room*38.);
        fold=mix(fold,.5,smoothstep(.03,.12,fwidth(room)));
        float shade=smoothstep(.24,.284,abs(room/panelSize.x+.48*glass-.24));
        float fabric=tinted||panelSize.y>3.1||panelSize.x>6.?0.:max(smoothstep(.23,.41,diffuseColor.g),shade*smoothstep(.40,.58,glass));
        ao=frame*(1.-.46*smoothstep(.28,.50,panelUV.y));
        // Intersection with a shallow room behind the clear sash. Keep the
        // view ray local to the facade so curtains don't slide when changing ends.
        vec3 local=vec3(angle,eye.y,max(.14,abs(dot(eye,sideN))));
        vec2 opening=max(panelSize,vec2(.1));
        vec2 offset=panelUV*opening;
        vec2 walls=(sign(local.xy)*offset+opening*.5+vec2(.31,.53))/max(abs(local.xy),vec2(.001));
        float depth=min(3.55,min(walls.x,walls.y)*local.z);
        vec2 back=offset-depth*local.xy/local.z;
        float ceiling=step(walls.y,walls.x)*step(0.,-local.y)*step(depth,3.54);
        float jamb=step(walls.x,walls.y)*step(depth,3.54);
        float transom=smoothstep(.26,.39,abs(fract(back.x*.58+.45)-.5))*(1.-smoothstep(.24,.74,fwidth(back.x)));
        float roomLight=(.08+.18*glass+.19*jamb+.24*ceiling)*(1.-.36*transom);
        roomLight*=.45+.55*smoothstep(.0,.46,depth);
        float sky=smoothstep(.04,.44,ray.y+.09*(glass-.5));
        vec3 horizon=mix(vec3(.045,.079,.102),vec3(.143,.069,.053),evening);
        vec3 high=mix(vec3(.076,.146,.204),vec3(.058,.067,.129),evening);
        vec3 curtain=mix(vec3(.31,.274,.22),vec3(.39,.407,.39),glass)*(.51+.57*fold);
        diffuseColor.rgb=ao*mix(diffuseColor.rgb*roomLight,curtain,fabric);
        vec3 p=worldP-probePoint;
        float travel=abs(sideN.z)>.7?abs(p.z)+46.:abs(p.x)+63.;
        vec3 lookup=p+ray*(travel/max(.24,abs(dot(ray,sideN))));
        lookup.xz*=captureSign;
        vec3 env=mix(horizon,high,sky);
        if(probeReady>.5)env=textureCube(campusMap,lookup,1.15).rgb;
        float fresnel=(.09+.36*pow(grazing,3.))*(1.-fabric*.48);
        sheen=env*fresnel*(.69+.67*glass)*ao;
        sheen+=vec3(.009,.013,.012)*ceiling*(1.-fabric)*ao;
        if(tinted){
          // A continuous curtain wall has no cloth curtains. The reduced
          // red transmission is shared by the arched vertical lights.
          diffuseColor.rgb=ao*mix(vec3(.011,.048,.036),vec3(.028,.114,.079),glass);
          sheen=env*vec3(.061,.155,.122)*(.8+.41*glass)*ao;
        }
        if(panelSize.x>12.){
          // Break up distant strips at the scale of their existing bays.
          float q=(panelUV.x+.5)*floor(panelSize.x/1.82);
          float reveal=1.-smoothstep(.085,.18,abs(fract(q)-.5));
          float interior=hash(vec2(floor(q),glass));
          sheen*=.37+.65*interior;
          diffuseColor.rgb*=.58+.88*interior;
          diffuseColor.rgb+=vec3(.053,.046,.039)*reveal;
        }
      }else if(enamel){
        vec3 ray=reflect(normalize(worldP-cameraPosition),sideN);
        ray.xz*=captureSign;
        if(probeReady>.5)sheen=.030*textureLod(campusMap,ray,5.25).rgb;
        grain=texture2D(detailMap,uv*.7).g-.5;
        diffuseColor.rgb*=.97+.1*grain;
        ao*=.66+.34*smoothstep(.0,.44,worldP.y);
      }else if(kind>7.5){
        vec4 bark=texture2D(detailMap,uv*vec2(.55,.35))-.5;
        float groove=texture2D(detailMap,uv*vec2(1.6,.6)+.092*bark.r).a;
        diffuseColor.rgb*=.92+.46*bark.a+.24*bark.g+.44*bark.b-.22*smoothstep(.72,.93,groove);
        diffuseColor.rgb*=.68+.32*smoothstep(.0,.48,worldP.y+.086*bark.g);
        relief=.014*bark.a+.003*bark.b;
      }else if(kind<1.5||kind>5.5||(kind>3.5&&kind<4.5)){
        vec4 patina=texture2D(detailMap,uv*.068)-.5;
        vec4 grit=texture2D(detailMap,uv*.83)-.5;
        grain=grit.g;
        relief=.002*grit.b+.003*grit.g;
        float surface=.182*patina.r+.096*patina.g+.077*grit.r+.099*grit.g+.23*grit.b;
        // Water flows down sheltered returns and collects under ledges.
        float stain=(1.-openSky)*smoothstep(-.28,.25,patina.a+.38*grit.a);
        diffuseColor.rgb*=1.-stain*vec3(.21,.236,.264);
        float up=abs(sideN.y);
        float base=1.-smoothstep(.0,1.3,worldP.y+.27*patina.r);
        float runoff=(.106*patina.a+.057*grit.a)*(1.-up);
        if(kind>3.5&&kind<4.5&&up>.7){
          vec2 cut=uv/vec2(1.18,.67);
          float join=seam(cut,.008);
          float slab=(hash(floor(cut))-.5)*(1.-smoothstep(.095,.63,length(fwidth(cut))));
          diffuseColor.rgb*=1.+.117*slab-.31*join;
          relief-=.007*join;ao*=1.-.24*join;
        }
        diffuseColor.rgb*=1.+surface+runoff-base*(1.-up)*.24;
        if(kind<1.5||kind>5.5){
          vec2 st=uv*(kind>6.5?vec2(1.6):kind>5.5?vec2(5.,9.):kind>.5?vec2(4.,11.):vec2(3.3,6.6));
          // Measure the pixel footprint before staggering the brick rows.
          float resolved=1.-smoothstep(.22,1.,length(fwidth(st)));
          if(kind>.5&&kind<1.5)st.x+=.5*mod(floor(st.y),2.);
          float mortar=seam(st,.031);
          relief-=mortar*(kind>6.5?.012:.004);
          ao*=1.-mortar*.22;
          float wear=(hash(floor(st))-.5)*resolved;
          diffuseColor.rgb*=1.+wear*(kind>6.5?.135:.105)-seam(st,.022)*(kind>6.5?.38:kind<.5?.072:.21);
          if(kind<1.5&&panelSize.y>.75&&up<.5)diffuseColor.rgb*=.79+.21*smoothstep(0.,.26,edge);
          if(kind>6.5&&up>.7){
            float grazing=1.-abs(normalize(cameraPosition-worldP).y);
            sheen=mix(vec3(.055,.078,.099),vec3(.095,.064,.043),evening)*grazing*grazing*(.5+.25*grit.r);
          }
        }
      }
   `).replace('#include <roughnessmap_fragment>',`
      float roughnessFactor=pane?.235:enamel?.42+grain*.14:kind>7.5?.94:.785+.18*grain;
   `).replace('#include <metalnessmap_fragment>',`
      float metalnessFactor=enamel?.28:0.;
   `).replace('#include <normal_fragment_maps>',`
      vec3 dx=dFdx(-vViewPosition),dy=dFdy(-vViewPosition);
      vec3 a=cross(dy,normal),b=cross(normal,dx);
      float det=dot(dx,a);
      float strength=(1.-smoothstep(8.,43.,length(vViewPosition)))*(pane||enamel?0.:1.);
      vec2 dh=clamp(vec2(dFdx(relief),dFdy(relief)),vec2(-.006),vec2(.006));
      normal=normalize(normal-strength*(dh.x*a+dh.y*b)*sign(det)/max(abs(det),1.e-6));
   `).replace('#include <aomap_fragment>',`
      float skylight=.205+.795*pow(openSky,1.48);
      reflectedLight.indirectDiffuse*=ao*skylight;
      reflectedLight.directDiffuse*=.78+.22*openSky;
      sheen*=.49+.51*openSky;
      if(pane)reflectedLight.directSpecular*=.11;
      else if(enamel)reflectedLight.directSpecular*=.66;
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
     stem(x,y,z,r,h,c){put(foot,x,y,z,r,h,r,c,'bark',0,0,0)},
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
       if(v.material===mat){
         const attr=new T.InstancedBufferAttribute(new Float32Array(4*n),4);
         const rect=g.type==='BoxGeometry'&&baked?.ranges[group.name+'@'+group.position.toArray().join(',')+'#'+n];
         if(rect)for(let k=0;k<rect.length;k+=5)
           attr.setXYZW(rect[k],(rect[k+1]+.5)/baked.width,(rect[k+2]+.5)/baked.height,(rect[k+3]-1)/baked.width,(rect[k+4]-1)/baked.height);
         g.setAttribute('skylightRect',attr)
       }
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
 // Reusable folded profiles around the surveyed openings. All are in
 // distance-culled trim batches, separate from the structural shadow mesh.
 function reveal(d,x,y,z,w,h,paint){
   for(const s of [-1,1]){
     d.box(x+s*(w*.5-.026),y,z+.037,.057,h,.113,paint,'metal');
     d.box(x,y+s*(h*.5-.025),z+.025,w,.053,.092,paint,'metal');
   }
   d.box(x,y-h*.5-.016,z+.139,w+.14,.042,.118,0xb6b0a1,'stone',.104);
   d.box(x,y+h*.5-.073,z+.012,w-.04,.052,.026,0x384043,'metal')
 }
 function grille(d,x,y,z,r){
   for(let j=-3;j<=3;j++){
     const v=j*r*.258;
     d.box(x,y+v,z,2*Math.sqrt(r*r-v*v),.014,.016,0xb8b8af,'metal')
   }
   for(const s of [-1,1])d.box(x+s*r*.45,y,z+.01,.013,r*1.78,.013,0xb5b6ae,'metal')
 }
 const board=new T.MeshBasicMaterial({transparent:true,side:T.DoubleSide,depthWrite:false,forceSinglePass:true});
 // Coordinates are in the live rack's own frame. A target handover can
 // move and rotate that rack without changing the wrap seams or paint wear.
 board.userData.finish=(base,surface)=>{
   const m=base.clone(),wrap=surface==='wrap',metal=surface==='steel';
   m.roughness=wrap?.67:metal?.32:.44;
   m.metalness=wrap?.015:metal?.58:.19;
   m.customProgramCacheKey=()=>'baita-support-'+surface;
   m.onBeforeCompile=s=>{
     Object.assign(s.uniforms,probe,{grit:{value:detail}});
     s.vertexShader='varying vec3 localP,axis;\n'+s.vertexShader.replace('#include <begin_vertex>',`
       #include <begin_vertex>
       localP=position;axis=normal;
     `);
     s.fragmentShader='varying vec3 localP,axis;uniform sampler2D grit;uniform samplerCube campusMap;uniform float captureSign,probeReady;\n'+
       s.fragmentShader.replace('#include <color_fragment>',`
         #include <color_fragment>
         vec3 p=localP+vec3(0.,0.,2.25);
         vec2 st=abs(axis.y)>.72?p.xz:vec2(abs(axis.x)>.7?p.z:p.x,p.y);
         vec4 pebble=texture2D(grit,st*1.82)-.5;
         vec4 fade=texture2D(grit,st*.28)-.5;
         float dust=(1.-smoothstep(.085,.35,p.y+.12*fade.r));
         float edge=1.-max(max(abs(axis.x),abs(axis.z)),abs(axis.y));
         diffuseColor.rgb*=1.+.082*fade.g+.097*pebble.g+.31*pebble.b;
         diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.18,.15,.116),dust*(.18+.16*fade.a));
         ${wrap?`
         float sewn=min(abs(abs(st.x)-.154),abs(p.y-2.064));
         float piping=1.-smoothstep(.001,.008+fwidth(sewn),sewn);
         float press=1.-smoothstep(.017,.065,min(abs(p.y-1.97),abs(p.y-.268)));
         float t=st.y*139.;
         float thread=smoothstep(.35,.68,fract(t))*(1.-smoothstep(.3,.96,fwidth(t)));
         float ripple=sin(187.*p.y+8.*fade.g+.93*sin(21.*st.x));
         diffuseColor.rgb*=1.+.11*ripple*press-.23*press+.075*fade.a-.37*piping;
         diffuseColor.rgb+=vec3(.052,.073,.059)*thread*piping;
         diffuseColor.rgb+=vec3(.071,.077,.068)*edge;
         `:`
         float chip=smoothstep(.43,.64,pebble.b*.68+fade.a*.28+edge*1.22);
         diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.34,.32,.28),chip*.78);
         `}
         diffuseColor.rgb*=.64+.36*smoothstep(0.,.17,p.y);
       `).replace('#include <roughnessmap_fragment>',`
         #include <roughnessmap_fragment>
         roughnessFactor+=.18*pebble.g+.081*fade.r+.085*dust;
       `).replace('#include <normal_fragment_maps>',`
         #include <normal_fragment_maps>
         vec3 N=vec3(pebble.ba,pebble.r);
         normal=normalize(normal+N*${wrap?'.128':'.038'}*(1.-smoothstep(2.,6.,length(vViewPosition))));
       `).replace('#include <opaque_fragment>',`
         if(probeReady>.5){
           vec3 ray=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
           ray.xz*=captureSign;
           float f=1.-abs(dot(normal,normalize(vViewPosition)));
           outgoingLight+=textureCube(campusMap,ray,3.).rgb*(.021+.084*f*f)*${metal?'2.4':wrap?'.49':'1.'};
         }
         #include <opaque_fragment>
       `)
   };
   return m
 };
 board.onBeforeCompile=s=>{
   Object.assign(s.uniforms,probe);
   s.uniforms.grit={value:detail};
   s.vertexShader='varying vec2 boardUV;varying vec3 eyeRay;\n'+s.vertexShader.replace('#include <project_vertex>',`
     #include <project_vertex>
     boardUV=uv;eyeRay=inverseTransformDirection(mvPosition.xyz,viewMatrix);
   `);
   s.fragmentShader='varying vec2 boardUV;uniform sampler2D grit;varying vec3 eyeRay;uniform samplerCube campusMap;uniform float captureSign,probeReady;\n'+
    s.fragmentShader.replace('#include <color_fragment>',`
      vec3 incident=normalize(eyeRay);
      vec3 r=reflect(incident,vec3(0.,0.,1.));
      r.xz*=captureSign;
      vec3 env=textureCube(campusMap,r,.45).rgb;
      float f=pow(1.-abs(r.z),3.);
      vec2 margin=min(boardUV,1.-boardUV)*vec2(1.8,1.05);
      float rim=1.-smoothstep(.022,.115,min(margin.x,margin.y));
      vec4 grime=texture2D(grit,boardUV*vec2(1.7,.64));
      float bloom=rim*(.25*grime.a+.34*grime.g)+.12*grime.r;
      diffuseColor=vec4(mix(vec3(.17,.335,.384),env,.78*probeReady)+.21*bloom,.141+.33*f+.22*bloom);
    `)
 };
 return {batch,finish,reveal,grille,probe,board,ready,detail,setDusk(value){evening.value=value?1:0}}
};
