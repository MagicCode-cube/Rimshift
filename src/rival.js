// Sunset Club rig. +Z faces the court, -X is the athlete’s right side. Positions are in metres. All pose input is relative to the athlete.
window.createRival=function(away=false,id=6){
  const T=THREE, v=(x=0,y=0,z=0)=>new T.Vector3(x,y,z), pi=Math.PI;
  const {sin,cos,sqrt,max,min,abs}=Math, clamp=x=>max(0,min(1,x)), smooth=x=>(x=clamp(x),x*x*(3-2*x));
  const player=coastRoster[id]||coastRoster[6];
  const {skin,kit,panel,trim,band,sleeve,print,width}=player;
  const blend=(a,b,k)=>new T.Color(a).lerp(new T.Color(b),k).getHex();
  const tone=(a,k)=>new T.Color(a).multiplyScalar(k).getHex(), hex=n=>'#'+n.toString(16).padStart(6,'0');
  const flush=blend(tone(skin,.67),0xb94635,.18),lip=blend(tone(skin,.38),0x6a2c28,.58),shade=tone(skin,.41),
    hair=0x191326, white=0xfff9f2, gold=0xffb52a,ink=0x141329;
  const slim=id===1||id===3, broad=id===2||id===5, home=id===6, tattooed=broad;
  const fabric=away&&home?0xc74132:kit, lining=away&&home?0xf97344:panel;
  const muscle=slim?.82:broad?1.09:width;
  const seam=id===0||id===4?0x131221:lining;
  const chest=.211*width, thighSpan=slim?.108:.111*width, shoulderWidth=.214*width;
  const group=(parent,x=0,y=0,z=0)=>{let g=new T.Group();g.position.set(x,y,z);parent?.add(g);return g};
  const root=group(), body=group(root), head=group(body);
  root.name=player.name;body.name='body';head.name='head';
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
      if(!g.attributes.uv)g.setAttribute('uv',new T.BufferAttribute(new Float32Array(g.attributes.position.count*2),2));
      if(!g.index)g.setIndex(Array.from({length:g.attributes.position.count},(_,i)=>i));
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
  // One fabric atlas for chest, shorts, arm art and the compression panel.
  // The number and name wrap around the physical jersey, including its rear seam.
  const canvas=document.createElement('canvas');canvas.width=1536;canvas.height=1280;
  const c=canvas.getContext('2d');
  const paint=(color,x,y,w,h)=>{c.fillStyle=hex(color);c.fillRect(x,y,w,h)};
  const polygon=(color,...points)=>{
    c.beginPath();for(const [x,y] of points)c.lineTo(x,y);c.closePath();c.fillStyle=hex(color);c.fill()
  };
  const path=(color,thickness,...points)=>{
    c.strokeStyle=hex(color);c.lineWidth=thickness;c.beginPath();for(const [x,y] of points)c.lineTo(x,y);c.stroke()
  };
  const stitch=document.createElement('canvas');stitch.width=stitch.height=12;
  const sc=stitch.getContext('2d');
  sc.fillStyle='#03082138';sc.fillRect(1,1,2.4,3);sc.fillRect(7,7,2.4,3);
  sc.fillStyle='#fff9e833';sc.fillRect(1,4,2.4,1);sc.fillRect(7,10,2.4,1);
  const weave=c.createPattern(stitch,'repeat');
  const meshFill=(x,y,w,h,color)=>{
    const g=c.createLinearGradient(0,y,0,y+h);
    for(const [a,k] of [[0,1.15],[.48,1],[.80,.85],[1,.64]])g.addColorStop(a,hex(tone(color,k)));
    c.fillStyle=g;c.fillRect(x,y,w,h);
    c.fillStyle=weave;c.fillRect(x,y,w,h)
  };
  meshFill(0,0,1536,720,fabric);
  for(const x of [384,1152]){
    c.save();c.translate(x,0);
    for(const s of [-1,1]){
      c.save();c.scale(s,1);
      polygon(lining,[0,0],[94,0],[74,247],[94,490],[75,714],[0,714]);
      polygon(trim,[0,0],[41,0],[24,248],[49,515],[37,714],[0,714]);
      path(seam,6,[50,0],[34,240],[62,511],[48,714]);
      c.setLineDash([6,5]);path(tone(fabric,.66),3,[99,0],[78,248],[100,490],[82,714]);c.setLineDash([]);
      for(let j=0;j<7;j++){
        const y=375+j*38;
        polygon(tone(lining,1.3),[9,y-56],[65,y],[65,y+21],[9,y-41])
      }
      c.restore()
    }
    c.restore()
  }
  c.textAlign='center';c.lineJoin='round';
  for(const x of [0,768,1536]){
    c.save();const front=x===768;
    c.translate(x,front?286:212);
    c.transform(1,front?-.135:0,front?-.12:-.04,1,0,0);
    const mk=(word,y,size,w,outline,fill,weight)=>{
      c.font='900 '+size+'px "Arial Black",Arial,sans-serif';
      c.lineWidth=weight;c.strokeStyle=hex(outline);c.strokeText(word,0,y,w);
      c.fillStyle=hex(fill);c.fillText(word,0,y,w)
    };
    mk(front?'COAST':player.name,0,front?110:103,front?375:334,seam,id===4?white:print,8);
    const y=front?251:333,w=front?315:346,size=front?297:371;
    const edge=id===0||id===1||id===3?trim:seam;
    mk(player.number,y,size,w,id===4?ink:trim,print,25);
    mk(player.number,y,size,w,edge===trim?ink:edge,print,13);
    c.restore()
  }
  paint(trim,614,150,44,9);paint(trim,614,164,28,8);
  paint(print,885,147,22,32);paint(lining,885,147,11,32);
  paint(seam,612,575,68,31);paint(trim,617,580,59,5);
  for(let i=0;i<6;i++)paint(print,619+i*9,591,5,8);
  // Side chevrons, dart seams, reinforced hem and tonal folds.
  meshFill(0,728,832,552,fabric);c.save();c.translate(416,742);
  for(const s of [-1,1]){
    c.save();c.scale(s,1);
    const dark=home?lining:seam;
    polygon(dark,[0,-8],[60,-8],[73,189],[113,143],[139,450],[111,393],[115,510],[0,510]);
    if(id===1){
      polygon(trim,[0,-8],[37,-8],[61,223],[100,182],[94,270],[0,328]);
      polygon(trim,[0,354],[106,297],[158,400],[112,371],[126,512],[0,512]);
    }else{
      polygon(trim,[0,-8],[29,-8],[41,254],[92,217],[113,393],[0,310]);
      polygon(trim,[0,375],[97,444],[78,372],[117,412],[126,517],[0,517]);
      polygon(fabric,[0,422],[66,510],[0,510])
    }
    c.setLineDash([5,4]);path(tone(fabric,.65),3,[66,0],[82,180],[114,135],[145,451]);c.setLineDash([]);
    for(let k=0;k<4;k++){
      const x=167+k*61;
      polygon(tone(fabric,.72),[x,0],[x+18,0],[x-11,132+k*16])
    }
    paint(seam,104,448,310,63);paint(trim,110,458,302,35);
    if(id===0||home)paint(seam,110,472,302,7);
    paint(trim,93,444,12,54);
    c.restore()
  }
  c.restore();
  // Ink follows the deltoid and bicep, not a floating shell.
  paint(skin,841,725,695,306);
  if(tattooed){
    c.save();c.translate(1188,874);
    const pigment=blend(tone(skin,.22),0x241933,.56);
    c.fillStyle=hex(pigment);
    for(let k=0;k<4;k++){
      c.save();c.translate((k-1.6)*119,k%2?-8:22);c.scale(1,k%2?.83:1);
      c.rotate((k-1.3)*.365);
      c.beginPath();c.moveTo(-44,104);c.bezierCurveTo(-75,-35,129,-15,11,-99);
      c.bezierCurveTo(64,-43,-104,-5,-44,104);c.fill();
      c.beginPath();c.moveTo(-37,101);c.quadraticCurveTo(-1,46,54,23);
      c.quadraticCurveTo(11,38,-8,32);c.quadraticCurveTo(-45,64,-37,101);c.fill();
      c.lineWidth=6;c.strokeStyle=hex(pigment);
      c.beginPath();c.arc(-27,-41,54,.78,5.6);c.stroke();
      c.beginPath();c.arc(-27,-41,39,.2,4.52);c.lineWidth=4;c.stroke();
      c.restore()
    }
    c.restore()
  }
  meshFill(839,1042,697,238,sleeve);
  c.save();c.translate(1188,1051);
  for(const x of [0,-280,280]){
    c.save();c.translate(x,0);
    const mark=slim&&id===1?lining:trim;
    polygon(tone(sleeve,1.4),[-85,1],[8,84],[97,32],[47,128],[-33,173]);
    polygon(mark,[-72,22],[-7,86],[65,62],[24,113],[51,108],[-30,184],[-1,135],[-50,142],[2,97],[-31,111]);
    c.restore()
  }
  paint(tone(sleeve,.55),-346,193,690,21);paint(band,-346,195,690,5);
  c.restore();
  const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;
  tex.wrapS=T.RepeatWrapping;
  const cloth=new T.MeshStandardMaterial({map:tex,roughness:.89});
  // Sew a periodic lattice along a series of elliptical cross-sections.
  // Reconcile seam normals before adding the artwork so rim light is continuous.
  function cut(p,rows,n,rect,offset=0,warp=null){
    const xyz=[],uv=[],idx=[],bottom=rows[0][0],height=rows.at(-1)[0]-bottom;
    const [tx,ty,tw,th]=rect;
    rows.forEach(([y,w,d=w,z=0,x=0],j)=>{
      const h=(y-bottom)/height;
      for(let i=0;i<=n;i++){
        const u=i/n,a=(u*2-1)*pi+offset;
        const point=v(x+w*sin(a),y,z+d*cos(a));
        if(warp)warp(point,a,h,j);
        xyz.push(point.x,point.y,point.z);uv.push((tx+tw*u)/1536,1-(ty+th*h)/1280);
        const b=j*(n+1)+i;
        if(i<n&&j)idx.push(b-n-1,b-n,b,b-n,b+1,b)
      }
    });
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(xyz,3));
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();
    const normals=g.attributes.normal,a=v(),b=v();
    for(let i=0;i<normals.count;i+=n+1){
      a.fromBufferAttribute(normals,i).add(b.fromBufferAttribute(normals,i+n)).normalize();
      normals.setXYZ(i,a.x,a.y,a.z);normals.setXYZ(i+n,a.x,a.y,a.z)
    }
    return geo(p,g,cloth)
  }
  const jersey=[
    [.036,.174,.122],[.059,.178,.127,.002],[.079,.189,.137,.004],[.103,.187,.138,.005],
    [.121,.179,.129],[.14,.175,.124],[.156,.179,.128],[.184,.174,.122],
    [.218,.173,.12],[.257,.175,.124],[.304,.181,.132],[.357,.193,.138],
    [.414,.204,.145],[.445,.211,.148],[.478,.215,.148],[.52,.213,.137],
    [.555,.204,.124],[.579,.189,.111],[.598,.161,.1],[.609,.132,.096],[.615,.103,.096]
  ];
  // Cut the V and both armholes into the jersey. Add short high-frequency
  // folds at the waist, leaving the central type free of distortion.
  const jerseyWarp=(p,a,h)=>{
    const edge=abs(sin(a)),front=max(cos(a),0),u=clamp((p.y-.413)/.202);
    const fold=sin(a*15+p.y*16)*.004+sin(a*7-p.y*29)*.003+cos(a*22+p.y*3)*.002;
    const tension=(1-smooth((p.y-.09)/.26))*(.44+.56*edge);
    p.x*=width*(1-(slim?.09:.022)*sin(pi*h));
    p.x+=sin(a)*tension*fold;
    p.z+=cos(a)*tension*fold;
    p.y+=tension*.008*sin(3*a+p.y*18);
    p.y-=u*(front>0?.104*(1-edge):.026*(1-edge)**2)+.018*smooth((p.y-.43)/.16)*edge*edge;
    p.z+=u*(.046*front**3-.01*max(0,-cos(a)));
    if(slim)p.z*=.944;
  };
  cut(body,jersey,64,[0,700,1536,-691],0,jerseyWarp);
  const neckline=(a,j=jersey.length-1)=>{
    const [y,w,d,z=0]=jersey[j];
    const p=v(w*sin(a),y,z+d*cos(a));jerseyWarp(p,a,(y-.036)/.579);
    return p.toArray()
  };
  // A continuous surface from the collar to the skull. The base fans out
  // to the clavicles, while the top sits inside the jaw on deep crouches.
  const neckWidth=slim?.89:broad?1.045:1;
  const rings=[[.622,.072,.070,-.001],[.637,.064,.060,-.003],
    [.663,.056,.055,-.004],[.695,.055,.054,-.004],[.727,.058,.056,-.002],
    [.75,.061,.059,0],[.776,.059,.055,.006]];
  const yoke=[],yokeUV=[],yokeIdx=[],N=rings.length+1;
  for(let i=0;i<=64;i++){
    const a=pi*(i/32-1),[cx,cy,cz]=neckline(a);
    yoke.push(cx,cy,cz);yokeUV.push(i/64,0);
    for(let j=0;j<rings.length;j++){
      const [y,rx,rz,z]=rings[j],k=N*i+j;
      yoke.push(sin(a)*rx*neckWidth,y-(j===0?.025*max(0,cos(a))**3:0),z+rz*cos(a)*(slim?.93:1));
      yokeUV.push(i/64,(j+1)/rings.length);
      if(i)yokeIdx.push(k-N,k,k-N+1,k,k+1,k-N+1)
    }
  }
  const placket=new T.BufferGeometry();
  placket.setAttribute('position',new T.Float32BufferAttribute(yoke,3));
  placket.setAttribute('uv',new T.Float32BufferAttribute(yokeUV,2));
  placket.setIndex(yokeIdx);placket.computeVertexNormals();geo(body,placket,skin);
  for(const s of [-1,1]){
    const neck=Array.from({length:17},(_,j)=>neckline(s*j*pi/16));
    line(body,trim,.0108,...neck);
    line(body,seam,.0053,...neck.map(([x,y,z])=>[x*1.11,y-.01,z*1.046]));
    const opening=[[11,.82],[12,.87],[13,.92],[14,.923],[15,.95],[16,1.015],[17,1.09],[18,1.39]];
    const edge=(u=0)=>{
      const front=opening.map(([j,a])=>neckline(s*(a+u),j));
      const back=opening.slice().reverse().map(([j,a])=>neckline(s*(pi-a-u),j));
      return [...front,...back]
    };
    line(body,trim,.011,...edge());line(body,seam,.005,...edge(-.079));
    oval(body,skin,shoulderWidth*s,.495,0,.085*muscle,.084*muscle,.088*muscle,18);
    if(id===0){
      const chain=[[0,.535,.146],[.047*s,.55,.124],[.087*s,.588,.088],[.096*s,.61,.016],
        [.092*s,.612,-.024],[.072*s,.605,-.081],[0,.603,-.098]];
      line(body,gold,.006,...chain);
      const curve=new T.CatmullRomCurve3(chain.map(a=>v(...a)));
      for(let j=0;j<20;j++){
        const u=(j+.5)/20,p=curve.getPointAt(u),t=curve.getTangentAt(u);
        const ring=geo(body,new T.TorusGeometry(.008,.0036,4,8),j%2?gold:0xffdd60,...p.toArray());
        ring.quaternion.setFromUnitVectors(v(1,0,0),t);ring.rotateX(j%2?.28:1.04);ring.scale.x=1.25
      }
    }
  }
  shape(body,fabric,[[-.128,.162,.116],[-.089,.188,.139],[-.045,.211,.152],[.015,.198,.144],[.05,.184,.128]]);
  shape(body,seam,[[.024,.193,.141],[.032,.195,.144],[.066,.186,.134],[.071,.179,.125]]);
  shape(body,trim,[[.055,.191,.14],[.061,.189,.138]]);
  const tie=id===4?trim:id===3?ink:white;
  for(const s of [-1,1]){
    const end=s>0?-.065:-.051;
    oval(body,seam,s*.011,.043,.144,.006,.006,.004);
    line(body,tie,.0038,[s*.011,.043,.147],[s*.006,.034,.153],[s*.018,.006,.153],[s*.015,end,.158]);
    line(body,tie,.0032,[0,.037,.155],[s*.025,.024,.153],[s*.032,.004,.151],[s*.011,.013,.151],[0,.033,.154]);
    line(body,trim,.0047,[s*.015,end+.007,.158],[s*.015,end-.007,.158])
  }
  bake(body);
  const animateFace=window.buildCoastFace({head,id,player,skin,flush,lip,shade,hair,white,gold,group,geo,bake,oval,line,shape});
  function leg(thigh,calf,s){
    const sock=home&&s===-1?ink:skin;
    shape(thigh,sock,[[.29,.096,.101],[.54,.097,.104],[.76,.083,.086],[.91,.068,.07],[1,.062,.063]]);
    const shorts=[
      [-.068,.078,.115],[-.021,.096,.134],[.062,.108,.146],
      [.16,.113,.148],[.28,.116,.143],[.405,.112,.139],
      [.54,.113,.136],[.64,.12,.136],[.74,.123,.14],[.79,.124,.14],[.82,.124,.14]
    ];
    cut(thigh,shorts,40,[16,744,800,504],-s*pi*.5,(p,a,h)=>{
      const fold=(.007*sin(9*a+h*3)+.004*sin(15*a-h*6))*(.36+.64*sin(pi*h));
      p.x+=sin(a)*fold;p.z+=cos(a)*fold;
      p.x*=width*(slim?1.07:1);
      const inner=max(0,s*sin(a));
      p.x*=1-.15*inner**3;
      p.y+=.018*sin(3*a)*h-.028*inner**2
    });
    shape(thigh,seam,[[.79,.119*width,.133],[.817,.117*width,.129],[.818,.082,.084]]);
    oval(calf,sock,0,.005,0,.065,.148,.068,16);
    shape(calf,sock,[[0,.061,.063],[.09,.064,.067,-.002],[.17,.071,.074,-.005],
      [.25,.074,.079,-.014],[.33,.071,.076,-.016],[.4,.064,.071,-.014],[.55,.054,.058,-.014],
      [.72,.042,.044,-.01],[1,.039,.037]],24);
    if(home&&s===-1){
      shape(calf,fabric,[[.017,.067,.071],[.094,.067,.074]]);
      shape(calf,trim,[[.105,.068,.072],[.124,.069,.073]]);
    }
    const cuff=[[.49,.059,.069,-.014],[.50,.065,.071,-.014],[.535,.064,.07,-.013],
      [.616,.055,.061,-.012],[.742,.049,.051,-.007],[.81,.048,.048,-.004],[.831,.049,.048,-.004],
      [.852,.047,.046,-.003],[.89,.049,.048],[.905,.046,.048],[1,.046,.048]];
    const rib=shape(calf,white,cuff,48).geometry;
    const points=rib.attributes.position,colors=rib.attributes.color;
    for(let i=0;i<points.count;i++){
      const high=i%49%2;
      if(high){
        points.setX(i,points.getX(i)*1.018);points.setZ(i,points.getZ(i)*1.018)
      }else colors.setXYZ(i,.82,.8,.754)
    }
    shape(calf,lining,[[.554,.0635,.069,-.013],[.584,.06,.066,-.013]]);
    shape(calf,trim,[[.59,.059,.065,-.013],[.607,.058,.063,-.013]]);
  }
  function shoe(foot,s){
    const main=home?lining:id===0?trim:fabric,mark=home?trim:id===5?0x75bfea:id===0?0xffce42:trim;
    const lace=id===4?trim:id===3?fabric:white;
    const upper=id===1?fabric:seam;
    // A broad toe and flatter heel share the same welt, with independent
    // rubber segments, forefoot vamp, ankle collar and high tongue.
    function leather(col,rows,segments=32){
      const shoe=shape(foot,col,rows,segments),g=shoe.geometry,p=g.attributes.position;
      for(let i=0;i<p.count;i++){
        const theta=pi*((i%(segments+1))*2/segments-1),k=cos(theta);
        p.setX(i,p.getX(i)*(1+.44*k*k+.081*k)+s*.006*max(0,k));
        p.setY(i,p.getY(i)+.014*max(0,k-.48)**2);
      }
      g.computeVertexNormals();return shoe
    }
    leather(seam,[[.001,.002,.003,.055],[.002,.058,.141,.055],[.009,.063,.149,.055],[.021,.065,.154,.055]]);
    leather(white,[[.014,.064,.152,.055],[.025,.067,.159,.055],[.046,.067,.157,.055],[.055,.065,.154,.055]]);
    leather(main,[[.047,.068,.158,.055],[.057,.069,.154,.055],[.076,.066,.148,.051],
      [.089,.061,.13,.036],[.104,.057,.118,.027],[.145,.052,.072,-.002],[.16,.052,.068,-.002],[.169,.044,.058,-.002],[.168,.034,.04]]);
    leather(upper,[[.048,.065,.153,.055],[.058,.064,.154,.055],[.08,.063,.139,.05],
      [.1,.054,.105,.04],[.118,.052,.072,.022],[.13,.043,.053,.017],[.133,.008,.01,.015]]);
    leather(mark,[[.136,.055,.088,.001],[.162,.054,.07,-.002],[.169,.049,.064,-.002]]);
    oval(foot,main,0,.078,.124,.055,.025,.077,18);
    oval(foot,upper,0,.139,.065,.046,.064,.022,18).rotation.x=-.532;
    oval(foot,main,0,.178,.068,.027,.014,.006).rotation.x=-.46;
    for(let i=0;i<3;i++)line(foot,mark,.0022,[-.014+i*.009,.174,.078],[-.007+i*.009,.184,.073]);
    for(let k=0;k<6;k++){
      const y=.157-k*.0104,z=.088+.0137*k,w=.036+.0011*k;
      for(const a of [-1,1]){
        oval(foot,seam,w*a,y-.009,z-.004,.007,.006,.007,7);
        line(foot,lace,.0037,[w*a,y-.009,z-.002],[a*.018,y-.003,z+.007],[-w*a,y-.017,z+.012])
      }
    }
    for(const a of [-1,1]){
      line(foot,upper,.008,[a*.052,.131,-.036],[a*.064,.091,-.019],[a*.066,.062,.054],[a*.063,.082,.12]);
      line(foot,mark,.0067,[a*.058,.114,-.01],[a*.068,.07,.029],[a*.067,.092,.057],[a*.065,.071,.085],[a*.059,.082,.123]);
      line(foot,main,.004,[a*.045,.146,.069],[a*.054,.118,.092],[a*.057,.091,.149]);
      oval(foot,mark,a*.055,.034,-.028,.01,.012,.041);
      for(let j=0;j<4;j++)line(foot,lining,.002,[a*.069,.013,.058+j*.017],[a*.068,.025,.051+j*.017]);
    }
    line(foot,seam,.008,[0,.121,-.083],[0,.176,-.081],[0,.155,-.064]);
    line(foot,mark,.003,[0,.123,-.092],[0,.17,-.092]);
    oval(foot,upper,0,.081,-.088,.039,.025,.01);
    for(let i=0;i<3;i++)line(foot,trim,.0035,[-.015+i*.011,.075,-.099],[-.006+i*.011,.089,-.097])
  }
  function armMeshes(arm,fore,palm,s){
    const wearing=s<0;
    const deltoid=[[-.237,.012,.02],[-.206,.045,.049],[-.134,.073,.074],
      [-.068,.084,.085],[.04,.089,.092],[.16,.087,.09],[.254,.083,.086],[.334,.077,.081],
      [.428,.073,.082,.004],[.533,.071,.084,.008],[.63,.068,.08,.008],[.708,.064,.073,.007],
      [.79,.059,.067,.006],[.881,.053,.057],[.952,.05,.052],[1,.048,.048]];
    if(tattooed)cut(arm,deltoid,32,[863,739,650,271],-s*pi*.48);
    else shape(arm,skin,deltoid,26);
    if(wearing){
      shape(arm,sleeve,[[.615,.072,.085,.008],[.64,.073,.085,.008],[.76,.066,.076,.006],
        [.864,.059,.063],[.94,.054,.056],[1,.051,.052]]);
      shape(arm,seam,[[.61,.069,.081,.008],[.615,.073,.086,.008],[.69,.071,.084,.007]]);
      shape(arm,trim,[[.637,.074,.087,.008],[.664,.0735,.086,.008]])
    }
    const foreColor=wearing?sleeve:skin;
    oval(fore,foreColor,0,0,0,.052,.164,.053,16);
    const ulna=[[0,.049,.051],[.065,.051,.054],[.174,.056,.059],
      [.28,.057,.058],[.38,.054,.054],[.51,.048,.048],[.64,.041,.045],
      [.767,.036,.038],[.86,.033,.035],[.942,.031,.031],[1,.029,.03]];
    if(wearing)cut(fore,ulna,32,[887,1052,602,212],.93);
    else shape(fore,skin,ulna);
    if(!wearing){
      shape(fore,band,[[.736,.038,.04],[.754,.042,.044],[.811,.04,.043],
        [.885,.038,.04],[.935,.037,.039],[.959,.034,.036],[.966,.03,.032]]);
      for(const y of [.772,.907]){
        const w=y<.8?.042:.038;
        shape(fore,lining,[[y,w+.001,w+.003],[y+.021,w+.0005,w+.003]])
      }
      for(let j=0;j<3;j++)line(fore,print,.0025,[-.011+j*.008,.867,.04],[-.005+j*.008,.817,.043])
    }
    // A shaped heel of hand, raised metacarpals and tapered, flexed phalanges
    // wrap around a 120 mm radius sphere. The palm faces -Y, fingers point +Z.
    oval(palm,skin,0,.001,0,.032,.029,.036,16);
    oval(palm,skin,0,.001,.056,.046,.024,.067,18);
    oval(palm,skin,-s*.026,0,.05,.023,.022,.04).rotation.y=-s*.41;
    const nail=blend(skin,0xffcfb2,.47);
    function finger(rows){
      const positions=[],indices=[],uv=[],n=10;
      rows.forEach(([x,y,z,r],j)=>{
        for(let i=0;i<=n;i++){
          const a=i*2*pi/n,k=j*(n+1)+i;
          positions.push(x+cos(a)*r,y+sin(a)*r*.94,z);uv.push(i/n,j/(rows.length-1));
          if(i<n&&j)indices.push(k-n-1,k-n,k,k-n,k+1,k)
        }
      });
      const g=new T.BufferGeometry();
      g.setAttribute('position',new T.Float32BufferAttribute(positions,3));
      g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(indices);g.computeVertexNormals();
      geo(palm,g,skin)
    }
    finger([[-s*.026,.002,.013,.012],[-s*.043,-.004,.036,.018],[-s*.054,-.009,.053,.015],
      [-s*.062,-.017,.071,.013],[-s*.066,-.022,.08,.013],[-s*.068,-.024,.09,.009],[-s*.069,-.024,.095,.001]]);
    for(let k=0;k<4;k++){
      const len=[.089,.096,.088,.07][k],x=s*(k-1.5)*.021,r=.0106-.00045*k;
      const coords=[[0,.002,1.04],[.18,.002,1.02],[.31,.001,.91],[.44,-.0006,.91],[.48,-.0012,.95],[.56,-.003,.85],
        [.68,-.008,.78],[.756,-.012,.806],[.88,-.02,.76],[.95,-.025,.616],[.99,-.027,.357],[1,-.027,.02]];
      const rows=coords.map(([u,h,radius])=>[x*(1+.68*u),h,.083+u*len,r*radius]);
      finger(rows);
      oval(palm,skin,x,.011,.084,.011,.008,.015,8);
      oval(palm,nail,x*1.6,-.013,.083+.87*len,r*.55,.0017,.008,8).rotation.x=.59;
    }
  }
  const bones=[];
  for(const s of [-1,1]){
    const thigh=group(root),calf=group(root),foot=group(root),arm=group(root),fore=group(root),palm=group(root);
    const rig={thigh,calf,foot,arm,fore,palm};
    leg(thigh,calf,s);shoe(foot,s);armMeshes(arm,fore,palm,s);
    for(const [name,bone] of Object.entries(rig)){
      bone.name=name+(s<0?'.R':'.L');bake(bone)
    }
    bones.push({...rig,s,plant:v(),anchored:false})
  }
  const yaxis=v(0,1,0),xaxis=v(1,0,0),tmp=v(),ex=v(),ey=v(),ez=v(),basis=new T.Matrix4();
  const prior=v(),forward=v(),joint=v(),rot=new T.Quaternion(),tempRot=new T.Quaternion();
  function link(bone,a,b,radius=1){
    ey.subVectors(b,a);const length=max(.00001,ey.length());
    ey.multiplyScalar(1/length);
    // Anatomical outside is fixed to the shoulder. Transport the previous
    // tangent at horizontal extension, avoiding a 180° forearm roll.
    ex.set(-1,0,0).addScaledVector(ey,ey.x);
    if(ex.lengthSq()<.23){
      prior.set(1,0,0).applyQuaternion(bone.quaternion);
      prior.addScaledVector(ey,-prior.dot(ey));
      if(prior.lengthSq()<.01)prior.set(0,0,1).addScaledVector(ey,-ey.z);
      ex.lerp(prior.normalize(),1-smooth(ex.lengthSq()/.23))
    }
    ex.normalize();ez.crossVectors(ex,ey).normalize();ex.crossVectors(ey,ez);
    bone.position.copy(a);bone.quaternion.setFromRotationMatrix(basis.makeBasis(ex,ey,ez));bone.scale.set(radius,length,radius)
  }
  // Pole vector two-bone IK with a soft extension limit. The wrist follows
  // the release, while both feet keep the court as their contact reference.
  function chain(top,bottom,a,b,pole,l1,l2,radius=1){
    forward.subVectors(b,a);
    const d=max(.00001,forward.length());forward.multiplyScalar(1/d);
    const extension=max(1,(d+.006)/(l1+l2));
    l1*=extension;l2*=extension;
    const along=min(d,(l1*l1-l2*l2+d*d)/(2*d)),height=sqrt(max(0,l1*l1-along*along));
    joint.copy(pole).addScaledVector(forward,-pole.dot(forward));
    if(joint.lengthSq()<.0001)joint.copy(xaxis).addScaledVector(forward,-forward.x);
    joint.normalize().multiplyScalar(height).add(a).addScaledVector(forward,along);
    link(top,a,joint,radius);link(bottom,joint,b,radius)
  }
  const ball=v(),pickup=v(),grip=v(),hip=v(),ankle=v(),shoulder=v(),wrist=v(),pole=v();
  const palmBall=v(),outward=v(),inverse=new T.Quaternion();
  // Only test close hands, directly against the baked phalanges. Near the
  // floor the ball leaves the palm and is allowed to fall under gravity.
  function keepClear(palm){
    if(wrist.distanceToSquared(ball)>.315**2)return;
    palmBall.subVectors(ball,wrist).applyQuaternion(inverse.copy(palm.quaternion).invert());
    outward.set(0,0,.079).sub(palmBall).normalize();
    const p=palm.children[0].geometry.attributes.position.array;
    let offset=0;
    for(let i=0;i<p.length;i+=3){
      const x=p[i]-palmBall.x,y=p[i+1]-palmBall.y,z=p[i+2]-palmBall.z;
      const gap=.1214**2-x*x-y*y-z*z;
      if(gap>0){
        const along=outward.x*x+outward.y*y+outward.z*z;
        offset=max(offset,sqrt(gap+along*along)-along)
      }
    }
    if(offset)wrist.addScaledVector(outward.applyQuaternion(palm.quaternion),offset)
  }
  let phase=0,run=0,lateral=0,forwardRun=1,lastTime=-1;
  const previous=v(),here=v(),travel=v(),footAnchor=v(),rootInverse=new T.Matrix4(),hipFacing=new T.Quaternion();
  function locomotion(t,dt,speed,side,showcase){
    root.updateWorldMatrix(true,false);
    here.setFromMatrixPosition(root.matrixWorld);
    rootInverse.copy(root.matrixWorld).invert();
    travel.subVectors(here,previous);previous.copy(here);
    const reset=lastTime<0||t<lastTime||t-lastTime>.21||travel.lengthSq()>.9||showcase;
    lastTime=t;
    const stepDt=min(.06,max(0,dt));
    if(reset){
      phase=0;run=speed;lateral=side;forwardRun=1;
      for(const b of bones)b.anchored=false
    }else{
      const k=1-Math.exp(-22*stepDt);
      run+=(speed-run)*k;
      if(travel.lengthSq()>.000001){
        travel.transformDirection(rootInverse);
        lateral+=(travel.x-lateral)*k;forwardRun+=(travel.z-forwardRun)*k
      }else if(!speed){
        lateral-=lateral*k;forwardRun+=(1-forwardRun)*k
      }
    }
    phase=(phase+stepDt*(8.5+5.9*run)*run)%(pi*2)
  }
  function plantFoot(b,contact,weight){
    const foot=b.foot;
    if(!contact){b.anchored=false;return}
    if(!b.anchored){b.plant.copy(foot.position).applyMatrix4(root.matrixWorld);b.anchored=true}
    footAnchor.copy(b.plant).applyMatrix4(rootInverse).sub(foot.position);
    footAnchor.y=0;footAnchor.clampLength(0,.18);
    foot.position.addScaledVector(footAnchor,weight)
  }
  function pose({t=0,dt=0,speed=0,side=0,defend=false,dribble=.5,hand=-1,gather=0,release=0,
     jump=0,parry=0,raised=0,stun=0,dash=0,steal=0,slip=0,swipe=null,showcase=false,
     flightAge=-1,finish=0,fake=0}={}){
    speed=showcase?0:clamp(speed);side=min(1,max(-1,side));hand=min(1,max(-1,hand));dribble=clamp(dribble);
    locomotion(t,dt,speed,side,showcase);
    const airborne=flightAge>=0;
    const recover=airborne?smooth((flightAge-.24)/.42):0;
    const follow=airborne?smooth(flightAge/.19):smooth(release);
    const lift=smooth(jump/.27),fakeAmount=fake>0?smooth((.6-fake)/.145)*smooth(fake/.26):0;
    const attempt=airborne?1:max(clamp(gather),follow);
    const shot=smooth(attempt)*(1-.32*fakeAmount),shoot=shot*(1-recover);
    const extended=max(lift,follow*(1-recover),shoot**3),crouch=showcase?0:1-extended;
    const guard=defend?1:0,breath=sin(t*3.35),spread=guard*(1-shoot);
    const move=run*(1-lift),swing=sin(phase),push=cos(phase),stride=abs(swing)*move,cut=lateral*move;
    const bounce=clamp(1-dribble)*(1-guard)*(1-shot),beat=sin(t*2.7);
    let rise=showcase?.968:.944-.069*crouch-.053*spread-.046*move-.056*dash-.038*steal+
      .042*stride-.025*bounce+.04*extended-.048*sin(shoot*pi);
    rise+=jump+.005*breath;
    const stagger=slip*crouch;
    const lean=(.158+.129*spread+.15*move+.106*dash+.145*steal-.083*parry-.23*stun+.066*bounce)*crouch;
    const turnover=-.17*hand*(1-guard)*(1-shot);
    body.position.set(cut*.058+(showcase?0:.012*beat)+.154*stagger,rise-.222*abs(stagger),-.111*crouch-.164*abs(stagger));
    body.rotation.set(lean-.18*abs(stagger),showcase?0:.156*move*swing+turnover+.307*stagger+.032*beat,
      showcase?0:-.14*cut-.118*stun+.018*sin(t*2.48)-.32*stagger-.064*hand*bounce,'ZXY');
    head.position.set(0,.77,.018);
    head.rotation.set(showcase?-.017:-lean-.047-.162*shoot+.091*stun+.045*bounce,
      -body.rotation.y*.84,-body.rotation.z*.76);
    animateFace(t,dt,speed,jump,stun);
    const bx=body.position.x,center=1-hand*hand;
    const high=finish===1,finger=finish===2,low=finish===3,glide=finish===4;
    const transfer=glide?smooth((attempt-.21)/.52):1;
    const lead=fakeAmount>.1&&hand>0?1:-1;
    ball.set(.489*hand+bx,.12+(.904+.29*(rise-.87))*dribble,
      .39+.25*center+.069*move+.029*(1-dribble)+.092*(1-dribble)*move);
    const wind=smooth(shot*3.85);
    const out=low?.63:finger?.54:high?.43:glide?.44:.293;
    const yTarget=low?.67:finger?.997:glide?1.12:1.168;
    const reach=glide?.26*(1-2*transfer):finish?-.205:lead*.078;
    pickup.set(bx+reach+lead*.078*fakeAmount,
      rise+.243+(yTarget-.243)*shot-(glide?.128*sin(transfer*pi):0),
      .438+.133*sin(pi*shot)+(out-.438)*shot);
    ball.lerp(pickup,wind);
    if(follow>0)ball.y+=.19*follow;
    hipFacing.setFromAxisAngle(yaxis,body.rotation.y*.51);
    for(const b of bones){
      const {s,thigh,calf,foot,arm,fore,palm}=b;
      const stridePhase=s*swing,loft=max(0,push*s)*move;
      const stance=showcase?.175:.154+(.072+.104*spread+.044*parry)*crouch;
      const toeX=s*(stance+.024*stun)+cut*stridePhase*.162+.178*min(0,s*stagger)*-s;
      const toeZ=showcase?0:s*.055+stridePhase*move*forwardRun*.311-.115*lift-.29*s*stagger;
      const kick=finish&&s>0?lift:0;
      const roll=.35*lift+.252*loft;
      const toeY=jump+.118*loft+.044*max(0,s)*lift+.17*kick+.038*sin(roll);
      foot.position.set(toeX,toeY,toeZ+.28*kick);
      foot.rotation.set(roll,s*(showcase?.117:.158+.18*spread)-.143*cut,0,'YXZ');
      plantFoot(b,!showcase&&!lift&&!stagger&&move>.14&&s*push<-.036,
        smooth((-s*push-.035)/.63)*smooth((move-.14)/.36));
      foot.position.x=s*max(.094,s*foot.position.x);
      foot.position.y=max(foot.position.y,.217*sin(roll));
      ankle.set(0,.11,0).applyQuaternion(foot.quaternion).add(foot.position);
      hip.set(thighSpan*s,0,0).applyQuaternion(hipFacing).add(body.position);
      chain(thigh,calf,hip,ankle,pole.set(s*(.19+.23*spread),0,1),.447,.444);
      shoulder.set(shoulderWidth*s,.496,0).applyQuaternion(body.quaternion).add(body.position);
      const y=shoulder.y;
      if(showcase){
        wrist.set(s*(shoulderWidth+.222),y-.581+.005*breath,.043);
        palm.rotation.set(1.39,.83*s,.012*s,'YXZ')
      }else if(defend){
        const challenge=max(steal,parry),up=clamp(raised+lift+parry*.46+steal*.04);
        wrist.set(bx+s*(.742-.213*challenge-.161*lift-.11*stun-.153*raised),
          y-.205+.06*s+.045*s*breath+.714*up+.111*challenge-.326*stun,
          .263+.102*move*s*swing+.277*challenge+.05*lift-.38*stun);
        if(steal>.001&&s<0)wrist.lerp(tmp.set(bx-.196,y-.082,.636),steal);
        palm.rotation.set(-.98-.391*up+.807*steal,.527*s,-s*(.772-.707*up),'ZXY');
        wrist.y-=.34*s*stagger+.14*abs(stagger);
        if(swipe&&s===swipe.side){
          const {hit,weight,down}=swipe;
          wrist.lerp(tmp.set(hit.x+s*.027-s*.36*down,hit.y-.09-.56*down,hit.z-.153+.17*down),weight);
          tempRot.setFromAxisAngle(xaxis,-1.25+1.57*down);
          palm.quaternion.slerp(tempRot,weight)
        }
      }else{
        const carrier=smooth((s*hand+.78)/1.56),shooting=s===lead;
        wrist.set(bx+s*(.501+.081*move),y-.231+.092*s*swing*move,.348+.074*move);
        palm.rotation.set(-.303,-s*.2,-s*.858);
        tempRot.setFromAxisAngle(xaxis,-.27-.4*(1-dribble));
        palm.quaternion.slerp(tempRot,carrier);
        // Rotate a gathering hand before solving for the palm centre so
        // the fingertips travel around the leather, never along a chord.
        const hold=glide?(s<0?transfer:1-transfer):shooting?1:0;
        const under=finger||low;
        const cock=under?-3.12:-1.35-.994*shot;
        const turn=(-1.36*s)*(1-hold)+(under?2.84:.275)*-s*hold;
        rot.setFromAxisAngle(yaxis,turn).multiply(tempRot.setFromAxisAngle(xaxis,-1.457*(1-hold)+cock*hold));
        const take=smooth(shot*3.54)*(shooting?1:1-fakeAmount);
        palm.quaternion.slerp(rot,take);
        grip.set(0,.1465,-.083).applyQuaternion(palm.quaternion).add(ball);
        grip.y=max(y-.515,grip.y);grip.x+=s*.025*(1-dribble)*(1-take);
        wrist.lerp(grip,carrier+(1-carrier)*take);
        if(finish&&s>0){
          const shield=smooth((attempt-(glide?.55:.32))/.4);
          wrist.lerp(tmp.set(bx+.54,y-.204,.355),shield);
          palm.quaternion.slerp(tempRot.setFromAxisAngle(xaxis,-.264),shield)
        }
        if(follow>0){
          wrist.lerp(tmp.set(bx+s*(shooting?.115:.34),rise+(shooting?(low?.822:1.094):finish?.346:.928),
            shooting&&under?.525:.31),follow);
          tempRot.setFromAxisAngle(xaxis,shooting?(under?-1.77:.52):-.91);
          palm.quaternion.slerp(tempRot,follow)
        }
        if(recover){
          wrist.lerp(tmp.set(bx+s*.43,y-.361+.033*s,.267),recover);
          palm.quaternion.slerp(tempRot.setFromAxisAngle(xaxis,.212),recover)
        }
        if(stun>0){
          wrist.lerp(tmp.set(bx+s*.61,y-.32+.15*s,.41),stun);
          palm.quaternion.slerp(tempRot.setFromAxisAngle(xaxis,-.28),stun)
        }
      }
      tmp.subVectors(wrist,shoulder);
      if(tmp.lengthSq()>.656**2)wrist.copy(shoulder).add(tmp.setLength(.656));
      if(!defend&&!follow&&!showcase)keepClear(palm);
      palm.position.copy(wrist);
      pole.set(s*(.55-.321*shoot),-1,-.737+.52*shoot);
      chain(arm,fore,shoulder,wrist,pole,.336,.309,muscle)
    }
    return ball
  }
  pose();return {root,pose}
};
