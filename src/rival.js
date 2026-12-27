// Coastline #7. Positions are in metres. All pose input is relative to the athlete.
window.createRival=function(away=false){
  const T=THREE, v=(x=0,y=0,z=0)=>new T.Vector3(x,y,z), pi=Math.PI;
  const {sin,cos,sqrt,max,min,abs}=Math, clamp=x=>max(0,min(1,x)), smooth=x=>(x=clamp(x),x*x*(3-2*x));
  const skin=0xa8583f, flush=0x90412e, lip=0x6a2c28, shade=0x77382c,
    navy=0x211c4b, ink=0x121331, indigo=0x5447c5, lime=0xd6fc3b,
    hair=0x191326, white=0xfff9f2, gold=0xffb52a;
  const group=(parent,x=0,y=0,z=0)=>{let g=new T.Group();g.position.set(x,y,z);parent?.add(g);return g};
  const root=group(), body=group(root), head=group(body);
  const solid=new T.MeshStandardMaterial({vertexColors:true,roughness:.72});
  const geo=(p,g,c,x=0,y=0,z=0)=>{
    let m=new T.Mesh(g,c.isMaterial?c:solid);m.position.set(x,y,z);p.add(m);
    if(!c.isMaterial){
      const n=g.attributes.position.count, a=new Float32Array(3*n), rgb=new T.Color(c);
      for(let i=0;i<3*n;i+=3)rgb.toArray(a,i);
      g.setAttribute('color',new T.BufferAttribute(a,3))
    }
    m.castShadow=true;return m
  };
  function bake(p){
    // One static draw per moving bone, including jewellery and shoe details.
    const all=[];
    for(const m of p.children.slice()){
      if(m.material!==solid)continue;
      m.updateMatrix();let g=m.geometry;
      if(g.index){g=g.toNonIndexed();m.geometry.dispose()}
      all.push(g.applyMatrix4(m.matrix));p.remove(m);
    }
    if(!all.length)return;
    const m=new T.Mesh(T.mergeGeometries(all),solid);m.castShadow=true;p.add(m);
    for(const g of all)g.dispose();
  }
  function oval(p,c,x,y,z,w,h,d,n=12){
    const m=geo(p,new T.SphereGeometry(1,n,Math.ceil(n*.7)),c,x,y,z);
    m.scale.set(w,h,d);return m
  }
  function line(p,c,r,...points){
    return geo(p,new T.TubeGeometry(new T.CatmullRomCurve3(points.map(q=>v(...q))),points.length*2,r,6,false),c)
  }
  // Elliptical sections [height,width,depth,forward offset,lateral offset].
  function shape(p,c,rows,n=24){
    const pos=[],uv=[],idx=[],bottom=rows[0][0],height=rows.at(-1)[0]-bottom;
    rows.forEach(([y,w,d=w,z=0,x=0],j)=>{
      for(let i=0;i<=n;i++){
        let angle=(i*2/n-1)*pi, a=j*(n+1)+i;
        pos.push(x+sin(angle)*w,y,z+cos(angle)*d);uv.push(i/n,(y-bottom)/height);
        if(i<n&&j)idx.push(a-n-1,a-n,a,a-n,a+1,a)
      }
    });
    let g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();
    return geo(p,g,c)
  }
  // Jersey print wraps around the actual cut of the fabric.
  const canvas=document.createElement('canvas');canvas.width=1536;canvas.height=768;
  const ctx=canvas.getContext('2d'), grad=ctx.createLinearGradient(0,0,0,768);
  grad.addColorStop(0,away?'#ff6838':'#38327f');grad.addColorStop(.58,away?'#ba3225':'#292458');grad.addColorStop(1,away?'#671b24':'#181832');
  ctx.fillStyle=grad;ctx.fillRect(0,0,1536,768);
  for(let i=0;i<1536;i+=6)for(let y=0;y<768;y+=6){
    ctx.fillStyle='rgba(0,0,0,.24)';ctx.fillRect(i+(y%12)/2,y,2,3)
  }
  for(const x of [384,1152]){
    ctx.save();ctx.translate(x,0);ctx.fillStyle='#594ada';ctx.fillRect(-90,0,180,768);
    ctx.fillStyle='#d5fe36';ctx.fillRect(-7,0,14,768);
    for(let i=-1;i<=1;i+=2){
      ctx.fillStyle='#3d3397';ctx.fillRect(95*i,0,i*17,768);
      for(let j=0;j<14;j++){ctx.fillStyle='#292458';ctx.beginPath();ctx.moveTo(i*90,310+j*33);ctx.lineTo(i*90,350+j*33);ctx.lineTo(i*12,285+j*33);ctx.fill()}
    }
    ctx.restore()
  }
  ctx.textAlign='center';ctx.lineJoin='round';
  for(let x of [0,768,1536]){
    ctx.save();let front=x===768;ctx.translate(x,front?286:204);ctx.transform(1,-.078,-.075,1,0,0);
    ctx.font=front?'italic 1000 87px Arial Black, Arial':'900 65px Arial';
    ctx.fillStyle='#fff9f3';ctx.fillText(front?'COAST':'KAI',0,0,350);
    ctx.font='1000 '+(front?260:347)+'px Arial Black, Arial';
    ctx.strokeStyle='#dafe39';ctx.lineWidth=16;ctx.strokeText('7',0,front?232:316);
    ctx.strokeStyle='#201943';ctx.lineWidth=10;ctx.strokeText('7',0,front?232:316);
    ctx.fillText('7',0,front?232:316);ctx.restore()
  }
  ctx.fillStyle='#dafe39';ctx.fillRect(641,129,48,9);ctx.fillRect(640,143,28,8);
  ctx.fillStyle='#fff';ctx.fillRect(872,124,22,32);ctx.fillStyle='#513ccb';ctx.fillRect(872,124,11,32);
  const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
  shape(body,new T.MeshStandardMaterial({map:tex,roughness:.9}),[
    [-.055,.16,.12],[.024,.185,.127],[.073,.185,.126,.008],[.089,.168,.113],
    [.119,.174,.127],[.15,.16,.107],[.265,.17,.121],[.384,.203,.137],
    [.46,.217,.151],[.527,.213,.137],[.576,.185,.116],[.609,.118,.098],[.62,.08,.07]
  ],48);
  shape(body,skin,[[.54,.122,.098],[.607,.084,.085],[.72,.071,.074],[.757,.064,.061]]);
  for(let s of [-1,1]){
    let neck=[[0,.507,.142],[s*.076,.562,.12],[s*.107,.604,.059],[s*.1,.615,-.03],[s*.07,.602,-.089],[0,.594,-.108]];
    line(body,lime,.009,...neck);line(body,white,.004,...neck.map(([x,y,z])=>[x*1.1,y-.013,z*1.043]));
    oval(body,skin,s*.206,.507,0,.09,.093,.1,18);
    const hem=[[s*.163,.327,.055],[s*.18,.443,.105],[s*.17,.56,.083],[s*.171,.588,0],[s*.17,.56,-.083],[s*.18,.443,-.105],[s*.163,.327,-.055]];
    line(body,indigo,.017,...hem);line(body,white,.006,...hem.map(([x,y,z])=>[x,y+.012,z*1.11]))
  }
  shape(body,ink,[[-.128,.162,.116],[-.046,.215,.149],[.048,.203,.139],[.068,.183,.124]]);
  shape(body,indigo,[[.04,.201,.137],[.068,.184,.128]]);
  for(let s of [-1,1])line(body,white,.003,[0,.056,.134],[s*.017,.023,.15],[s*.019,-.034,.151]);
  bake(body);
  // Face with tapered jaw, inset temple, brow ridge, tapered nose, and undercut.
  shape(head,skin,[[-.14,.026,.045,.059],[-.134,.05,.069,.038],[-.109,.079,.087,.019],
    [-.063,.104,.112,.002],[-.029,.11,.119],[.007,.106,.12],[.038,.111,.124],[.086,.11,.122],[.125,.089,.092],[.149,.021,.022]],32);
  shape(head,skin,[[-.056,.009,.009,.121],[-.046,.021,.017,.127],[-.036,.016,.018,.131],[.019,.009,.009,.116]],14);
  for(let s of [-1,1]){
    oval(head,flush,s*.014,-.047,.128,.012,.008,.01);
    oval(head,shade,s*.013,-.051,.138,.006,.003,.003);
    oval(head,skin,s*.107,-.025,-.002,.021,.039,.022).rotation.z=-s*.18;
    oval(head,flush,s*.121,-.023,.008,.009,.022,.012);
    oval(head,gold,s*.12,-.052,.012,.0095,.0095,.0095);
    oval(head,white,s*.119,-.05,.019,.005,.005,.005);
    const eye=oval(head,white,s*.043,-.004,.109,.029,.012,.009,20);
    eye.rotation.y=.39*s;eye.rotation.x=.05;eye.rotation.z=.12*s;
    oval(head,0x2d1820,s*.043,-.004,.116,.011,.011,.004,16).rotation.y=.34*s;
    oval(head,white,s*.043-.003,-.002,.12,.0027,.0027,.0027,8);
    line(head,hair,.0034,[s*.016,-.001,.12],[s*.042,.006,.116],[s*.072,.003,.09]);
    line(head,hair,.008,[s*.012,.013,.121],[s*.045,.026,.115],[s*.065,.028,.101],[s*.083,.02,.08]);
    line(head,flush,.002,[s*.042,-.021,.111],[s*.057,-.02,.105],[s*.07,-.016,.093]);
    oval(head,hair,s*.099,.018,-.012,.014,.046,.059);
  }
  oval(head,0xc26c53,0,-.088,.114,.023,.006,.004);
  line(head,lip,.0036,[-.034,-.078,.104],[-.019,-.077,.113],[0,-.078,.116],[.018,-.078,.113],[.032,-.076,.105]);
  oval(head,hair,0,.064,-.048,.119,.119,.104,24);
  shape(head,lime,[[.039,.111,.125],[.045,.116,.13],[.089,.118,.136],[.096,.113,.13]],40);
  for(let i=0;i<3;i++)line(head,ink,.0042,[-.021+i*.013,.057,.131],[-.007+i*.013,.079,.134]);
  // Hand-shaped twists with a fixed seed so his haircut never changes.
  let seed=8231;const rand=()=>((seed=seed*16807%2147483647)/2147483647);
  for(let j=0;j<3;j++){
    const count=[17,12,6][j];
    for(let i=0;i<count;i++){
      const a=i*pi*2/count+j*.4, r=.111-j*.04;
      const x=r*sin(a),z=r*cos(a),y=.107+j*.036+rand()*.019;
      let c=[hair,0x281a33,0x241530,0x171323][i%4];
      oval(head,c,x,y,z,.034,.052,.034,10).rotation.z=-sin(a)*.5;
      for(let k=0;k<3;k++){
        let f=.013*k;
        oval(head,c,x+sin(a)*f+.01,y+.012*k,z+cos(a)*f,.023,.027,.023,8)
      }
      if(i%5===1&&!j) oval(head,0x614152,x+sin(a)*.029+.01,y+.035,z+cos(a)*.029,.018,.016,.018,8);
    }
  }
  bake(head);
  const bones=[];
  for(const s of [-1,1]){
    const thigh=group(root), calf=group(root), foot=group(root), arm=group(root), fore=group(root), palm=group(root);
    bones.push({s,thigh,calf,foot,arm,fore,palm});
    // Each limb profile uses a normalized longitudinal coordinate. Only that axis
    // of the bone is scaled during IK, so muscle volume stays consistent.
    shape(thigh,s===1?skin:ink,[[.25,.1,.104],[.54,.099,.106],[.76,.083,.086],[.91,.067,.067],[1,.062,.063]]);
    shape(thigh,navy,[[-.16,.071,.104],[-.08,.104,.139],[.14,.111,.145],[.41,.108,.133],[.58,.116,.135],[.625,.119,.133],[.626,.09,.092]]);
    shape(thigh,indigo,[[.53,.115,.137],[.618,.121,.136]]);
    shape(thigh,lime,[[.57,.118,.139],[.591,.12,.138]]);
    shape(thigh,white,[[.615,.121,.137],[.629,.12,.135]]);
    for(let d of [-1,1]){
      line(thigh,indigo,.017,[-s*.098,.034,d*.04],[-s*.105,.25,d*.04],[-s*.102,.415,d*.038],[-s*.111,.55,d*.025]);
      line(thigh,lime,.007,[-s*.107,.047,d*.026],[-s*.11,.25,d*.03],[-s*.108,.404,d*.028],[-s*.115,.56,d*.014])
    }
    for(let k=0;k<3;k++) line(thigh,s>0?white:lime,.006,[-s*(.041+k*.017),.348,.127-k*.013],[-s*(.066+k*.017),.432,.108-k*.017]);
    oval(calf,s===1?skin:ink,0,0,0,.065,.132,.068);
    shape(calf,s===1?skin:ink,[[0,.061,.063],[.15,.067,.071,-.004],[.26,.072,.077,-.012],[.4,.064,.071,-.014],[.72,.042,.044,-.01],[1,.039,.037]]);
    if(s===-1){
      shape(calf,navy,[[.01,.066,.071],[.094,.067,.072]]);
      shape(calf,indigo,[[.108,.068,.072],[.126,.069,.073]]);
    }
    shape(calf,white,[[.51,.062,.067,-.013],[.543,.062,.066,-.013],[.61,.055,.057,-.012],[.87,.043,.047],[1,.046,.048]]);
    shape(calf,navy,[[.56,.061,.064,-.012],[.594,.058,.06,-.012]]);
    shape(calf,indigo,[[.602,.057,.06,-.012],[.622,.055,.058,-.012]]);
    // Stacked rubber sole, split heel counter, toe box, tongue, lacing and side fins.
    shape(foot,ink,[[.001,.002,.003,.055],[.002,.058,.141,.055],[.013,.064,.151,.055],[.031,.066,.155,.055],[.036,.01,.02]]);
    shape(foot,white,[[.015,.064,.152,.055],[.025,.067,.159,.055],[.046,.067,.157,.055],[.059,.063,.149,.055]]);
    shape(foot,indigo,[[.046,.068,.157,.055],[.053,.066,.156,.055],[.079,.062,.146,.048],[.104,.057,.118,.027],[.145,.052,.072,-.002],[.157,.048,.062,-.002],[.158,.02,.031]]);
    oval(foot,navy,0,.078,.099,.058,.029,.097,18);
    oval(foot,navy,0,.127,.047,.044,.061,.039).rotation.x=-.57;
    oval(foot,lime,0,.154,.075,.026,.008,.009).rotation.x=-.51;
    for(let k=0;k<4;k++){
      let y=.143-k*.011,z=.085+.016*k;
      line(foot,white,.0046,[-.04,y-.009,z-.004],[0,y,z],[.04,y-.009,z+.004])
    }
    for(let a of [-1,1]){
      line(foot,lime,.008,[a*.044,.119,-.031],[a*.063,.054,.03],[a*.058,.075,.116]);
      line(foot,white,.005,[a*.056,.102,.018],[a*.064,.069,.045],[a*.063,.076,.073]);
      oval(foot,lime,a*.049,.035,-.028,.01,.012,.046);
    }
    line(foot,ink,.008,[0,.121,-.083],[0,.17,-.082],[0,.153,-.065]);
    // Shooting arm exposed, guide arm has a compression sleeve and wrist tape.
    const fabric=s===-1?skin:ink;
    oval(arm,skin,0,.113,0,.082,.268,.086);
    shape(arm,skin,[[.01,.079,.081],[.18,.083,.086],[.35,.074,.073],[.59,.07,.081,.006],[.75,.063,.07,.007],[.93,.048,.05],[1,.046,.048]]);
    if(s===1){
      shape(arm,ink,[[.44,.075,.082,.003],[.57,.072,.084,.006],[.76,.065,.074,.006],[.94,.05,.052],[1,.047,.049]]);
      shape(arm,indigo,[[.446,.076,.083,.003],[.534,.076,.086,.005]]);
      shape(arm,lime,[[.446,.077,.084,.003],[.474,.077,.085,.003]]);
    }
    oval(fore,fabric,0,0,0,.049,.156,.049);
    shape(fore,fabric,[[0,.046,.049],[.17,.054,.057],[.3,.056,.055],[.48,.049,.049],[.77,.035,.038],[1,.029,.03]],18);
    shape(fore,s===1?lime:white,[[.76,.038,.041],[.79,.04,.043],[.93,.036,.036],[.96,.032,.033]]);
    shape(fore,s===1?ink:indigo,[[.827,.04,.042],[.861,.039,.041]]);
    // Hand pivot is the wrist, palm faces -Y, fingers point +Z.
    oval(palm,skin,0,0,0,.031,.029,.034);
    oval(palm,skin,0,0,.055,.046,.024,.067);
    oval(palm,skin,-s*.035,-.003,.044,.022,.021,.036).rotation.y=-s*.55;
    line(palm,skin,.013,[-s*.029,0,.027],[-s*.054,-.008,.052],[-s*.066,-.019,.088]);
    oval(palm,skin,-s*.066,-.019,.088,.013,.013,.013,8);
    for(let k=0;k<4;k++){
      const len=[.086,.096,.088,.069][k],x=s*(k-1.5)*.021, r=.0108-.0004*k;
      line(palm,skin,r,[x,0,.082],[x*1.14,0,.104],[x*1.41,-.004,.095+len*.49],[x*1.69,-.025,.095+len]);
      oval(palm,skin,x*1.69,-.025,.095+len,r,r,r,8)
    }
    for(const bone of [thigh,calf,foot,arm,fore,palm])bake(bone)
  }
  const zaxis=v(0,0,1),yaxis=v(0,1,0),xaxis=v(1,0,0), tmp=v(), ex=v(), ey=v(), ez=v(), basis=new T.Matrix4();
  function link(bone,a,b){
    ey.subVectors(b,a);let length=ey.length();
    ey.multiplyScalar(1/max(.0001,length));
    ex.crossVectors(ey,abs(ey.z)>.993?yaxis:zaxis).normalize();ez.crossVectors(ex,ey);
    bone.position.copy(a);bone.quaternion.setFromRotationMatrix(basis.makeBasis(ex,ey,ez));bone.scale.y=length
  }
  // Pole vector two-bone IK. The ankle follows the court and the wrist follows
  // the ball. A small extension at full reach keeps the solver continuous.
  const forward=v(), joint=v();
  function chain(top,bottom,a,b,pole,l1,l2){
    forward.subVectors(b,a);const d=max(.00001,forward.length());forward.multiplyScalar(1/d);
    const along=min(d,(l1*l1-l2*l2+d*d)/(2*d)), height=sqrt(max(0,l1*l1-along*along));
    joint.copy(pole).addScaledVector(forward,-pole.dot(forward)).normalize().multiplyScalar(height);
    joint.add(a).addScaledVector(forward,along);link(top,a,joint);link(bottom,joint,b)
  }
  const ball=v(), caught=v(), grip=v(), hip=v(), ankle=v(), shoulder=v(), wrist=v(), pole=v(), gatherRot=new T.Quaternion(), tempRot=new T.Quaternion();
  let step=0;
  function pose({t=0,dt=0,speed=0,side=0,defend=false,dribble=.5,hand=-1,gather=0,release=0,jump=0,parry=0,raised=0,stun=0,dash=0,steal=0,slip=0,swipe=null}={}){
    speed=clamp(speed);side=min(1,max(-1,side));hand=min(1,max(-1,hand));dribble=clamp(dribble);
    const load=smooth(gather), follow=smooth(release), shoot=max(load,follow),
          lift=smooth(jump/.23), extended=max(lift,follow,load**3), crouch=1-extended,
          guard=defend?1:0, run=clamp(speed*(1-lift)), breath=sin(t*3.6), spread=guard*(1-shoot);
    step=(step+min(.06,dt)*(8+6*run)*run)%(pi*2);
    const swing=sin(step), push=cos(step), stride=abs(swing)*run, cut=side*run;
    let rise=.944-.074*crouch-.045*spread-.044*run-.046*dash-.032*steal+.039*stride+.006*breath;
    rise+=jump+.04*extended-.061*sin(shoot*pi);
    const lean=(.15+.136*spread+.15*run+.13*dash+.142*steal-.11*parry-.23*stun)*crouch;
    body.position.set(cut*.062+.009*sin(t*3.2),rise,-.103*crouch);
    body.rotation.set(lean,.138*run*swing-.13*hand*(1-guard)*(1-shoot),-.134*cut-.11*stun+.02*sin(t*2.7),'ZXY');
    // A crossed defender plants one heel and buckles at the opposite knee.
    const stagger=slip*crouch;
    body.position.x+=.162*stagger;
    body.position.y-=.244*abs(stagger);
    body.position.z-=.178*abs(stagger);
    body.rotation.z-=.32*stagger;body.rotation.y+=.36*stagger;
    body.rotation.x-=.22*abs(stagger);
    head.position.set(0,.747,.018);head.rotation.set(-lean-.045-.15*shoot+.085*stun,-body.rotation.y,-body.rotation.z*.72);
    // Keep the crossover in front of the thighs and arc the pickup away from the face.
    const bx=body.position.x, center=1-hand*hand;
    ball.set(.489*hand+bx,.12+(.904+.29*(rise-.87))*dribble,.365+.236*center+.067*run+.022*(1-dribble)+.09*(1-dribble)*run);
    caught.set(bx-.07, rise+.247+.945*shoot, .413+.133*sin(pi*shoot)-.123*shoot);
    ball.lerp(caught,smooth(shoot*3.9));
    if(follow>0)ball.y+=.19*follow;
    for(const {s,thigh,calf,foot,arm,fore,palm} of bones){
      const phase=s*swing, high=max(0,push*s)*run;
      const width=.162+(.077+.114*spread+.047*parry)*crouch;
      const toeX=s*(width+.023*stun)+cut*phase*.168+.19*min(0,s*stagger)*-s;
      const toeZ=s*.066+phase*run*(.291-.172*abs(side))-.117*lift-.29*s*stagger;
      const toeY=jump+.118*high+.036*(s>0?1:0)*lift;
      foot.position.set(toeX,toeY,toeZ);foot.rotation.set(.41*lift+.236*high,s*(.16+.19*spread)-.14*cut,0,'YXZ');
      ankle.set(0,.11,0).applyQuaternion(foot.quaternion).add(foot.position);
      hip.set(.111*s,0,0).applyQuaternion(body.quaternion).add(body.position);
      chain(thigh,calf,hip,ankle,pole.set(s*(.19+.23*spread),0,1),.447,.444);
      shoulder.set(.213*s,.51,0).applyQuaternion(body.quaternion).add(body.position);
      const y=shoulder.y;
      if(defend){
        const challenge=max(steal,parry), up=clamp(raised+lift+parry*.46+steal*.04);
        wrist.set(bx+s*(.747-.236*challenge-.173*lift-.11*stun),
          y-.205+.06*s+.045*s*breath+.714*up+.111*challenge-.326*stun,
          .263+.102*run*s*swing+.277*challenge+.05*lift-.38*stun);
        if(steal>.001&&s<0)wrist.lerp(tmp.set(bx-.196,y-.082,.636),steal);
        palm.rotation.set(-.98-.391*up+.807*steal,.527*s,-s*(.772-.707*up),'ZXY');
        wrist.y-=.34*s*stagger+.14*abs(stagger);
        if(swipe&&s===swipe.side){
          const {hit,weight,down}=swipe;
          wrist.lerp(tmp.set(hit.x+s*.027-s*.36*down,hit.y-.09-.56*down,hit.z-.153+.17*down),weight);
          tempRot.setFromAxisAngle(xaxis,-1.25+1.57*down);
          palm.quaternion.slerp(tempRot,weight);
        }
      }else{
        const carrier=smooth((s*hand+.78)/1.56);
        wrist.set(bx+s*(.528+.09*run),y-.228+.11*s*swing*run,.368+.057*run);
        palm.rotation.set(-.303,-s*.2,-s*.858);
        tempRot.setFromAxisAngle(xaxis,-.27-.4*(1-dribble));
        palm.quaternion.slerp(tempRot,carrier);
        // Right hand under the ball. The guide hand peels away at release.
        gatherRot.setFromAxisAngle(yaxis,s===-1?.32:-1.39)
          .multiply(tempRot.setFromAxisAngle(xaxis,s===-1?-1.35-.994*shoot:-1.457));
        const take=smooth(shoot*3.5);
        palm.quaternion.slerp(gatherRot,take);
        // Interpolate the orientation first, then recover the contact point.
        // Interpolating two wrist positions would trace a chord inside the ball.
        grip.set(0,.1415,-.099).applyQuaternion(palm.quaternion).add(ball);
        grip.y=max(y-.512,grip.y);grip.x+=s*.025*(1-dribble)*(1-take);
        wrist.lerp(grip,carrier+(1-carrier)*take);
        if(follow>0){
          wrist.lerp(tmp.set(bx+s*(s===-1?.099:.29),rise+(s===-1?1.088:.972),.294),follow);
          tempRot.setFromAxisAngle(xaxis,s===-1?.564:-.996);
          palm.quaternion.slerp(tempRot,follow);
        }
      }
      // Recoil after losing possession. The hands no longer track a phantom ball.
      if(!defend&&stun>0){
        wrist.lerp(tmp.set(bx+s*.61,y-.32+.15*s,.41),stun);
        tempRot.setFromAxisAngle(xaxis,-.28);
        palm.quaternion.slerp(tempRot,stun)
      }
      // Clamp only unreachable poses. This keeps quick direction changes from
      // stretching a limb across the model during the crossover.
      tmp.subVectors(wrist,shoulder);
      if(tmp.lengthSq()>.654**2)wrist.copy(shoulder).add(tmp.setLength(.654));
      if(!defend && !follow && !stun && wrist.distanceToSquared(ball)<.076){
        // Keep the sphere outside the palm's contact plane during a crossover.
        tmp.copy(yaxis).applyQuaternion(palm.quaternion);
        const clearance=wrist.dot(tmp)-ball.dot(tmp);
        const margin=.1415+.017*(1-shoot)*(1-abs(hand));
        if(clearance<margin&&clearance>.072)wrist.addScaledVector(tmp,(margin-clearance)*smooth((clearance-.072)/.026));
      }
      palm.position.copy(wrist);
      pole.set(s*(.55-.341*shoot),-1,-.737+.52*shoot);
      chain(arm,fore,shoulder,wrist,pole,.336,.309)
    }
    return ball
  }
  pose();return {root,pose}
};
