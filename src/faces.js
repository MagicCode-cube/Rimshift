// The original rounded cartoon face uses metres. Hair and accessories below use mm.
window.buildCoastFace=function({head,id,player,skin,flush,lip,shade,hair,white,group,geo,bake,oval,line,shape}){
  const T=THREE,{PI:pi,sin,cos,abs,min,max,sqrt,exp,pow}=Math,tau=2*pi;
  const V=(...a)=>new T.Vector3(...a),clamp=x=>max(0,min(1,x)),smooth=x=>(x=clamp(x),x*x*(3-2*x));
  const fem=id===1||id===3,beard=id===0||id===2||id===5,stocky=id===2||id===5;
  const ink=0x140f23,black=0x100e18,brown=0x261726,gold=0xffbb33,ice=0xdefaff;
  const accent=player.trim;
  let seed=5479+id*251;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const ball=(p,c,x,y,z,w,h,d,n=10)=>oval(p,c,x*.001,y*.001,z*.001,w*.001,h*.001,d*.001,n);

  function painted(w,h,draw,opts={}){
    const c=document.createElement('canvas');c.width=w;c.height=h;
    draw(c.getContext('2d'),w,h);
    const map=new T.CanvasTexture(c);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
    return new T.MeshStandardMaterial({map,roughness:.72,...opts});
  }
  // Seamless when wrap=true. param(u,v) returns [x,y,z,texU,texV,brightness].
  function surface(parent,mat,n,m,param,wrap=true){
    const pos=[],uv=[],indices=[],brightness=[];
    for(let i=0;i<=m;i++)for(let j=0;j<=n;j++){
      const u=j/n,v=i/m,[x,y,z,U=u,W=v,k=1]=param(u,v,i,j);
      pos.push(x*.001,y*.001,z*.001);uv.push(U,W);brightness.push(k);
      const a=i*(n+1)+j;
      if(j<n&&i<m)indices.push(a,a+1,a+n+1,a+1,a+n+2,a+n+1)
    }
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
    g.setIndex(indices);g.computeVertexNormals();
    if(wrap){
      const attr=g.attributes.normal,a=V(),b=V();
      for(let i=0;i<=m;i++){
        const j=i*(n+1);
        a.fromBufferAttribute(attr,j).add(b.fromBufferAttribute(attr,j+n)).normalize();
        attr.setXYZ(j,a.x,a.y,a.z);attr.setXYZ(j+n,a.x,a.y,a.z)
      }
    }
    const mesh=geo(parent,g,mat),colors=g.attributes.color?.array;
    if(colors)for(let i=0;i<brightness.length;i++)for(let j=0;j<3;j++)colors[3*i+j]*=brightness[i];
    return mesh
  }
  // Transport the cross-section down a tapered lock or seam without roll flips.
  // Optional width/depth in each point give flat ribbons or a rounded profile.
  function sweep(parent,c,points,{sides=6,steps=(points.length-1)*2,radius=2,normal=V(0,0,1),ridge=0,streak=0}={}){
    const path=new T.CatmullRomCurve3(points.map(([x,y,z])=>V(x,y,z)));
    const centers=path.getPoints(steps),basis=[];
    let a=normal.clone();
    for(let i=0;i<=steps;i++){
      const dir=centers[min(steps,i+1)].clone().sub(centers[max(0,i-1)]).normalize();
      a.addScaledVector(dir,-a.dot(dir));
      if(a.lengthSq()<.0001)a.set(abs(dir.x)<.9?1:0,abs(dir.x)<.9?0:1,0).cross(dir);
      a.normalize();
      const f=i*(points.length-1)/steps,j=min(points.length-2,Math.floor(f)),t=f-j;
      const ra=points[j][3]??radius,rb=points[j+1][3]??radius;
      const da=points[j][4]??ra,db=points[j+1][4]??rb;
      basis.push([a.clone(),dir.clone().cross(a),ra+(rb-ra)*t,da+(db-da)*t])
    }
    const q=V();
    return surface(parent,c,sides,steps,(u,v,i)=>{
      const [x,y,ra,rb]=basis[i],angle=tau*u;
      const knot=1+ridge*sin(v*tau*5+angle*2),shine=1+streak*max(0,cos(angle))**4;
      q.copy(centers[i]).addScaledVector(x,ra*cos(angle)*knot).addScaledVector(y,rb*sin(angle)*knot);
      return [q.x,q.y,q.z,u,v,(.8+.2*sin(pi*v))*shine]
    })
  }
  const seam=(p,c,r,...points)=>sweep(p,c,points,{radius:r,sides:5});

  const width=1,jaw=1;
  const sections=[[-141,2,4,91],[-138,28*jaw,35,65],[-130,49*jaw,50,53],
    [-116,65*jaw,68,39],[-96,83*jaw,84,24],[-72,91*(jaw*.5+width*.5),96,15],
    [-48,100*width,112,3],[-32,106*width,119,-2],[-16,108*width,123,-6],
    [0,107*width,126,-9],[20,108*width,130,-9],[41,110*width,132,-10],
    [64,109*width,128,-12],[90,103*width,120,-13],[114,90*width,105,-14],
    [137,65*width,76,-14],[152,35*width,39,-14],[157,1,2,-14]];
  function section(y){
    let i=1;while(i<sections.length-1&&sections[i][0]<y)i++;
    const p=sections[i-1],q=sections[i],t=clamp((y-p[0])/(q[0]-p[0]));
    return [1,2,3].map(j=>p[j]+(q[j]-p[j])*t)
  }
  // Original KAI profile and graphic features. The eyelids and pupils
  // share one pivot so the blink never separates them from the face.
  const eyes=id===4?null:group(head,0,-.004,0);
  const taper=fem?.88:stocky?1.065:1;
  // Close the underside of the chin for the low angle during a block.
  shape(head,skin,[[-.143,0,0,.043],[-.142,.018*taper,.031,.055],[-.14,.026*taper,.045,.059],[-.134,.05*taper,.069,.038],[-.109,.079*taper,.087,.019],
    [-.063,.104,.112,.002],[-.029,.11,.119],[.007,.106,.12],[.038,.111,.124],[.086,.11,.122],[.125,.089,.092],[.149,.021,.022],[.15,0,0]],32);
  shape(head,skin,[[-.056,.009,.009,.121],[-.046,.021,.017,.127],[-.036,.016,.018,.131],[.019,.009,.009,.116]],14);
  for(let s of [-1,1]){
    oval(head,flush,s*.014,-.047,.128,.012,.008,.01);
    oval(head,shade,s*.013,-.051,.138,.006,.003,.003);
    if(!eyes)continue;
    const eye=oval(eyes,white,s*.043,0,.109,.029,.012,.009,20);
    eye.rotation.y=.39*s;eye.rotation.x=.05;eye.rotation.z=.12*s;
    oval(eyes,0x2d1820,s*.043,0,.116,.011,.011,.004,16).rotation.y=.34*s;
    oval(eyes,white,s*.043-.003,.002,.12,.0027,.0027,.0027,8);
    line(eyes,hair,.0034,[s*.016,.003,.12],[s*.042,.010,.116],[s*.072,.007,.09]);
    if(fem)line(eyes,hair,.003,[s*.060,.009,.105],[s*.071,.008,.093],[s*.079,.015,.086]);
    line(head,hair,fem?.006:.008,[s*.012,.013,.121],[s*.045,.026,.115],[s*.065,.028,.101],[s*.083,.02,.08]);
    line(head,flush,.002,[s*.042,-.021,.111],[s*.057,-.02,.105],[s*.07,-.016,.093]);
    if(!fem)oval(head,hair,s*.099,.018,-.012,.014,.046,.059);
  }
  if(eyes)bake(eyes);
  oval(head,id===6?0xc26c53:flush,0,-.088,.114,.023,.006,.004);
  line(head,lip,.0036,[-.034,-.078,.104],[-.019,-.077,.113],[0,-.078,.116],[.018,-.078,.113],[.032,id===0||fem?-.071:-.076,.105]);

  for(const s of [-1,1]){
    const x=(105*width+3)*s;
    const ear=ball(head,skin,x,-24,0,20,37,18,14);ear.rotation.z=-s*.18;
    ball(head,new T.Color(skin).multiplyScalar(.58).getHex(),x+s*7,-24,10,10,22,10,10);
    sweep(head,skin,[[x+2*s,-39,14,1],[x+10*s,-28,17,3.8],[x+10*s,-10,15,4],[x+3*s,-5,18,3],[x,-12,16,2]]);
    ball(head,skin,x+s,-34,17,5,8,4);
    if(id===1||id===2||id===3||id===4){
      const size=[0,28,12,24,12][id],metal=id===1?accent:id===4?ice:gold;
      const ring=geo(head,new T.TorusGeometry(size*.001,(fem?4.1:3.3)*.001,7,24),
        metal,.001*(x+8*s),-.001*(48+size),.014);
      ring.rotation.y=.78*s;ring.scale.y=1.12;
      ball(head,0xfffcdd,x+s*8,-46,17,3.5,4,3);
      if(fem)sweep(head,0xfffce9,[[x-7*s,-59,32,.6],[x-11*s,-70,36,1.3],[x-8*s,-82,33,.52]])
    }else{
      const k=id===6?gold:0x9fbade;
      const cut=geo(head,new T.OctahedronGeometry(.012),k,(x+5*s)*.001,-.049,.016);
      cut.rotation.y=.5*s;cut.rotation.z=.14;
      ball(head,0xfffdf1,x+6*s,-46,24,4.2,4.5,3.8,7)
    }
  }
  if(beard){
    if(id===5)for(const s of [-1,1])line(head,ink,.012,[s*.098,-.055,.031],[s*.085,-.089,.052],[s*.064,-.114,.078],[s*.038,-.121,.098]);
    // Two ink strokes on the muzzle and a solid goatee.
    for(const s of [-1,1])line(head,ink,.004,[s*.004,-.063,.118],[s*.022,-.065,.117],[s*.036,-.071,.11]);
    const d=id===5?1:id===2?.86:.72;
    const rows=[[-149,9,10,89],[-146,30,25,84],[-139,46,42,71],[-126,61,62,54],[-112,72,76,37],[-107,65,68,31]];
    surface(head,black,32,rows.length-1,(u,v,i)=>{
      const [y,rx,rz,z]=rows[i],a=tau*u,side=abs(sin(a));
      return [rx*d*sin(a),y+side**2*10+12*(1-cos(a)),z+rz*cos(a),u,v,.86+.18*cos(17*a)]
    });
    for(let i=-8;i<=8;i++){
      const x=i*5*d,y=-113+random()*5,z=111-(i/8)**2*9;
      sweep(head,i%3?ink:brown,[[x,y,z,.3],[x*.92,-118,z+1,1.5],[x*.7,-130,z-3,.6]],{sides:4,steps:2})
    }
  }

  // The nape drops behind the ears. Hair geometry and cloth share this base.
  const scalp=id===4?0xc19478:0x171421;
  function dome(a,h){
    const z=cos(a),back=smooth((.62-z)/1.55);
    const y0=66-51*smooth((1-z)/.9)-78*back;
    const y=y0+(174-y0)*sin(h*pi/2);
    const [w,d,o]=section(y*.9018),k=(id===1?1.88:1)* (1-smooth((y-161)/13));
    return [sin(a)*(w+5*k),y,o+z*(d+8*k)]
  }
  surface(head,scalp,40,12,(u,v)=>dome((u-.5)*tau,v));
  const motion=group(head);

  // Swept headbands follow the rear hairline instead of intersecting the ears.
  function sweatband(c,edge,drop){
    const layers=[[0,-11],[0,-2],[.045,1],[.11,2],[.16,1.3],[.67,2],[.87,1],[.95,1],[1,-1],[1,-10]];
    const point=(a,t,d)=>{
      const fall=drop*(1-cos(a)),y=37+t*51-fall;
      return [(117*width+d)*sin(a),y,-9+(145+4*(1-cos(a))+d-5*t)*cos(a)]
    };
    surface(head,c,44,layers.length-1,(u,v,i)=>{
      const [t,d]=layers[i];return [...point(u*tau,t,d),u,v,.79+.21*sin(pi*t)]
    });
    for(const t of [.09,.87])surface(head,edge,44,1,(u,v)=>point(u*tau,t+.04*v,2.4));
    for(let i=0;i<3;i++){
      const a=-.191+i*.113;
      surface(head,id===6?ink:0xfff0ce,2,1,(u,v)=>point(a+v*.108+u*.068,.3+v*.39,3),false)
    }
  }
  if(id===0){
    sweatband(accent,0xb73814,27);
    motion.position.set(0,.101,-.019);
    // Locks branch from a high tied crown. The low row falls beside the neck.
    const locks=[[-.64,1.01,152,125,94],[.06,.94,161,146,142],[.77,.82,153,119,64],
      [-1.47,-.26,101,142,137],[1.53,-.42,95,137,124],[pi,.94,170,54,-96]];
    ball(motion,black,0,45,-8,94,58,102,16);
    for(let s of [-1,1])for(let i=0;i<8;i++){
      const a=s*(.885+i*.25),r=169+random()*47;
      locks.push([a,1,r,83-23*i+random()*44,-31-19*i+random()*42])
    }
    for(let i=0;i<locks.length;i++){
      const [a,k,r,h,end]=locks[i],x=sin(a),z=cos(a)*k;
      const path=[[x*27,28,z*36,16],[x*77,57,z*81,17],
        [x*r*.64,h,z*r*.62,15],[x*r*.9,h*.71+end*.29,z*r*.91,13],
        [x*r+sin(i)*10,end,z*r,11],[x*r+sin(i)*11,end-11,z*r,1.6]];
      sweep(motion,[black,ink,0x231a24][i%3],path,{sides:7,steps:19,ridge:.21,streak:.62})
    }
  }
  if(id===6){
    sweatband(accent,0xbcdf33,13);
    motion.position.set(0,.085,0);
    for(let j=0;j<3;j++){
      const n=[15,11,6][j];
      for(let i=0;i<n;i++){
        const a=tau*i/n+j*.38,x=sin(a),z=cos(a),r=101-33*j,h=73+random()*25+25*j;
        const tint=[0x20182d,0x291e34,black,0x221628][i%4];
        const pts=[[x*r*.8,-6,z*r+1,19],[x*r*.94,29,z*r+7,27],
          [x*r-7,h*.6,z*(r+15),26],[x*(r+11)+8,h-12,z*(r+21),23],
          [x*(r+9)+9,h,z*(r+17),13],[x*(r+7)+6,h+5,z*(r+13),1]];
        sweep(motion,tint,pts,{sides:7,steps:12,ridge:.13,streak:.42});
        if(!j&&i%5===1)seam(motion,0x87634d,3,
          [x*r-18,h-23,z*(r+41)],[x*r+1,h-18,z*(r+42)],[x*r+19,h-13,z*(r+39)])
      }
    }
  }

  if(id===1){
    const dark=0x141222,blue=0x233145,cyan=0x08d5ce;
    motion.position.set(0,.122,-.119);
    // Interleaved tapered panels sweep from the parting back to the hair tie.
    for(const s of [-1,1]){
      for(let j=0;j<6;j++){
        const a=s*(.11+j*.287),path=[];
        for(let i=0;i<6;i++){
          const [x,y,z]=dome(a*(1+.11*i),.02+i*.173);
          path.push([x,y-2,z,12-abs(i-2)*1.5,24])
        }
        path.push([s*(8+3*j),131,-103,10,14]);
        sweep(head,j%3===0?0x221f31:dark,path,{sides:7,steps:14,streak:.55})
      }
      const lock=[[s*9,85,110,4],[s*48,92,113,12],[s*81,68,93,15],
        [s*97,16,73,11],[s*92,-34,77,5],[s*104,-62,56,.3]];
      sweep(head,dark,lock,{sides:8,steps:16,streak:.6});
      sweep(head,s<0?cyan:blue,lock.map(([x,y,z,r],i)=>[x-s*2,y+2,z+r*.88,.45+r*.18]),{steps:14});
      sweep(head,black,[[s*87,61,73,4],[s*110,43,50,5],[s*123,-10,62,2],[s*111,-33,64,.1]],{steps:12})
    }
    for(const s of [-1,1]){
      sweep(head,dark,[[s*98,31,45,11],[s*105,1,-29,15],[s*85,-11,-99,12],[s*56,43,-129,13],[s*25,102,-131,6]],{steps:14});
      sweep(head,0x354055,[[s*98,37,52,1],[s*112,12,-24,2],[s*96,4,-94,3],[s*66,54,-127,2],[s*31,102,-129,.1]],{steps:14})
    }
    sweep(head,ink,[[4,92,113,6],[24,67,125,4],[27,43,125,2],[13,25,123,.3]],{steps:14});
    ball(head,0x0b2637,0,124,-115,52,48,48,12);
    const tie=geo(head,new T.TorusGeometry(.045,.009,7,24),cyan,0,.129,-.128);tie.rotation.x=.39;
    // The full tail moves on its own pivot. All ends stay behind the collar.
    for(let i=0;i<11;i++){
      const a=i*tau/11,x=sin(a),z=cos(a),length=284+random()*91;
      const lock=[[x*17,6,z*10,19],[x*37,35,z*30-61,27],[x*66,-17,z*58-124,34],
        [x*77-13,-93,z*65-136,31],[x*73+7,-185,z*57-131,24],
        [x*57-19,-length*.78,z*41-135,16],[x*57-31,-length+28,z*36-132,8],[x*48,-length,z*57-149,.5]];
      sweep(motion,i%3?dark:0x282438,lock,{sides:8,steps:17,streak:.4});
      if(i%3!==0){
        const edge=lock.map(([X,Y,Z,r])=>[X+x*r*.98,Y,Z+z*r*.98,r*(i%2?.21:.12)]);
        sweep(motion,[2,5,6,8].includes(i)?cyan:blue,edge,{steps:18,sides:5})
      }
    }
    for(const s of [-1,1]){
      sweep(motion,dark,[[0,14,-4,9],[s*59,53,-42,4],[s*80,14,-163,4],
        [s*119,-91,-123,3],[s*91,-169,-104,.6]],{steps:21});
      sweep(motion,ink,[[0,9,-14,11],[s*26,47,-46,16],[s*77,27,-126,11],
        [s*107,-15,-126,7],[s*123,-9,-124,.1]],{steps:20})
    }
  }
  if(id===3){
    sweatband(accent,0xff75b1,33);
    motion.position.set(0,.084,-.057);
    for(const s of [-1,1]){
      const cx=144*s;
      // Rounded masses use a rippled continuous surface. Broken corkscrew
      // silhouettes and a few raised ringlets replace the usual cluster of balls.
      function curlPoint(a,b,extra=0){
        const x=cos(a)*cos(b),y=sin(b),z=sin(a)*cos(b);
        const f=1+.088*sin(9*x+2*z)*cos(14*y+z)+.093*sin(18*z+2*y)*cos(17*x+1.6*y)
          +.05*cos(22*y+15*x)*sin(11*z-19*x)+extra;
        return [cx+105*x*f,115*y*f-11,102*z*f-18]
      }
      ball(motion,black,s*92,6,-14,65,58,51,12);
      surface(motion,0x211423,34,19,(u,v)=>{
        const a=tau*(1-u),b=(v-.5)*3.11;
        const p=curlPoint(a,b);
        return [...p,u,v,.53+.4*v+.39*abs(sin(a*17+b*9))]
      });
      const tints=[0x160f1e,0x472335,0x251729,0x352030];
      for(let j=0;j<20;j++){
        const a=j*2.39+pi,b=Math.asin((j-9.5)/10),path=[];
        for(let i=0;i<14;i++){
          const v=i/13,h=v*3*pi;
          path.push([...curlPoint(a+.094*cos(h)+.35*v,b+.097*sin(h)+.12*v,.05*sin(v*pi)),7*(1-v)+1.4])
        }
        sweep(motion,tints[j%4],path,{sides:5,steps:13})
      }
      for(let j=0;j<10;j++){
        const b=(j-4)*.303,a=s===1?0:pi,path=[];
        for(let i=0;i<13;i++){
          const v=i/12,h=v*4*pi;
          path.push([...curlPoint(a+.087*cos(h),b+.071*sin(h),v*.18),5.5*(1-v)+.65])
        }
        sweep(motion,tints[(j+1)%4],path,{sides:4,steps:12})
      }
      sweep(head,black,[[s*93,24,49,6],[s*102,2,47,5],[s*92,-13,62,3],[s*104,-26,45,.4]],{steps:12})
    }
  }
  if(id===2){
    const dark=0x451867,light=0xb647eb;
    const paisley=painted(768,320,(ctx,w,h)=>{
      ctx.fillStyle='#7526a1';ctx.fillRect(0,0,w,h);
      ctx.strokeStyle='#e7b5ff';ctx.lineWidth=2;
      for(let j=0;j<4;j++)for(let i=-1;i<9;i++){
        ctx.save();ctx.translate(i*96+(j%2?34:-14),j*85+38);ctx.rotate(.72+j*.81);
        const motif=new Path2D('M -8 -34 C 2 -38 31 -21 19 13 C 10 41 -24 27 -21 5 Q -18 -9 3 -16 Q 9 -26 -8 -34 Z');
        ctx.fillStyle='#542073';ctx.fill(motif);ctx.stroke(motif);
        ctx.stroke(new Path2D('M -7 16 C -22 5 -6 -3 8 -11 C 22 -6 15 21 -3 16 C -9 14 -6 2 3 6'));
        ctx.fillStyle='#f0c4ff';
        for(let k=0;k<8;k++){
          const a=tau*k/8;ctx.beginPath();ctx.arc(39+6*cos(a),17+6*sin(a),1.9,0,tau);ctx.fill()
        }
        ctx.restore()
      }
      ctx.fillStyle='#472064';ctx.fillRect(0,h-19,w,19);ctx.fillStyle='#e9a1fc';ctx.fillRect(0,h-16,w,4)
    });
    function wrap(a,t){
      const base=44-35*(1-cos(a)),y=base+(188-base)*sin(t*pi/2);
      const [rx,rz,o]=section(.835*y);
      const pleat=sin(pi*t)*4*sin(a*7+t*6);
      return [(rx+11+pleat)*sin(a),y,o+(rz+14+pleat)*cos(a)]
    }
    surface(head,paisley,52,19,(u,v)=>wrap((u-.5)*tau,v));
    surface(head,dark,48,1,(u,v)=>{
      const [x,y,z]=wrap(u*tau,0);
      return [x*(.96+.05*v),y-3+4*v,z*(.96+.05*v)]
    });
    for(const s of [-1,1]){
      const points=[[s*112,14,24,1],[s*123,20,-28,3.8],[s*111,16,-87,4],[s*67,0,-133,5],[0,-9,-158,3]];
      sweep(head,dark,points);
      sweep(head,light,points.map(([x,y,z,r])=>[x,y+5,z,r*.73]))
    }
    ball(head,0x772695,0,-12,-155,34,32,28,12);
    motion.position.set(0,-.013,-.156);
    for(const s of [-1,1]){
      const tail=s<0?[[0,0,0,10,14],[-39,4,-35,7,23],[-108,-23,-58,6,26],[-158,-73,-69,5,16],[-200,-84,-70,1,1]]:
        [[6,0,0,8,16],[49,-33,-32,7,24],[67,-91,-51,6,27],[62,-131,-62,5,12],[88,-165,-71,1,1]];
      sweep(motion,0x8c27ba,tail,{sides:8,steps:14});
      sweep(motion,dark,tail.map(([x,y,z,r])=>[x,y,z-r,2]),{steps:14});
      sweep(motion,light,tail.map(([x,y,z,r])=>[x,y-4,z+r,2]),{steps:14})
    }
  }
  if(id===4){
    const lime=accent,coal=0x121929;
    // Layered asymmetrical quiffs, dark roots and lighter blade edges.
    ball(head,0xeccba2,0,96,-33,105,87,127,18);
    const ivory=[0xffe6be,0xfff0ce,0xe6be94,0xfff9df,0xe9c9a7];
    for(let row=0;row<3;row++){
      const n=[19,16,12][row];
      for(let j=0;j<n;j++){
        const a=tau*(j+.34*row)/n,x=sin(a),z=cos(a),back=smooth((.66-z)/1.62);
        const length=43+random()*40,dy=19+random()*29;
        const radius=[94,87,44][row];
        const h=[62-back*94,88-back*54,123][row]+random()*18;
        const side=20+random()*26;
        const path=[
          [(radius-17)*x,h-12,(radius-17)*z-19,25,30],
          [(radius+22)*x-9*z,h+14,(radius+22)*z-15,31,34],
          [(radius+length*.68)*x-side*.68*z,h+dy*.73+row*11,(radius+length*.68)*z-25,14,16],
          [(radius+length)*x-side*z,h+dy+row*17,(radius+length)*z-45,.3,.3]
        ];
        sweep(head,ivory[(row+j)%ivory.length],path,{sides:6,steps:6,streak:.28})
      }
    }
    for(const s of [-1,1]){
      const lock=[[s*9,99,111,12],[s*52,115,117,15],[s*91,72,93,13],[s*104,18,65,.4]];
      sweep(head,0xfff3d9,lock,{sides:6,steps:10})
    }
    const mirror=painted(512,128,(ctx,w,h)=>{
      const g=ctx.createLinearGradient(0,0,0,h);
      g.addColorStop(0,'#46882b');g.addColorStop(.24,'#c7ff00');g.addColorStop(.58,'#ebff1b');
      g.addColorStop(.7,'#8dc400');g.addColorStop(1,'#476719');ctx.fillStyle=g;ctx.fillRect(0,0,w,h);
      ctx.fillStyle='#334614';
      for(let j=0;j<20;j++){
        const y=random()*13;ctx.fillRect(random()*w,92-y,7+random()*27,y+4)
      }
      for(const x of [49,123,340,442]){
        ctx.save();ctx.translate(x,91);ctx.scale(x%2===0?-1:1,1);
        ctx.fill(new Path2D('M 0 0 L 7 -36 L 10 -36 L 6 0 Z'));
        ctx.translate(8,-36);
        for(let i=0;i<8;i++){
          ctx.rotate(Math.PI*.25);
          ctx.fill(new Path2D('M 0 0 Q 13 -9 24 6 Q 11 -1 0 4 Z'))
        }
        ctx.restore()
      }
      ctx.fillStyle='#fcffb489';ctx.transform(1,0,-.55,1,0,0);
      for(const x of [109,121,193,371,453])ctx.fillRect(x,0,x===109?7:19,h)
    },{roughness:.27,metalness:.12,emissive:0x203600});
    function lens(x,t,shell){
      const X=abs(x),a=x*1.25;
      const bottom=-36+32*(1-smooth((X-.04)/.21))+10*X*X;
      const top=30+9*sin(X*pi)-23*X**3;
      return [(126+shell)*sin(a),bottom+(top-bottom)*t,(155+shell)*cos(a)]
    }
    surface(head,coal,52,5,(u,v)=>lens(2*u-1,v,-1));
    surface(head,lime,52,4,(u,v)=>lens((2*u-1)*.98,.038+.924*v,0));
    surface(head,mirror,52,5,(u,v)=>lens((2*u-1)*.938,.099+.804*v,1.3));
    for(const s of [-1,1]){
      const arm=[[s*116,-5,57,4,16],[s*119,4,31,5,13],[s*118,12,1,4,7],[s*113,4,-33,3,4]];
      sweep(head,coal,arm,{normal:V(1,0,0)});
      sweep(head,lime,arm.map(([x,y,z])=>[x+s*4,y,z,1.9]))
    }
  }
  if(id===5){
    const blue=0x1851d0,seamBlue=0x102e76,trimBlue=0x307dff;
    function cap(a,t,k=0){
      const theta=Math.acos(cos(a)),cut=43*sqrt(max(0,1-(theta/.53)**2));
      const base=22+19*cos(a)+cut;
      const y=base+(189-base)*sin(t*pi/2),n=sin(t*pi/2);
      const f=1-.042*n-.95*(1-sqrt(max(0,1-n**3)));
      return [(128*f+k)*sin(a),y,-15+(155*f+k)*cos(a)]
    }
    surface(head,blue,60,14,(u,v)=>[...cap(u*tau,v),u,v,.88+.1*cos(tau*6*u)]);
    for(let i=0;i<6;i++){
      const a=i*pi/3,points=[];
      for(let j=0;j<=8;j++)points.push(cap(a,j/8,1));
      sweep(head,seamBlue,points,{sides:5,steps:11,radius:1.75});
      const [x,y,z]=cap(a+pi/6,.39,.2);
      const hole=ball(head,0x0d152f,x,y,z,4.7,4.7,2.1,7);hole.rotation.y=a+pi/6
    }
    ball(head,seamBlue,0,188,-15,14,6,14,12);
    surface(head,seamBlue,60,1,(u,v)=>cap(u*tau,.018*v,1.3));
    surface(head,seamBlue,60,1,(u,v)=>cap(u*tau,0,-13+13*v));
    surface(head,trimBlue,22,1,(u,v)=>{
      const a=(u-.5)*1.25;return [132*sin(a),39+22*v,-14+157*cos(a)]
    },false);
    for(let k=-3;k<=3;k++){
      const a=k*.119;
      ball(head,ink,133*sin(a),50,-14+158*cos(a),3.7,3.8,2,8)
    }
    for(const s of [-1,1]){
      const a=.5*s;
      seam(head,blue,6.1,[132*sin(a),38,-15+161*cos(a)],[132*sin(a),63,-15+161*cos(a)])
    }
    // Backward bill with a dark underside and double sewn edge.
    const bill=(a,t,h=0)=>{
      const x=sin(a)*118*(1+.07*t);
      return [x,20-46*t-14*(x/118)**2+h,-15-(151+101*t)*cos(a)]
    };
    surface(head,blue,30,6,(u,v)=>bill((u-.5)*2.19,v),false);
    surface(head,ink,30,6,(u,v)=>bill((.5-u)*2.19,v,-8),false);
    surface(head,seamBlue,30,1,(u,v)=>bill((.5-u)*2.19,1,-8+8*v),false);
    for(let j=0;j<2;j++)surface(head,trimBlue,30,1,(u,v)=>bill((u-.5)*2.19,.84+j*.075+v*.02,.6),false);
    for(const s of [-1,1])surface(head,seamBlue,6,1,(u,v)=>bill(1.095*s,s>0?u:1-u,-8+8*v),false);
    for(let i=0;i<3;i++){
      const x=-17+i*13;
      seam(head,0xc0e2ff,4.4,[x,42,-168],[x+10,60,-166])
    }
  }
  bake(motion);bake(head);
  const phase=id*.81;
  let trail=0;
  return function animateFace(t=0,dt=0,speed=0,jump=0,stun=0){
    const time=t+phase;
    if(eyes){
      const blink=smooth(1-abs((time+.6)%3.83-.11)/.081);
      eyes.scale.y=max(.095,(1-.9*blink)*(1-.32*stun));eyes.position.z=blink*.0015
    }
    trail+=(speed- trail)*(1-exp(-min(.06,dt)*12));
    motion.rotation.set(.019*sin(2.4*time)+.078*trail*sin(11*t+phase)-.156*jump,
      .018*sin(time*2.7)+.043*trail*cos(t*6),.013*sin(time*3.1)+.056*trail*sin(t*7))
  }
};
