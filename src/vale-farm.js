// Hand-built mill, timber framing, village chapel and harvested fields.
window.buildValeFarm=function(e){
 const {pi,tau,sin,cos,rnd,pick,far,land,blades,frame,grassHeight:H,pine,crown,shadow,spray}=e;
 const oak=0x875035,wood=0x562e23,larch=0xb77843,chalk=0xffefce,linen=0xfff0bc,
   tile=0xd8562b,slate=0x2d4550,green=0x196050;
 function windowBay(f,u,v,z,w,h,panels=true){
   const b=f.local(u,v,z);
   b.box(0,0,0,w+.12,h+.12,.071,wood);
   b.box(0,0,.052,w,h,.05,0x243945);
   b.poly([[-w/2,-h/2,.081],[w/2,-h/2,.081],[w/2,h/2,.081],[-w/2,h/2,.081]],0x466573,[.14,.24,1.37,.96]);
   b.poly([[-w*.45,h*.41,.083],[-w*.19,h*.41,.083],[w*.31,-h*.35,.083],[w*.24,-h*.36,.083]],0x536c7d,[1.26,.94,.18,.23]);
   for(const s of [-1,1])b.box(s*(w*.5+.047),0,.085,.081,h+.17,.128,oak);
   b.box(0,h*.5+.067,.111,w+.35,.155,.245,oak);
   b.box(0,-h/2-.055,.088,w+.27,.114,.21,larch);
   b.box(0,.1,.091,w,.047,.035,linen);b.box(0,0,.091,.052,h,.035,linen);
   if(panels)for(const s of [-1,1]){
     b.box(s*(w*.73+.065),0,.017,w*.45,h,.1,green);
     for(let i=0;i<8;i++)b.box(s*(w*.73+.065),h*(i-3.5)*.117,.076,w*.37,.022,.021,0x297460);
     for(const t of [-1,1])b.box(s*(w*.73+.065),h*.33*t,.089,w*.44,.054,.047,0x468f68)
   }
 }
 // The rotating assembly clears the tower and gallery along the full arc.
 const x=-14.4,z=-16.6,y=H(x,z)-.23,angle=.39;
 const mill=far.local(x,y,z,angle);
 shadow(x,z,5.6,4.7);
 mill.turn(0,0,0,[[0,3.54],[.58,3.47,0x998474],[4.12,2.77],[4.4,2.79,oak],[9.96,2.16],
   [10.22,2.5,wood],[10.49,2.49,tile],[11.38,1.98,0xe46c37],[12.04,.94,tile],[12.57,.14,0xab4026],
   [13,.075,wood],[13.2,0,0xffd867]],chalk,32);
 for(let i=0;i<32;i++){
   const a=tau*i/32,f=mill.local(0,0,0,a);
   f.beam(0,10.43,0,11.31,2.05,.072,.052,0xb64c2e);
   f.box(0,4.29,3.28,.75,.22,1.22,oak);
   f.box(0,4.78,3.79,.084,1.12,.084,wood);
   for(const v of [4.57,5.23])f.box(0,v,3.8,.795,.098,.11,larch);
   if(i%2===0)f.local(0,0,0,pi/2).beam(2.84,3.08,3.76,4.21,0,.175,.16,wood);
   if(i%5===0)windowBay(f,0,7.44,2.46,.63,1.15,false);
   if(i%6===0&&i!==0)windowBay(f,0,1.99,3.26,.68,1.18,false);
   for(let j=0;j<4;j++){
     const v=rnd(.74,9.85),r=v<4.2?3.58-v*.196:3.26-v*.111;
     f.box(rnd(-.15,.15),v,r,.29,.12,.068,pick([0xe5ca9e,0xe4c6a9,0xf4ddba]))
   }
 }
 for(const v of [10.8,11.12,11.46,11.75]){
   const r=v<11.38?2.54-(v-10.49)*.59:2.03-(v-11.38)*1.57;
   mill.turn(0,v,0,[[0,r],[.068,r-.015]],0x9e3923,32)
 }
 mill.box(0,1.2,3.41,1.62,2.52,.42,wood);mill.box(0,1.18,3.66,1.32,2.3,.12,green);
 mill.box(0,2.56,3.57,2.05,.18,1.02,tile);
 for(const v of [.44,1.89])mill.box(0,v,3.75,1.33,.11,.08,oak);
 mill.beam(-.56,.44,.56,1.89,3.78,.11,.055,larch);
 for(let j=0;j<54;j++){
   const a=rnd(.49,1.31),v=rnd(.33,6.8),r=v<4.2?3.55-v*.19:3.29-v*.11;
   spray(...mill.at(sin(a)*r,v,cos(a)*r),.86,1.14,a+angle,.08,a,v%2<.35?1:0,0xb5e479,1.04)
 }
 // A sloping driveshaft puts the bottom tip in front of the rail.
 const rotor=frame(blades);
 for(let i=0;i<4;i++){
   const f=rotor.local(0,0,0,0,pi*.5*i);
   f.box(.0,3.13,0,.17,6.39,.155,wood);
   f.box(.0,3.24,.088,.071,6.2,.04,larch);
   for(const u of [-.26,1.09])f.box(u,3.94,0,.073,4.57,.078,oak);
   for(let j=0;j<12;j++){
     const v=1.72+j*.41;
     f.box(.426,v,.029,1.54,.06,.073,wood);
     if(j===11)continue;
     // Stitched sail segments, billowed forward between spars.
     const sail=j%3?0xffefbf:0xffe6af;
     f.poly([[.05,v+.02,.08],[1.04,v+.02,.08],[1.04,v+.205,.136],[.05,v+.205,.136]],sail,[.87,.88,1.1,1.08]);
     f.poly([[.05,v+.205,.136],[1.04,v+.205,.136],[1.04,v+.404,.08],[.05,v+.404,.08]],sail,[1.06,1.06,.96,.96])
   }
   f.beam(-.2,.41,0,1.38,.13,.076,.059,larch)
 }
 const spinner=blades.finish('lattice sails');
 const hub=mill.at(0,10.02,3.8);spinner.position.set(...hub);
 spinner.rotation.order='YXZ';spinner.rotation.y=angle;spinner.rotation.x=-.117;
 for(const [w,u,col] of [[.62,3.15,wood],[.55,3.95,oak],[.33,4.22,0xe5af55],[.19,4.33,slate]])
   mill.box(0,10.02,u,w*1.35,w*1.35,u<3.8?2:.22,col);

 function home(x,z,yaw,w,h,depth,roof=tile,plaster=chalk){
   const y=H(x,z)-.48,f=far.local(x,y,z,yaw),a=w*.5,b=depth*.5,r=w*.38;
   shadow(x,z,w*.82,depth*.78);shadow(x+w*.48,z-depth*.21,w*.76,depth*.66);
   f.box(0,h/2,0,w,h,depth,plaster);f.box(0,-.56,0,w+.14,2.98,depth+.12,0x99836c);
   for(const s of [-1,1]){
     const g=f.local(0,0,s*b,s===1?0:pi);
     g.poly([[-a,h,0],[a,h,0],[0,h+r,0]],plaster,[.89,.9,.57]);
     g.box(0,h,.04,w+.16,.17,.13,wood);
     for(const u of [-a,0,a]){
       g.box(u,h/2,.045,.15,h,.15,oak);
       if(u)g.beam(u,h-.05,0,h+r,.097,.18,.17,wood)
     }
     g.box(0,h+r/2,.02,.15,r,.15,wood);
     for(const t of [-1,1]){
       g.beam(t*a*.36,h+.05,t*a*.68,h+r*.33,.079,.114,.14,oak);
       if(h>4)windowBay(g,t*a*.5,h-1.11,0,w*.126,1.04);
       if(h>3.74)g.box(0,2.85,.055,w,.16,.13,wood);
       windowBay(g,t*a*.62,1.78,0,w*.117,1.01)
     }
     g.box(0,1.49,.08,1.13,2.3,.13,wood);g.box(0,1.47,.16,.934,2.22,.11,green);
     g.box(0,2.68,.22,1.63,.19,.72,roof);
     for(let j=0;j<4;j++)g.box(0,.69-j*.159,.34+j*.34,1.75,.41,.42,0xaca18c);
     for(const t of [-1,1]){
       const x=t*a*.62;
       g.box(x,1.09,.29,1.45,.31,.4,oak);
       for(let j=0;j<8;j++){
         const p=g.at(x+(j-3.5)*.177,1.25,.36);
         crown(...p,.2,.17,.19,0x478534,5);
         crown(p[0],p[1]+.171,p[2],.109,.086,.093,j%2?0xff4434:0xffe6bc,5)
       }
     }
     const side=f.local(s*a,0,0,s*pi/2);
     for(let i=-1;i<=1;i++)windowBay(side,i*b*.63,1.89,0,.79,1.1);
     if(h>4)for(let i=-1;i<=1;i++)windowBay(side,i*b*.63,h-1.11,0,.79,1.1);
     for(const j of [-1,0,1])side.box(0,h-j*.121,.096,depth+.81,.087,.24,j?oak:wood);
     for(let j=-4;j<=4;j++)side.beam(j*b*.24,h-.57,j*b*.24+.062,h-.12,.17,.082,.15,wood);
     const slope=f.local(s*a*.54,h+r*.46,0,0,-s*Math.atan2(r,a));
     const width=Math.hypot(a,r)*1.145;
     slope.box(0,0,0,width,.19,depth+.94,roof);
     for(let i=0;i<11;i++)slope.box((i/10-.5)*width,.098,0,.049,.043,depth+.95,0xab482e);
     for(let i=0;i<16;i++)slope.box(0,.099,(i/15-.5)*(depth+.92),width,.047,.05,0xe67b42)
   }
   f.box(0,h+r+.076,0,.25,.19,depth+1.14,0x9e3d25);
   f.box(-a*.57,h+r*.61,-b*.34,.77,r+.64,.7,plaster);f.box(-a*.57,h+r*1.11+.32,-b*.34,.94,.18,.93,wood)
 }
 home(-20.4,-9.6,.89,7.54,4.84,7.3);
 home(-25.8,2.7,1.83,6.81,4.06,6.35,0xc84828,0xffdda0);
 home(-22.8,16,2.2,7.2,4.95,7.7);
 home(-9,-32,.04,5.62,4.2,6.7);home(-2.2,-44,-.37,5.82,3.76,5.4);
 home(25.5,8,-1.69,7.5,5.04,8,0xc84526);home(24.8,19.5,-2.62,6.1,4.43,6.6);
 home(-10.9,27.8,2.67,7,5.46,8,0xb94126);
 home(.74,33.2,-pi,7.46,5.62,12,slate);home(16,39,-2.3,6.18,4,7);
 const tower=far.local(4.6,H(4.6,28.2)-.43,28.2,pi);
 tower.box(0,4.28,0,3.74,12.56,3.74,chalk);
 tower.box(0,-.63,0,3.88,3.16,3.88,0x96897d);
 tower.box(0,1.73,1.9,1.7,2.84,.18,wood);
 tower.box(0,1.66,2,1.39,2.61,.12,green);
 tower.box(0,3.25,2.12,2.08,.24,.71,slate);
 for(let i=0;i<4;i++){
   const f=tower.local(0,0,0,i*pi/2);
   for(const s of [-1,1])windowBay(f,s*.52,8.94,1.84,.64,1.65,false);
   for(let j=0;j<12;j++){
     const a=j*tau/12,b=a+tau/12;
     f.poly([[0,6.49,1.91],[sin(a)*.94,6.49+cos(a)*.94,1.91],[sin(b)*.94,6.49+cos(b)*.94,1.91]],slate);
     f.box(sin(a)*.812,6.49+cos(a)*.812,1.93,.074,.112,.05,linen)
   }
   f.beam(0,6.49,.47,6.84,1.94,.075,.04,linen);f.beam(0,6.49,-.43,6.44,1.94,.075,.04,linen)
 }
 tower.turn(0,10.36,0,[[0,3.29],[.19,3.29],[1.15,2.17],[6.26,.01]],slate,4,pi/4);
 tower.box(0,16.9,0,.09,1,.09,oak);tower.box(0,17.13,0,.67,.08,.08,oak);
 for(const [u,v,h] of [[-9.5,-22,8],[-18,-20,9],[-21,-17,9],[-17,1,7],[-19,3.1,8.6],[19,9,7],[20,12,5],[21,13.8,7.4],[-14,21,8.4],[-4,29,9],[7,28,8],[9,27,6.7],[10,26,6.2],[11,-19,7]]){
   pine(u,H(u,v)-.13,v,h,true)
 }
 function bale(x,z,yaw){
   const f=far.local(x,H(x,z)+.69,z,yaw);
   shadow(x,z,1.45,1.18);
   for(let i=0;i<18;i++){
     const a=i*tau/18,b=a+tau/18;
     const p=(t,d,r=.76)=>[cos(t)*r,sin(t)*r,d];
     for(const s of [-1,1]){
       f.poly([[0,0,s*.77],p(a,s*.77),p(b,s*.77)],0xe7a533,.84);
       for(const r of [.22,.42,.61,.725])f.poly([p(a,s*.78,r),p(b,s*.78,r),p(b,s*.78,r-.039),p(a,s*.78,r-.039)],0xffd560)
     }
     f.poly([p(a,-.76),p(b,-.76),p(b,.76),p(a,.76)],0xf2bb43,.8+.36*sin(a));
     for(const d of [-.44,.44])f.poly([p(a,d,.77),p(b,d,.77),p(b,d+.06,.77),p(a,d+.06,.77)],0x986029)
   }
 }
 for(const [u,v] of [[-7.9,-12],[-5.3,-14.5],[-10.4,-9],[-30,10],[4,23],[7.5,24],[6.74,26],[18,30],[-16,9]])bale(u,v,rnd(-1.3,1.3));
 // Short, hand-staggered heads of wheat catch the sun below the mill.
 for(let i=0;i<4800;i++){
   const u=rnd(-18,-3.5),v=rnd(-13,-6.7),g=H(u,v),h=rnd(.43,.88)+.068*cos(u*4+v);
   const p=[u+.14,g+h,v],c=pick([0xffdb63,0xffd351,0xe7a632,0xf7be38]);
   land.face([[u-.062,g-.18,v],[u+.085,g-.18,v],p],c,[.56,.68,1.22]);
   land.face([[u+.04,g+h*.74,v],[u+.19,g+h*.72,v],[u+.21,g+h+.15,v]],c,1.17)
 }
 // Low, stepped garden walls separate the cottages from the pasture.
 // Follow the elevation for each block so the foot remains buried.
 function gardenWall(x,z,a,length){
   const f=far.local(x,0,z,a);
   for(let j=0;j<length;j++){
     const [u,,v]=f.at(j*.68,0,0),h=H(u,v)+.66;
     f.box(j*.68,h-.66,0,.68,1.32,.48,0x998474);
     f.box(j*.68,h,0,.676,.125,.565,0xaca18c);
     if(j%6===0){
       f.box(j*.68,h-.16,0,.49,.93,.58,0x96897d);
       f.box(j*.68,h+.31,0,.58,.13,.69,0xaca18c)
     }
     shadow(u,v,.83,.5);
     for(let k=0;k<2;k++){
       const p=f.at(j*.68+.27*k,h-.42,.313);
       spray(...p,1.02,rnd(.67,1.25),a+.41*k,.18,rnd(-.3,.3),j%7===1?1:0,0xacca79,.83);
       spray(p[0],h-.52,p[2],.93,.55,a,.27,.15,3,0xe5edab,1)
     }
   }
 }
 gardenWall(17.6,-1.7,-pi/2,11);gardenWall(17.6,8.5,-pi/2,14);
 gardenWall(-17.4,14.4,pi/2,16);gardenWall(-17.4,.62,pi/2,10);
 gardenWall(15.6,21.1,pi,15);gardenWall(-3.2,21.1,pi,17);
 // Extra timbers at the lower gallery and leafy vines by the entrance.
 for(let i=0;i<16;i++){
   const f=mill.local(0,0,0,tau*i/16);
   f.box(0,4.17,3.54,.168,.17,.94,wood);
   f.box(0,4.42,3.79,.154,.095,.15,larch)
 }
 for(let j=0;j<58;j++){
   const h=.36+j*.065,a=.46+.14*sin(h*1.76)+rnd(-.11,.12);
   const r=3.68-h*.198;
   spray(...mill.at(sin(a)*r,h,cos(a)*r),.71,.69,angle+a,.06,rnd(-1,1),j%6?0:1,0xadd579,.91)
 }
 return t=>{spinner.rotation.z=1.19-t*.125}
};
