// First-person rig. Each finger is lofted twice using the same profile: its closed
// arc follows the leather and its relaxed shape takes over as contact breaks.
window.createHands = function createHands() {
  const T=THREE, root=new T.Group(), V=(...a)=>new T.Vector3(...a),
        PI=Math.PI, clamp=x=>Math.min(1,Math.max(0,x)), smooth=x=>(x=clamp(x),x*x*(3-2*x)),
        mix=(a,b,u)=>a+(b-a)*u;
  const skin=0xb76846, nail=0xe6a189, amber=0xff4c20, navy=0x19243c, ink=0x0b1124,
        ice=0xe5f1ed, jade=0x48f8bb;
  const skinMat=new T.MeshStandardMaterial({vertexColors:true,roughness:.65});
  const clothMat=new T.MeshStandardMaterial({vertexColors:true,roughness:.89});
  // Profiles in millimetres. A common index buffer keeps finger tips, nail beds,
  // creases and the web of the hand together while the wrist rotates.
  const swatches=new WeakMap();
  function loft(build,material,morph=false) {
    const make=flat=>{
      let p=[],c=[],idx=[],inks=[],shading=[];
      function tube(rings,fn,N=24,flip=false) {
        const first=p.length/3;
        for(let i=0;i<rings.length;i++) {
          for(let j=0;j<N;j++) {
            const a=j*PI*2/N, [x,y,z,tint=skin,light=1]=fn(rings[i],Math.cos(a),Math.sin(a),i,a);
            p.push(x*.001,y*.001,z*.001);
            const col=new T.Color(tint).multiplyScalar(light);
            c.push(col.r,col.g,col.b);if(!flat){inks.push(tint);shading.push(light)}
            if(i) {
              const u=first+(i-1)*N+j,v=first+(i-1)*N+(j+1)%N;
              if(!flip) idx.push(u,u+N,v,v,u+N,v+N);
              else idx.push(u,v,u+N,v,v+N,u+N);
            }
          }
        }
      }
      build(tube,flat);
      const g=new T.BufferGeometry();
      g.setAttribute('position',new T.Float32BufferAttribute(p,3));
      g.setAttribute('color',new T.Float32BufferAttribute(c,3));
      g.setIndex(idx);
      if(!flat)swatches.set(g,{inks:Uint32Array.from(inks),shading:Float32Array.from(shading)});
      if(morph) {
        // Weld matching half-rings so the palm and knuckles share normals.
        const map=new Map(),vertex=[];
        for(let i=0;i<p.length;i+=3){
          const key=[p[i],p[i+1],p[i+2]].map(n=>Math.round(n*1e7)).join(',');
          if(!map.has(key))map.set(key,i/3);
          vertex.push(map.get(key));
        }
        g.setIndex(idx.map(i=>vertex[i]));
      }
      g.computeVertexNormals();
      return g;
    };
    const g=make(false);
    if(morph) {
      const o=make(true);
      for(const k of ['position','normal']) g.morphAttributes[k]=[o.attributes[k]];
    }
    return new T.Mesh(g,material);
  }
  function handSurface(tube,flat) {
    // Surface coordinates: horizontal offset, arclength along grip, elevation.
    function at(x,d,h,tint,shade=1) {
      if(flat) {
        const knuckle=Math.max(0,d-78),mid=Math.max(0,d-121),tip=Math.max(0,d-148);
        const curl=(.36+smooth((x+12)/72)*.75);
        return [x, h-23-1.6*Math.pow(x/40,2)-curl*(knuckle*.052+mid*.166+tip*.186),
          -d+curl*mid*.035, tint, shade];
      }
      const a=d/137,r=Math.sqrt(Math.max(0,121*121-x*x))+h;
      return [x,r*Math.cos(a)-145,-r*Math.sin(a),tint,shade];
    }
    const digits=[
      [-34,-55,89,80,12,-.14],[-10,-14,91,86,12,-.035],
      [14,27,88,81,12,.06],[36,57,79,71,10,.17],[-31,-87,15,84,14.4,-.79]];
    const gap=[84,90,91,85,73];
    // Closing a palm ring into four tangent circles gives a continuous skin
    // surface at each metacarpal, including a recessed valley between knuckles.
    const palm=[
      [-21,2,1,0,24],[-17,20,14,0,24],[-10,28,20,0,24],[0,32,23,0,24],[7,33,22,-1,24],
      [16,36,22,-3,24],[24,40,22,-5,24],[32,45,22,-7,23],[42,50,21,-9,22],
      [51,53,20,-8,21],[59,53,19,-6,20],[65,51,18,-3,19],[70,50,17,-2,18],
      [75,50,16,-1,17],[80,49,15,-1,16],[85,48,14,0,15],[90,47,13,0,14],[95,46,12,0,13]];
    tube(palm,([d,w,r,center,h],u,v,i,a)=>{
      const p=Math.abs(1-a/PI),j=Math.min(3,Math.floor(p*4+1e-6));
      const [x0,,d0,,rad]=digits[j],u2=Math.cos(PI*(p*4-j+1)),v2=Math.sign(v)*Math.sqrt(Math.max(0,1-u2*u2));
      const seam=smooth((d-63)/32),bend=smooth((d-12)/50);
      const baseX=center+w*mix(u,1-2*(1-p),bend*.54);
      const baseH=h+Math.sign(v)*r*Math.sqrt(Math.max(0,1-Math.pow(Math.abs((baseX-center)/w),2.65)));
      const groove=Math.pow(Math.abs(u2),3.7);
      const tendon=Math.exp(-Math.pow((baseX-x0*(.52+.48*bend))/3.2,2))*Math.sin(PI*clamp((d-4)/78));
      const knuckle=Math.exp(-Math.pow((d-75)/9,2))*(1-groove);
      const x=mix(baseX,x0+rad*u2,seam);
      const y=mix(baseH,14+v2*rad,seam)+Math.max(0,v)*(tendon*1.7+knuckle*2.7);
      const targetD=mix(d0,mix(gap[j],gap[j+1],(u2+1)*.5),groove);
      const along=mix(d,targetD+(d-95)*.74,seam)-Math.pow((p-.5)*2,2)*9*bend*(1-seam);
      const shade=1+.13*tendon+.095*knuckle-.16*groove*seam;
      return at(x,along,y,skin,shade);
    },96);
    const fingerRows=[
      [0,1],[.045,.995],[.115,.96],[.18,.92],[.26,.86],[.34,.83],
      [.39,.855],[.411,.89],[.425,.875],[.44,.9],[.456,.895],[.47,.86],[.485,.865],[.52,.83],
      [.59,.765],[.665,.73],[.695,.76],[.71,.78],[.725,.77],[.738,.75],[.749,.77],[.78,.76],
      [.81,.755],[.865,.77],[.91,.73],[.94,.665],[.967,.53],[.986,.37],[.996,.22],[1,.02]];
    for(let j=0;j<digits.length;j++){
      const [x0,x1,d0,len,r,roll]=digits[j],thumb=j===4;
      function arc(a,u,v,col,light){
        const x=mix(x0,x1,a)+(flat?(x1-x0)*a*.18:0)+(thumb?6*(1-smooth(a/.33)):0);
        const d=d0+len*a;
        const axis=thumb?-.66:Math.atan((x1-x0)/len);
        const height=(thumb?15:14)-a*4.3;
        const dx=u*Math.cos(roll)-v*Math.sin(roll),dy=u*Math.sin(roll)+v*Math.cos(roll);
        if(!thumb&&a===0){
          const q=u/r,g=Math.pow(Math.abs(q),3.7);
          return at(x0+u,mix(d0,mix(gap[j],gap[j+1],(q+1)*.5),g),14+v,col,1-.16*g);
        }
        const blend=thumb?1:smooth(a/.22);
        const lateral=mix(u,dx*Math.cos(axis),blend);
        const raised=mix(v,dy,blend);
        return at(x+lateral,d-dx*Math.sin(axis)*blend,height+raised,col,light);
      }
      tube(fingerRows,([a,f],u,v)=>{
        const crease=(a===.425||a===.47||a===.738)&&v>.3;
        const highlight=a>.38&&a<.52||a>.695&&a<.78;
        const light=1+.045*v+(a>.78?.05:0)+(highlight?.056:0)-(crease?.23:0);
        const taper=thumb?.38+.62*smooth(a/.23):1;
        return arc(a,u*r*f*taper,v*r*f*taper,skin,light);
      });
      // Nail plate follows the fingertip cross-section. Rolled cuticles and
      // the narrow free edge use separate colour bands.
      const cap=[[.783,.02,.75],[.794,.29,.76],[.81,.44,.755],[.84,.51,.765],[.88,.525,.76],
        [.91,.52,.73],[.936,.475,.68],[.946,.43,.65],[.954,.35,.61],[.961,.21,.56],[.965,.01,.54]];
      tube(cap,([a,k,h],u,v)=>{
        const arcHeight=Math.sqrt(Math.max(.005,h*h-k*k*u*u));
        const color=a>.946?0xf4cbb2:a<.81?0xc28268:nail;
        return arc(a,r*u*k,r*(arcHeight+.025+.05*v),color,.92-.09*u*u+.035*v);
      },20);
    }
  }
  function sleeve(right) {
    return loft(tube=>{
      const profile=(rows,tint,sides=36)=>tube(rows,([z,w,h,c],u,v,i,a)=>{
        const rim=.94+.055*Math.sin(a*4+.9+z*.014);
        const muscle=tint===skin?smooth((z-42)/150)*smooth((315-z)/85):0;
        const belly=muscle*(Math.cos(3*a+z*.009)*1.8-Math.sin(a)*2.1);
        return [u*(w+belly),v*(h+belly*.86),z,typeof tint==='function'?tint(a):c||tint,rim*(1+v*.07+belly*.025)];
      },sides,true);
      // Ulnar/radial bulges and the gradual taper back to the elbow.
      profile([[-22,1,1],[-18,19,14],[-10,27,21],[0,32,24],[8,33,24],[16,34,25],[40,36,28],
        [66,38,31],[100,41,34],[140,46,38],[185,51,43],[225,53,47],
        [245,52,47],[263,50,46],[278,48,45],[293,46,44],[309,46,43],[326,47,44],
        [343,49,46],[359,51,48],[411,55,52],[501,65,57],[586,71,61],[734,76,71]],
        right?(a=>Math.cos(a*2-.55)>.65?0x263552:navy):skin,40);
      const band=(z,w,h,b,col)=>profile([[z-1,w-2,h-2],[z,w+1,h+1],[z+b*.16,w+2,h+2],
        [z+b*.84,w+b*.065+2,h+b*.089+2],[z+b,w+b*.065+1,h+b*.089+1],[z+b+1,w,h]],col);
      band(12,35,27,39,right?ink:ice);
      band(15,37,29,3,right?jade:navy);
      band(46,39,32,3,right?ice:amber);
      // Angled woven-in bars on the cuff, repeated around its circumference.
      const rows=Array.from({length:15},(_,i)=>[20+i*1.76]);
      tube(rows,([z],u,v,i,a)=>{
        let d=(a+.008*z)*6/(PI*2);d-=Math.floor(d);
        const logo=d<.16||d>.235&&d<.39;
        return [u*(38.5+z*.064),v*(30.5+z*.085),z,logo?(right?jade:amber):(right?navy:ice),i%2?.87:1];
      },120,true);
      if(right) {
        band(56,38,31,9,amber);band(67,39,32,2,ink);
        band(90,41,35,2,0x354968);
        // Compression-panel bolt, repeated on the inside and outside of the arm.
        for(const a0 of [.57,3.71]){
          const marks=[[103,.06,.02],[129,-.03,.185],[155,-.15,.33],[160,.1,.56],[165,.35,.32],[198,.07,.17],[226,-.18,.01]];
          tube(marks,([z,angle,width],u,v)=>{
            const a=a0+angle+u*width;
            const w=z<140?41+(z-100)*.125:z<185?46+(z-140)/9:51+(z-185)/20;
            const h=z<140?34+(z-100)*.10:z<185?38+(z-140)/9:43+(z-185)*.1;
            return [Math.cos(a)*(w+1.15+.24*v),Math.sin(a)*(h+1.15+.24*v),z,jade,.96+.04*v];
          },20,true);
        }
      } else {
        band(56,38,31,8,navy);band(65,39,32,4,jade);
      }
    },clothMat);
  }
  // Bind the bottom rings to a second segment. The upper arm ends behind
  // the lens even on a cross-body swat or a 95° FOV. Only the elbow and
  // upper rings change; the wrist, embroidery and hand stay in local space.
  const axisZ=V(0,0,1),section=V(),sectionNormal=V(),hub=V(),upArm=V(),bendQ=new T.Quaternion(),rotateQ=new T.Quaternion();
  function bindArm(arm,s) {
    const {position,normal}=arm.geometry.attributes;
    const pos=position.array.slice(),nor=normal.array.slice();
    const first=12*40,last=24*40;
    position.setUsage(T.DynamicDrawUsage);normal.setUsage(T.DynamicDrawUsage);
    arm.frustumCulled=false;
    const toShoulder=V();
    return function bend(raise,swing){
      toShoulder.set(s*(.261+.031*swing),-.334+.134*raise,.119)
        .sub(arm.position).applyQuaternion(inv.copy(arm.quaternion).invert());
      // The short elbow fillet joins the two axes tangentially.
      upArm.copy(toShoulder);upArm.z-=.302;
      bendQ.setFromUnitVectors(axisZ,section.copy(upArm).normalize());
      for(let i=first;i<last;i+=40){
        const z=pos[i*3+2],a=clamp((z-.245)/.114),b=Math.max(0,z-.359)/.375;
        const along=.057*a*a+.375*b;
        hub.set(0,0,.245+.114*a-.057*a*a).addScaledVector(upArm,along/.432);
        rotateQ.identity().slerp(bendQ,smooth(a));
        for(let k=i*3;k<(i+40)*3;k+=3){
          section.set(pos[k],pos[k+1],0).applyQuaternion(rotateQ).add(hub).toArray(position.array,k);
          sectionNormal.fromArray(nor,k).applyQuaternion(rotateQ).toArray(normal.array,k);
        }
      }
      for(const attr of [position,normal]){
        attr.clearUpdateRanges();attr.addUpdateRange(first*3,(last-first)*3);attr.needsUpdate=true
      }
    }
  }
  let activeDye=-1;
  function setSkin(id) {
    const player=window.coastRoster?.[id];if(!player||id===activeDye)return;
    const tone=new T.Color(player.skin),light=0xffead5;
    const nailBed=tone.clone().lerp(new T.Color(0xffc7ad),.52).getHex();
    const dyes=new Map([[skin,player.skin],[0xc28268,tone.clone().lerp(new T.Color(0xdf957c),.46).getHex()],
      [nail,nailBed],[0xf4cbb2,light],[navy,player.sleeve],[ink,player.panel],[jade,player.trim],
      [ice,player.band],[amber,player.kit],[0x263552,new T.Color(player.sleeve).multiplyScalar(1.48).getHex()],
      [0x354968,player.trim]]);
    const color=new T.Color();
    for(const g of [base.geometry,arms[0].arm.geometry,arms[1].arm.geometry]){
      const {color:attr}=g.attributes,{inks,shading}=swatches.get(g);
      for(let i=0;i<inks.length;i++){
        color.setHex(dyes.get(inks[i])??inks[i]).multiplyScalar(shading[i]).toArray(attr.array,i*3)
      }
      attr.needsUpdate=true
    }
    activeDye=id
  }
  const base=loft(handSurface,skinMat,true);
  const arms=[-1,1].map(s=>{
    const hand=s<0?base:base.clone(),arm=sleeve(s>0);
    hand.scale.x=s;root.add(hand,arm);
    return {hand,arm,s,bend:bindArm(arm,s)};
  });
  const matrix=new T.Matrix4(),localBall=V(),inv=new T.Quaternion();
  // Use the two mesh shapes directly for the contact test. The centre of the
  // leather is moved to hand space, keeping the per-vertex work scalar.
  const closed=base.geometry.attributes.position.array;
  const opened=base.geometry.morphAttributes.position[0].array;
  function seatOnBall(wrist,q,s,k,center=ball) {
    localBall.copy(center).sub(wrist).applyQuaternion(inv.copy(q).invert());
    if(localBall.lengthSq()>.35*.35)return;
    const bx=localBall.x*s,by=localBall.y,bz=localBall.z;
    let lift=0;
    for(let i=0;i<closed.length;i+=3) {
      const x=mix(closed[i],opened[i],k)-bx,z=mix(closed[i+2],opened[i+2],k)-bz;
      const h2=.1211*.1211-x*x-z*z;
      if(h2<=0)continue;
      const y=mix(closed[i+1],opened[i+1],k)-by;
      if(y>=0||y*y<h2)lift=Math.max(lift,Math.sqrt(h2)-y);
    }
    if(lift>0)wrist.add(localBall.set(0,lift,0).applyQuaternion(q));
  }
  function frame(n,f) {
    const r=f.clone().cross(n).normalize();
    return new T.Quaternion().setFromRotationMatrix(matrix.makeBasis(r,n,r.clone().cross(n)));
  }
  const ball=V();
  function pose({t=0,dt=0,speed=0,side=0,defend=false,dribble=1,hand=1,gather=0,release=0,
     parry=0,dash=0,steal=0,block=0,flying=null,layup=null,progress=0,swipe=null,snatch=null,show=0,showSide=1}) {
    const g=layup?smooth(progress/.4):smooth(gather), follow=smooth(release*(layup?2.75:2.15)),fall=smooth((release-.49)*1.97);
    const bounce=clamp(dribble),breath=Math.sin(t*2.7)*.006,run=Math.sin(t*12)*.019*speed;
    ball.set(.328*hand-.03*side,-.17-(1-bounce)*1.15+breath-.025*speed,
             -.49+run-.085*dash-.08*(1-hand*hand));
    // Each finish has separate pickup, protection and extension phases.
    const style=layup?.style,lead=layup?.side||1,glide=style==='glide',
      high=style==='high',under=style==='low',flick=style==='finger',
      rise=smooth((progress-(glide?.37:.25))/(glide?.63:.75)),
      catchBall=smooth(progress/(glide?.31:.4)),
      transfer=glide?smooth((progress-.26)/.46):catchBall;
    if(style){
      let target;
      if(glide){
        const pass=Math.sin(transfer*PI);
        target=V(lead*(mix(-.235,.292,transfer)+.055*Math.sin(rise*PI)),
          -.104-.135*pass+.218*rise,-.505-.117*rise-.071*pass);
      }else if(high)target=V(lead*(.158+.067*rise),-.139+.268*rise,-.474-.125*rise);
      else if(flick)target=V(lead*(.228-.104*rise),-.207+.216*rise,-.51-.187*rise);
      else target=V(lead*(.26+.1*Math.sin(PI*rise)-.074*rise),-.295+.218*rise,-.488-.231*rise);
      ball.lerp(target,catchBall);
    }else{
      ball.lerp(V(.205,-.056,-.46),g);
      ball.y+=Math.sin(g*PI)*.033;
      // Single-hand hesitation. Keep the free palm well outside the ball's path.
      if(show)ball.lerp(V(showSide*.252,-.017,-.554),show*g);
    }
    if(snatch)ball.copy(snatch.center);

    for(const rig of arms) {
      const s=rig.s,right=s>0, dr=smooth((s*hand+.33)/1.33);
      const reach=(right?steal:steal*.22)*(1-Math.max(parry,block)), up=Math.max(block,parry*.87,reach*.52);
      const idle=V(s*(.29-.143*parry-.175*reach-.113*block)+side*.024,
        (defend?-.175:-.266)+breath+run*s+parry*.146+reach*.143+block*.35,-.405-run*s-.096*parry-.208*reach-.072*block);
      const wave=Math.sin(t*3.1+s)*.042;
      const idleN=V(.51*s+wave,.24-.54*up,.82).normalize();
      const idleF=V(-.21*s+.31*block*s+wave,.54+.4*up,-.81+.7*up).normalize();
      const n=V(.62*s,.55,.57).normalize(), f=V(-.75*s,.61,.09);
      n.lerp(right?V(.46,-.57,.685):V(-.83,-.365,.424),g).normalize();
      f.lerp(right?V(.22,.905,.365):V(.06,.91,-.43),g).normalize();
      if(show&&s===showSide){
        n.lerp(V(.71*s,.27,.65),show*g).normalize();
        f.lerp(V(-s*.36,.51,-.82),show*g).normalize()
      }
      // The scoring palm rotates beneath the leather; the other hand
      // shields it through the transfer, then fans out to balance the body.
      if(style){
        const main=s===lead;
        const carryWeight=glide?(main?transfer:1-transfer):(main?1:0);
        const guardN=V(.876*s,-.22,.43).normalize();
        const liftN=high?V(.34*s,-.49,.8):under?V(.14*s,-.974,.178):flick?V(.15*s,-.88,.45):V(.42*s,-.67,.63);
        const liftF=high?V(.05*s,.97,.22):under?V(-.22*s,.1,-.98):flick?V(-.14*s,.54,-.84):V(-.34*s,.84,-.35);
        n.lerp(guardN.lerp(liftN,carryWeight).normalize(),catchBall).normalize();
        f.lerp(V(.06*s,.91,-.43).lerp(liftF,carryWeight).normalize(),catchBall).normalize();
      }
      const wrist=ball.clone().addScaledVector(n,.145);
      const drop=Math.max(0,-.274-wrist.y)*(1-catchBall);
      wrist.y+=drop*.933;
      wrist.x+=s*.035*drop;
      const shield=style&&s!==lead?smooth((progress-(glide?.56:.4))/.34):0;
      if(shield)idle.lerp(V(.395*s,-.17-.09*rise,-.55),shield);
      const offHand=show&&s!==showSide?show:0;
      if(offHand)idle.lerp(V(s*.252,-.102,-.461),offHand*g);
      const touch=defend?0:mix(dr,1,g)*(1-shield)*(1-offHand);
      const q=frame(idleN,idleF).slerp(frame(n,f),touch);
      wrist.lerp(idle,1-touch);
      // Peel the guide hand away, leaving an open channel for the release.
      if(!defend&&!style&&!right) wrist.x-=.008*(1-show)*smooth((g-.78)/.22);
      if(!defend&&follow>0) {
        const shotHand=style?s===lead:right;
        const end=style?(shotHand?V(s*(glide?.13:under?.19:.106),under?.027:flick?.135:.191,-.61):V(s*.38,-.24,-.41)):right?V(.141,.122,-.516):V(-.187,.005,-.458);
        wrist.lerp(end,follow);
        const nq=shotHand?(under||flick?V(s*.24,-.76,.66):V(s*.42,.79,-.56)):V(s*.58,.26,.81);
        const fq=shotHand?(under||flick?V(-s*.16,.92,-.38):V(-s*.31,-.67,-.72)):V(-s*.09,.85,-.56);
        q.slerp(frame(nq.normalize(),fq),follow);
        wrist.lerp(idle,fall);
        q.slerp(frame(idleN,idleF),fall);
      }
      if(defend&&swipe){
        // Strike with one open palm, snap down and sweep past the ball.
        const {side,hit,weight,down}=swipe;
        if(s===side){
          const end=hit.clone().add(V(s*(.012-.31*down),-.069-.32*down,.14-.054*down));
          wrist.lerp(end,weight);
          q.slerp(frame(V(.19*s,.25+.68*down,.95-.68*down).normalize(),
            V(-.22*s,.92-down*1.52,-.32-.55*down).normalize()),weight);
        }else wrist.lerp(V(.39*s,-.21,-.5),weight);
      }
      if(snatch){
        const {side,pull,reach,center}=snatch,main=side===s;
        const take=main?reach:smooth((pull-.21)/.65);
        const normal=main?V(s*mix(.81,.8,pull),mix(.52,-.45,pull),.5).normalize():V(s*.85,-.37,.46).normalize();
        const fingers=V(-s*.45,.13+.78*pull,-.93+.63*pull).normalize();
        const close=center.clone();if(close.length()>.67)close.setLength(.67);
        wrist.lerp(close.addScaledVector(normal,.145),take);
        q.slerp(frame(normal,fingers),take);
        if(!main)wrist.y+=.087*reach*(1-take);
      }
      const rest=defend?mix(.75+wave,1,up):.76+wave;
      let open=clamp(Math.max((1-touch)*rest,follow*mix(right?.72:1,rest,fall),drop*2.7*(1-follow)));
      if(snatch)open=s===snatch.side?1-smooth(snatch.pull*1.9):1-smooth((snatch.pull-.21)/.65);
      if((!defend&&!follow)||snatch)seatOnBall(wrist,q,s,open);
      if(flying)seatOnBall(wrist,q,s,open,flying);
      rig.hand.position.copy(wrist);rig.hand.quaternion.copy(q);
      rig.hand.morphTargetInfluences[0]=open;
      const reachUp=Math.max(block,swipe?.weight||0),swing=Math.sin(t*12-.42+s)*speed;
      const elbow=V(s*(.35+reach*.05+.035*parry+.041*reachUp)+side*.035,
        -.395+reachUp*.275+follow*(1-fall)*.158+swing*.019,-.06);
      rig.arm.position.copy(wrist);
      const dir=elbow.sub(wrist).normalize();
      const top=V(0,1,0).applyQuaternion(q);
      if((!defend&&follow<1)||snatch) {
        const diff=localBall.copy(wrist).sub(flying||ball);
        const clearance=clamp((.197-diff.length())/.043)*(1-follow);
        diff.normalize();
        dir.addScaledVector(diff,Math.max(0,.365-dir.dot(diff))*clearance).normalize();
        top.lerp(diff,clearance);
      }
      const wide=top.cross(dir);
      // Stable wrist roll when a palm normal points up the forearm.
      if(wide.lengthSq()<.0225){
        const radial=V(1,0,0).applyQuaternion(q);
        radial.addScaledVector(dir,-radial.dot(dir)).normalize();
        wide.lerp(radial,1-smooth(wide.length()/.15))
      }
      wide.normalize();
      rig.arm.quaternion.setFromRotationMatrix(matrix.makeBasis(wide,dir.clone().cross(wide),dir));
      rig.bend(reachUp,swing);
    }
    return ball;
  }
  return {root,pose,setSkin};
};

