// North elevation. Dimensions fitted to the school photographs in docs/baita-references.md.
// The raised terrace and the lower apron are separate levels in the view from the court.
window.buildBaitaNorth = function (B,T,district) {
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
  fangzhengRelief(T,district,base);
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
  // DSC09715 shows a low court in the gap and a higher flight on the right.
  // Leave the opening between the library and the peach gable unobstructed.
  const deck=.42,court=B.batch('图书馆东 · 乒乓球平台和两段石阶');
  const trim=B.batch('乒乓球台 · 边线与网带',0,0,0);
  court.box(40.9,.155,-50.31,12.8,.47,8.48,0x696460,'stone');
  court.box(40.9,.395,-50.31,12.8,.05,8.48,0x89857e,'paving');
  court.box(53.8,.425,-50.79,13,.95,7.52,0x94867b,'paving');
  court.box(40.8,.38,-55.89,12.6,.86,2.7,0x594635,'stone');
  court.box(40.83,.64,-54.57,12.65,.44,.17,0xb7ae9c,'stone');
  function granite(x1,x2,front,back,count,rise,shade){
    const w=x2-x1,depth=(front-back)/count;
    for(let i=0;i<count;i++){
      const y=(i+1)*rise,z=front-i*depth;
      court.box(x1+w/2,y/2-.05,z-depth/2,w,y,depth,shade,'stone');
      const n=Math.ceil(w/1.26),step=w/n;
      for(let j=0;j<n;j++)
        court.box(x1+(j+.5)*step,y-.027,z-depth/2+.011,step-.012,.054,depth+.019,
          [0x948b81,0x8c867d,0x837d77,0x998e84][(j+3*i)%4],'stone');
      court.box(x1+w/2,y-.019,z+.024,w,.021,.015,0xc0b29c,'stone')
    }
  }
  granite(34.5,47.3,-45.37,-46.07,2,.21,0x605850);
  granite(47.3,60.3,-45.37,-47.03,5,.18,0x524e42);
  court.box(47.275,.65,-50.4,.15,.51,7.33,0x787263,'stone');
  court.box(34.56,.75,-50.55,.14,.66,9,0x9c9487,'stone');
  court.box(34.56,1.08,-50.55,.19,.05,9.04,0xd4cabb,'stone');
  // Grey boundary and bushy verge start after the ground-floor doors.
  court.box(62.65,1.405,-46,4.7,2.91,.44,0x999582,'stone');
  court.box(62.65,2.9,-46,4.77,.12,.57,0xbcb7a5,'stone');
  court.box(60.32,1.4,-50.38,.26,2.9,8.72,0x938e7d,'stone');
  // Open steel frame in front of the steps, outside the playing lines.
  for(const z of [-44.55,-46.48]){
    for(const x of [52.7,56.35,60]){
      const foot=z<-46?.54:-.05;
      court.cyl(x,(3.49+foot)/2,z,.033,3.49-foot,0x9b9e97,'metal');
      if(z>-46)court.beam(x,3.49,z,x,3.49,-46.48,.065,steel,'metal')
    }
    court.box(56.35,3.49,z,7.38,.071,.071,steel,'metal')
  }
  // Three provisional tables with an aisle instead of a line across the doorway.
  for(const [x,z] of [[37.4,-48.35],[43.52,-48.35],[40.6,-52.34]]){
    const blue=0x326680,leg=0x1d4b52,y=deck+.76;
    court.box(x,y-.033,z,2.74,.066,1.525,blue,'metal');
    court.box(x,y-.093,z,2.66,.054,1.46,leg,'metal');
    trim.box(x,y+.002,z,2.74,.004,.014,white);
    for(const s of [-1,1]){
      trim.box(x+s*1.36,y+.002,z,.02,.004,1.525,white);
      trim.box(x,y+.002,z+s*.7525,2.7,.004,.02,white);
      court.box(x,y+.025,z+s*.827,.037,.27,.037,leg,'metal');
      court.box(x+s*.88,deck+.035,z,.115,.07,1.29,leg,'metal');
      for(const side of [-1,1]){
        court.box(x+s*.88,deck+.358,z+side*.52,.085,.576,.085,leg,'metal');
        trim.beam(x+s*.88,deck+.18,z+side*.52,x+s*.39,deck+.65,z+side*.52,.04,leg,'metal');
      }
    }
    court.box(x,y+.076,z,.015,.152,1.652,0x354752,'metal');
    court.box(x,y+.152,z,.02,.015,1.68,white);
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
    B.reveal(d,x,y,z+.083,w,h,white);
    if(idx%5===1||idx%7===2)
      a.box(x+(idx%2?1:-1)*w*.32,y,z+.09,w*.285,h,.025,idx%2?0xa9bbc1:0x9ca48b,'glass');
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
      fd.box(x,y+.022,zz-s*.065,w+.28,.08,.23,0xa28e79,'stone');
      fd.box(x,y+.236,zz+s*.124,w+.48,.051,.172,0xa6672b,'tile');
      f.box(x,y+.55,zz-s*reach/2,w+.42,.14,Math.hypot(reach,up),0xc48434,'tile',s*Math.atan2(up,reach));
      f.box(x,y+.97,zz-s*reach,w+.57,.17,.19,0xe8a451,'tile');
      if(s>0) for(let k=0;k<=Math.floor((w+.4)/.177);k++){
        const xx=x-w/2-.2+.177*k;
        fd.cyl(xx,y+.648,zz-reach/2,.055,Math.hypot(reach,up)+.08,0xe3aa5b,'tile',-Math.atan2(reach,up));
        fd.cyl(xx,y+.277,zz+.018,.062,.054,0xb17834,'tile',Math.PI/2);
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
        B.grille(fd,ax-.097,ay,z+.54,.202);
        fd.cyl(ax-.097,ay,z+.545,.067,.042,0xa4a399,'metal',Math.PI/2);
        for(const s of [-1,1])fd.beam(ax+.308*s,ay-.275,z+.435,ax+.308*s,ay-.483,z+.089,.031,0x7d7266,'metal');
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
    ld.box(s*4.302,tower*.5,-.294,.126,tower,.732,0xd8cbbc,'tile');
    ld.box(s*4.375,tower*.5,.02,.106,tower,.122,0xe8decf,'tile');
    l.box(s*6.51,tower/2,.048,.215,tower,.137,buff,'tile');
    for(let j=0;j<7;j++){
      const x=2.49*s,y=story*j;
      l.box(x,y+1.73,-2.14,3.713,3.5,.18,0x716352,'stone');
      frame(l,ld,x,y+1.442,-2.012,2.83,2.69,j+(s>0?1:4),4);
      l.box(x,y+.072,-.959,3.74,.17,2.41,white,'wall');
      for(const sign of [-1,1])ld.box(x+sign*1.727,y+1.81,-1.771,.164,3.37,.568,0xd8c9b8,'tile');
      ld.box(x,y-.027,.167,3.68,.041,.093,0x988473,'stone');
      ld.box(x,y+1.162,.24,3.71,.033,.039,0x5a4134,'metal');
      for(const side of [-1,1]){
        ld.box(x+1.81*side,y+1.88,-1.02,.087,3.49,2.16,buff,'tile');
        ld.box(x+1.81*side,y+1.37,.158,.068,.37,.075,steel,'metal');
      }
      l.box(x,y+.679,.154,3.73,1.035,.162,j%3===0?0x93492e:baked,'brick');
      l.box(x,y+1.214,.157,3.746,.066,.213,white,'wall');
      l.box(x,y+1.531,.162,3.736,.052,.082,steel,'metal');
      for(let k=-2;k<=2;k++)
        ld.box(x+.818*k,y+1.373,.154,.038,.34,.044,steel,'metal');
    }
  }
  // The library end has wide strips of windows between tiled vertical returns.
  // Leave the warm flank and its narrow strip of white tiles visible from court 2.
  const h=wing,corner=15.04;
  l.box(11.57,h/2,-8.07,9.78,h,12.76,ivory,'tile');
  coping(11.57,-8.07,9.78,12.76,h);
  l.box(16.477,h*.5,-4.65,.083,h-.21,4.21,0xc17b62,'tile');
  l.box(16.518,h*.5,-6.84,.137,h,.35,ivory,'tile');
  l.box(11.07,h*.5,-1.34,.59,h,.74,ivory,'tile');
  l.box(15.53,h*.5,-1.305,1.94,h,.78,ivory,'tile');
  for(let i=0;i<5;i++){
    const y=i*story;
    l.box(10.73,y+.628,-1.56,8.05,1.255,.27,i===0?ivory:0xc57960,'tile');
    for(let k=0;k<2;k++){
      const x=8.71+4.074*k;
      frame(l,ld,x,y+2.32,-1.535,3.54,1.96,i+2*k,4);
      if(i===1){
        for(let m=-11;m<=11;m++)ld.box(x+m*.155,y+2.25,-1.165,.024,2.14,.033,0x928f86,'metal');
        for(const v of [1.19,2.52,3.32])l.box(x,y+v,-1.165,3.62,.043,.058,steel,'metal')
      }else if(i>1 && (k||i===3)){
        const u=x+1.23;
        l.box(u,y+.967,-1.134,.87,.61,.51,white,'metal');
        B.grille(ld,u-.085,y+.97,-.826,.224);
        ld.cyl(u-.085,y+.97,-.859,.23,.041,0x67696a,'metal',Math.PI/2);
        ld.cyl(u-.085,y+.97,-.813,.061,.027,0xc1bcb2,'metal',Math.PI/2);
        ld.beam(u+.42,y+.81,-1.036,u+.53,y+1.31,-1.423,.054,white)
      }
    }
    l.box(10.733,y+3.45,-1.385,8.196,.13,.43,white,'wall');
    // White tiled corner and the blank salmon return in the photograph.
    l.box(corner,y+1.75,-.936,.68,3.5,.1,ivory,'tile');
  }
  l.box(10.91,wing-.292,-1.61,8.51,.36,.19,0xe3dbcf,'tile');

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
