// North elevation. Dimensions fitted to the school photographs in docs/baita-references.md.
// The raised terrace and the lower apron are separate levels in the view from the court.
window.buildBaitaNorth = function (B) {
  const high = 2.88, apron = 1.08, white = 0xf2eee2, rim = 0xd8d4c8;
  const steel = 0xb9bdbb, brass = 0xb8a38b;
  const glass = [0x345056, 0x4c6168, 0x3c5157, 0x586365, 0x2a383e, 0x547078];
  const base = B.batch('北侧平台、挡墙和双阶');
  const rail = B.batch('北侧不锈钢栏杆', 0, 0, 0, 0, 95);

  function fence(x1,x2,y,z) {
    const n = Math.ceil((x2-x1)/1.9);
    for(let i=0;i<=n;i++) {
      const x=x1+(x2-x1)*i/n;
      base.cyl(x,y+.51,z,.047,1.02,steel,'metal');
      if(i<n) for(let j=1;j<=7;j++)
        rail.box(x+(x2-x1)/n*j/8,y+.41,z,.023,.61,.023,steel,'metal');
    }
    for(const dy of [.11,.72,1.02])
      base.box((x1+x2)/2,y+dy,z,x2-x1,.051,.056,steel,'metal');
  }

  // The gates and stone columns are permanent. No ceremony banners or temporary backdrops.
  base.box(-34.5,high/2,-62.75,51,high,34.5,0xab9d90,'stone');
  base.box(-3,high/2,-67.8,12,high,24.4,0xb6aaa0,'stone');
  base.box(18.75,apron/2,-66,31.5,apron,28,0xb0a598,'stone');
  base.box(22.75,apron/2,-49,23.5,apron,6,0xb0a598,'stone');
  base.box(-34.5,1.25,-45.48,51,2.50,.24,0x897f73,'stone');
  for(let i=0;i<17;i++){
    base.box(-58.5+i*3,1.21,-45.32,2.95,2.4,.15,[0x948e80,0xa29c8d,0x989589][i%3],'stone');
  }
  base.box(-34.5,high-.19,-45.36,51,.38,.42,0xc0ad9d,'stone');
  base.box(-34.5,high,-45.33,51,.085,.54,0xd3c6b8,'stone');
  fence(-59.8,-9.12,high,-45.42);
  base.box(-34.8,.12,-44.46,50.4,.24,.89,0x726652,'stone');
  base.box(-34.8,.13,-43.96,50.4,.26,.17,0xe4ddca,'stone');
  // First flight widens into the apron in front of the orange recess.
  function stairs(x,w,z,y,n,d) {
    for(let k=0;k<n;k++){
      const top=y+(k+1)*.18, line=z-k*d;
      base.box(x,top/2,line-d/2,w,top,d,0x794435,'stone');
      base.box(x,top-.026,line-d/2+.011,w+.04,.052,d+.022,0xa7745c,'stone');
      base.box(x,top-.017,line+.023,w+.04,.025,.023,0xd4b79b,'metal');
    }
  }
  stairs(.8,20.4,-45.5,0,6,.35);
  base.box(.8,apron/2,-49.8,20.4,apron,4.4,0x965f50,'stone');
  base.box(-3,apron,-49.75,10.5,.03,2.9,0xc4b49f,'stone');
  for(let i=-5;i<=5;i++) rail.box(i-3,apron+.017,-49.75,.026,.008,2.92,0x896655,'stone');
  stairs(-3,12,-52,apron,10,.36);
  // The recessed court beside the library is visible in 12159_26.
  // Table count, orientation and finishes are provisional.
  const deck=.54, court=B.batch('图书馆东侧 · 乒乓球台与石阶');
  const trim=B.batch('乒乓球台 · 边线与网带',43,deck,-50,0,66);
  court.box(43,.23,-50.65,17,.54,8.1,0x787777,'stone');
  court.box(43,.51,-50.65,17,.06,8.1,0xaaa69a,'paving');
  court.box(37.75,.28,-55.65,6.5,.66,1.9,0x645f4d,'stone');
  court.box(37.75,.59,-54.73,6.5,.15,.13,0xbab5a8,'stone');
  for(let k=0;k<3;k++){
    const top=.18*(k+1),z=-45.7-k*.36;
    court.box(43,top/2-.05,z,17,top,.36,0x615e59,'stone');
    court.box(46.25,top/2-.025,-55.6+k*.36,10.5,top+.05,.36,0x918e85,'stone');
    for(let i=0;i<10;i++)
      court.box(35.35+i*1.7,top-.025,z+.012,1.694,.05,.384,i%3?0x918e85:0x87857e,'stone');
  }
  // Low coping returns into the recess at both ends.
  court.box(34.56,.81,-50.65,.12,.54,8.1,0xada597,'stone');
  court.box(34.56,1.09,-50.65,.19,.05,8.1,0xd4cabb,'stone');
  court.box(58.25,1.93,-46,13.5,3.94,.44,0x9c9b82,'stone');
  court.box(58.25,3.97,-46,13.5,.14,.53,white);
  for(const x of [37.4,43,48.6]){
    const dx=x-43,blue=0x246486,leg=0x174955;
    court.box(x,deck+.722,-50,2.74,.076,1.525,blue,'metal');
    court.box(x,deck+.666,-50,2.68,.04,1.46,leg,'metal');
    trim.box(dx,.762,0,2.74,.004,.014,white);
    for(const s of [-1,1]){
      trim.box(dx+s*1.36,.762,0,.02,.004,1.525,white);
      trim.box(dx,.762,s*.7525,2.7,.004,.02,white);
      court.box(x,deck+.785,-50+s*.827,.037,.27,.037,leg,'metal');
      court.box(x+s*.88,deck+.035,-50,.115,.07,1.29,leg,'metal');
      for(const side of [-1,1]){
        court.box(x+s*.88,deck+.358,-50+side*.52,.085,.576,.085,leg,'metal');
        trim.beam(dx+s*.88,.18,side*.52,dx+s*.39,.65,side*.52,.04,leg,'metal');
      }
    }
    court.box(x,deck+.836,-50,.015,.152,1.652,0x354752,'metal');
    court.box(x,deck+.912,-50,.02,.015,1.68,white);
  }
  // Four turned stone columns, two tall and two just inside, visible in the school ceremony photo.
  for(const s of [-1,1]){
    for(const [off,z,h,r] of [[5.47,-48.52,3.8,.285],[5.27,-51.67,2.48,.217]]){
      const x=-3+s*off;
      base.cyl(x,apron+h/2,z,r,h,0xc5ac92,'stone');
      for(const [dy,k,len] of [[.084,1.45,.168],[.222,1.30,.111],[.321,1.13,.09],[h-.14,1.08,.087],[h-.024,1.24,.104]])
        base.cyl(x,apron+dy,z,r*k,len,brass,'stone');
    }
    const x=-3+s*5.56;
    for(let k=0;k<=5;k++) base.cyl(x,apron+.56+k*.36,-52-k*.72,.039,1.13,0x34564c,'metal');
    for(let j=0;j<3;j++)
      base.beam(x,apron+.31+j*.4,-52,x,high+.31+j*.4,-55.6,.052,0x3e645b,'metal');
  }

  // Slightly different curtains, split sashes, fanlights and exterior window grilles.
  function frame(a,d,x,y,z,w,h,idx,lights=3,security=false) {
    a.box(x,y,z,w+.14,h+.14,.12,rim,'wall');
    a.box(x,y,z+.064,w,h,.032,glass[idx%6],'glass');
    if(idx%5===1||idx%7===2)
      a.box(x+(idx%2?1:-1)*w*.32,y,z+.09,w*.285,h,.025,idx%2?0xa9bbc1:0x9ca48b,'wall');
    a.box(x,y-h/2-.038,z+.08,w+.24,.08,.28,white,'wall');
    a.box(x,y+h*.29,z+.114,w,.049,.048,white,'metal');
    for (let i=1;i<lights;i++)
      a.box(x+w*(i/lights-.5),y,z+.123,.054,h,.061,white,'metal');
    if(security) for(let j=-2;j<2;j++)
      d.box(x,y+h*j/6,z+.155,w,.022,.035,steel,'metal');
  }

  const f=B.batch('方正楼 · 三段红砖立面',-33,high,-52);
  const fd=B.batch('方正楼 · 窗外细部',-33,high,-52,0,95);
  const tileRed=0x844039;
  const pitch=3.73;
  // Four bays on each side and a raised five-bay central block. Two perforated screens.
  function glazedEaves(x,w,y,z) {
    const reach=1.42, up=.73, edge=z+.6;
    f.box(x,y+.15,z-5.3,w,.33,11.38,0x675754,'stone');
    f.box(x,y+.56,z-5.39,w-.44,.99,9.54,0xa16e43,'stone');
    for(const s of [1,-1]){
      const zz=s>0?edge:z-11.42;
      f.box(x,y+.14,zz,w+.42,.18,.31,white,'wall');
      f.box(x,y+.55,zz-s*reach/2,w+.42,.14,Math.hypot(reach,up),0xc48434,'tile',s*Math.atan2(up,reach));
      f.box(x,y+.97,zz-s*reach,w+.57,.17,.19,0xe8a451,'tile');
      if(s>0) for(let k=0;k<=Math.floor((w+.4)/.177);k++){
        const xx=x-w/2-.2+.177*k;
        fd.beam(xx,y+1.015,zz-reach,xx,y+.284,zz,.071,0xf5bd69,'tile');
      }
    }
    for(const s of [-1,1]){
      const xx=x+s*(w/2+.18);
      f.box(xx,y+.14,z-5.42,.25,.18,12.14,white,'wall');
      f.box(xx-.67*s,y+.55,z-5.42,1.51,.17,11.89,0xca8b3e,'tile',0,0,-s*.48);
    }
    f.box(x,y+1.06,z-5.39,w-2.27,.09,9.31,0x84786c,'stone');
  }
  for(const [center,cols,floors,z] of [[-4.5,4,3,0],[0,5,4,.34],[4.5,4,3,0]]){
    const x=center*pitch,w=cols*pitch,top=floors*3.48+1.42;
    f.box(x,top/2,z-5.45,w,top,10.9,tileRed,'brick');
    f.box(x,.25,z+.027,w,.5,.122,0x74433b,'stone');
    for(let i=0;i<=cols;i++){
      const bx=x-w/2+i*pitch;
      f.box(bx,top/2,z+.091,.32,top,.31,white,'wall');
      f.box(bx,top/2,z+.252,.19,top,.036,0xe8deca,'wall');
    }
    for(let j=1;j<=floors;j++)
      f.box(x,3.48*j,z+.059,w,.148,.166,rim,'wall');
    glazedEaves(x,w,top,z);
  }
  for(let b=-6;b<=6;b++){
    const x=b*pitch,z=Math.abs(b)<=2?.34:0;
    for(let j=0;j<(z===0?3:4);j++){
      const y=2.32+j*3.48, idx=b+6+13*j;
      const screened=Math.abs(b)===2 && (j===1||j===2);
      if(screened) {
        f.box(x,y-.51,z+.021,1.89,3.47,.07,0x393435,'dark');
        for(let i=0;i<=5;i++) f.box(x+(i-2.5)*.352,y-.51,z+.165,.161,3.48,.16,white,'wall');
        for(let i=0;i<=6;i++) f.box(x,y-2.18+i*.551,z+.171,1.905,.229,.16,white,'wall');
        continue;
      }
      frame(f,fd,x,y,z+.047,1.99,1.82,idx,3,j!==1 || idx%2===0);
      if(idx%4!==2){
        const ax=x+(idx%2===1?1:-1)*1.02, ay=y-1.397;
        f.box(ax,ay,z+.286,.835,.56,.431,0xe4dbc7,'metal');
        fd.cyl(ax-.097,ay,z+.506,.213,.042,0x807d72,'metal',Math.PI/2);
        fd.cyl(ax-.097,ay,z+.545,.067,.042,0xa4a399,'metal',Math.PI/2);
        for(let n=-2;n<=2;n++)fd.box(ax-.096,ay+n*.071,z+.543,.364,.02,.027,0xc3bbab,'metal');
        fd.beam(ax+.37,ay,z+.21,ax+.539,ay+.713,z+.165,.034,0xeae3d5,'wall');
      }
    }
  }
  for(const s of [-1,1]){
    const x=6.5*pitch*s;
    f.cyl(x-s*.19,5.92,.351,.061,11.84,0xac9f87,'metal');
    for(let j=1;j<=3;j++)
      f.box(x,j*3.48,-5.45,.19,.159,10.95,rim,'wall');
    for(const z of [-3.6,-7.3,-10.78])f.box(x,5.91,z,.23,11.82,.33,rim,'wall');
  }
  // The right-hand inscription is visible in 篮球场.jpg and matches the
  // published school motto for learning. The hidden left-hand frieze is blank.
  for(let i=0;i<4;i++)f.text((3+i)*pitch,11.15,.198,1.66,1.32,'博学笃行'[i],0xf1ba59);
  for(const x of [-11.2,-7.89]){
    base.cyl(x,high+5.33,-47.49,.044,10.66,steel,'metal');
    base.cyl(x,high+.19,-47.49,.133,.38,brass,'metal')
  }
  // Behind the two ornamented outer pillars a green mesh gate closes the
  // narrower upper flight. The event banner and fabric wraps are temporary.
  for(const x of [-8.19,-3.04,-2.96,2.19])base.box(x,2.39,-51.8,.075,2.6,.082,0x195242,'metal');
  for(const y of [1.2,2.07,3.65])base.box(-3,y,-51.8,10.4,.065,.075,0x26604f,'metal');
  for(let j=0;j<68;j++)rail.box(-8.1+j*.1522,2.41,-51.81,.015,2.42,.02,0x345941,'metal');
  for(let i=0;i<14;i++)rail.box(-3,1.31+i*.169,-51.81,10.32,.016,.018,0x345941,'metal');

  // The library has stepped heights and a deep, folded facade, unlike the brick school offices.
  const l=B.batch('图书馆 · 挑台、双列凹廊和橙色立墙',18,apron,-50);
  const ld=B.batch('图书馆 · 铝窗和栏杆',18,apron,-50,0,95);
  const ivory=0xefe9dc, baked=0xab5334, buff=0xc6b4a1;
  const story=3.5, tower=story*7+.94, wing=story*5+1.29;
  for(let i=0;i<14;i++){
    const x=-6.38+i*1.67;
    l.box(x,-.51,3.996,1.636,.96,.092,0x988b81,'stone');
    l.box(x,.008,4.03,1.665,.089,.215,0xe3d8c7,'stone')
  }
  l.box(0,tower/2,-8.51,13.4,tower,12.58,ivory,'tile');
  l.box(0,tower+.81,-8.2,5.35,1.66,6.6,0xded7c7,'wall');
  l.box(0,tower+1.68,-8.2,5.55,.18,6.83,ivory,'wall');
  function coping(x,z,w,d,y){
    l.box(x,y-.04,z,w-.3,.1,d-.3,0x92877a,'stone');
    for(const s of [-1,1]){
      l.box(x,y+.168,z+s*(d/2-.078),w,.36,.158,ivory,'tile');
      l.box(x+s*(w/2-.078),y+.168,z,.158,.36,d,ivory,'tile');
    }
  }
  coping(0,-7.41,13.42,14.82,tower);
  l.box(0,tower/2,-1.15,1.27,tower,2.4,ivory,'tile');
  l.box(0,tower-.78,-1.18,13.4,1.56,2.38,buff,'tile');
  l.box(0,tower-.095,-.023,13.46,.16,.34,ivory,'tile');
  for(const s of [-1,1]){
    l.box(s*5.504,tower/2,-1.12,2.409,tower,2.24,ivory,'tile');
    l.box(s*6.51,tower/2,.048,.215,tower,.137,buff,'tile');
    for(let j=0;j<7;j++){
      const x=2.49*s,y=story*j;
      l.box(x,y+1.73,-2.14,3.713,3.5,.18,0x716352,'stone');
      frame(l,ld,x,y+1.442,-2.012,2.83,2.69,j+(s>0?1:4),4);
      l.box(x,y+.072,-.959,3.74,.17,2.41,white,'wall');
      l.box(x,y+.679,.154,3.73,1.035,.162,j%3===0?0x93492e:baked,'brick');
      l.box(x,y+1.214,.157,3.746,.066,.213,white,'wall');
      l.box(x,y+1.531,.162,3.736,.052,.082,steel,'metal');
      for(let k=-2;k<=2;k++)
        ld.box(x+.818*k,y+1.373,.154,.038,.34,.044,steel,'metal');
    }
  }
  // Upper wing windows turn onto the court as four groups of narrow lights.
  l.box(11.57,wing/2,-9.6,9.78,wing,11.46,ivory,'tile');
  coping(11.57,-9.6,9.78,11.46,wing);
  for(let i=0;i<5;i++){
    const y=i*story;
    l.box(10.815,y+.735,-3.774,8.13,1.332,.218,0xb8653a,'tile');
    for(let k=0;k<2;k++){
      const x=8.74+4.074*k;
      frame(l,ld,x,y+2.425,-3.705,3.712,1.817,i+2*k,5);
    }
    l.box(10.733,y+3.468,-3.677,8.196,.124,.39,white,'wall');
  }
  l.box(15.7,wing/2,-3.772,1.608,wing,.304,ivory,'tile');
  l.box(10.91,wing-.292,-3.796,8.51,.36,.139,0xe3dbcf,'tile');

  // Against the left wing the deep orange panel sits behind a full-height white return.
  l.box(-10.31,wing/2,-8.91,7.36,wing,13.731,0xe4ddce,'tile');
  l.box(-10.31,wing/2,-1.036,7.36,wing,2.067,ivory,'tile');
  l.box(-10.31,wing/2-.06,.017,4.296,wing-2.79,.084,0xd57537,'wall');
  for(const s of [-1,1]){
    l.box(-10.31+s*2.9,wing/2,.48,1.548,wing,1.078,ivory,'tile');
    l.box(-10.31+s*2.125,wing/2,.475,.052,wing-2.75,.932,0xb7835a,'wall');
  }
  l.box(-10.31,wing-.713,.477,7.363,1.426,1.095,ivory,'tile');
  l.box(-10.31,.793,.444,4.31,1.59,1.14,0xb66940,'brick');
  l.box(-10.31,wing+.014,.32,7.46,.178,1.576,white,'wall');
  coping(-10.31,-7.433,7.37,16.58,wing);
  for(let i=0;i<5;i++){
    const y=.39+i*story;
    l.box(-14.022,y+1.712,-5.58,.124,1.826,4.82,0x506169,'glass');
    for(let m=-3;m<=3;m++)
      ld.box(-14.125,y+1.712,-5.58+m*.777,.103,1.9,.062,rim,'metal');
    l.box(-14.101,y+.809,-5.58,.264,.127,5.02,white,'wall');
    l.box(-14.101,y+2.257,-5.58,.124,.065,4.93,white,'metal');
  }
  for(const x of [-13.89,-6.88,6.864,16.28])
    ld.cyl(x,wing/2,x<0?1.09:-3.56,.055,wing,0xb3a38e,'metal');
};
