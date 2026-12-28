// Background only. Match the broken skyline and the photographed elevations
// on the east lane and behind the terrace. No guessed school names or signage.
window.buildBaitaBlocks=function(B){
 const white=0xe6e1d6, dark=0x5c6366,trim=0xc6beb1;
 const paint=[0xd1c2a8,0xcac1b2,0xdbd1be,0xac9f92,0xc2b1a2,0xb9ac94];
 const pane=[0x3c474c,0x596062,0x7d817c,0x4e5658,0x383c3c,0x767471,0x45535b];
 const east=B.batch('东界 · 树带矮墙与沿街围墙');
 east.box(69.7,1.51,-3.5,.4,3.04,88,0xb9b09b,'stone');
 east.box(69.7,3.06,-3.5,.6,.14,88,0xe2dece,'stone');
 east.box(67.91,.23,-3.5,3.88,.5,87.6,0x5c6e38,'dark');
 east.box(65.93,.19,-3.5,.21,.4,87.6,0xeeeadd);
 for(let i=0;i<20;i++)east.box(69.45,1.59,i*4.5-46,.66,3.2,.53,0xe0d5c1);
 east.box(68,1.95,-46,6,3.91,.44,0x9c9b82,'stone');
 east.box(68,3.94,-46,6,.14,.53,white);
 // Long, pale block with the stepped end seen through the north opening.
 const north=B.batch('平台后方 · 白色阶梯立面',-3,2.8,-84);
 north.box(0,-1.45,3.8,88,2.86,8,0x938776,'stone');
 for(const [x,z,n,angle] of [[-25,0,10,0],[12,.9,10,0],[40,-3,6,.58]]){
   const b=B.batch('北侧远楼',x,2.77,z-84,angle),w=n*3.55;
   b.box(0,14.65,-7,w,29.3,14,0xe5e4d8);
   b.box(0,29.3,-7,w+.28,.26,14.37,white);
   b.box(-w*.26,30.18,-5.7,5.6,1.83,6.6,0xdedacc);
   for(let j=0;j<9;j++){
     const y=1.86+3.1*j;
     if(angle){
       b.box(0,y,.07,w-3,1.47,.24,0x435762,'glass');
       for(let i=0;i<12;i++)b.box((i-5.5)*1.44,y,.21,.073,1.49,.14,white)
     }else for(let i=0;i<n;i++){
       const u=(i+.5-n*.5)*3.55;
       b.box(u,y,.08,i===4?1.13:2.33,1.56,.19,pane[(i*j+i)%7],'glass');
       b.box(u,y,.21,.097,1.57,.14,white);
       if(i%3===0)b.box(u+1.27,y-.87,.31,.76,.53,.55,trim)
     }
     b.box(0,y-.92,.14,w,.14,.36,white)
   }
 }
 // Projection and glazing of the residential edges vary even along one block.
 function street(x,z,rot,bays,levels,type){
   const a=B.batch('街巷 · 错层阳台',x,0,z,rot),d=B.batch('街巷 · 窗栏',x,0,z,rot,104);
   const p=3.37,h=levels*3.07+.66,w=bays*p,c=paint[type%6];
   a.box(0,h/2,-6.14,w,h,12.28,c);
   a.box(0,h,-6.14,w+.23,.29,12.52,0xa4998d,'stone');
   a.box(-.25*w,h+1.21,-4.8,4.87,2.33,6.14,c);
   a.box(-.25*w,h+2.42,-4.8,5.27,.13,6.46,type===2?0x597789:0x938679,'metal');
   for(const s of [-1,1]){
     a.box(s*(w/2-.216),h/2,.081,.21,h,.23,white);
     a.cyl(s*(w/2-.63),h/2,.137,.067,h,0x938977,'metal');
     if(type%2)for(let k=0;k<levels;k++){
       a.box(s*w/2,1.8+k*3.07,-5,.08,1.32,1.71,dark,'glass');
       a.box(s*w/2,1.8+k*3.07,-5,.116,1.32,.08,trim);
     }
   }
   for(let i=0;i<bays;i++){
     const u=(i+.5-bays*.5)*p,balcony=(i+type)%4===0;
     if(type===1&&i%3===0)a.box(u,h/2,.04,p-.45,h,.12,0x8c5140,'brick');
     for(let j=0;j<levels;j++){
       const k=i*41+j*7+type, y=1.81+j*3.07,tint=pane[(i*3+j*j+type)%7];
       const width=balcony?2.59:k%3?1.96:1.55;
       a.box(u,y,.116,width,1.59,.131,tint,'glass');
       d.box(u,y,.202,.069,1.63,.068,white);
       d.box(u,y+.451,.202,width,.058,.068,white);
       a.box(u,y-.857,.139,width+.27,.11,.44,trim);
       if(balcony){
         a.box(u,y-1.719,.694,p-.09,.18,1.53,white);
         a.box(u,y-1.21,1.37,p-.13,1.08,.14,k%3?trim:0x917463);
         for(const s of [-1,1])a.box(u+s*1.53,y-.31,.77,.13,3.03,1.55,c);
         if(k%3!==0){
           a.box(u,y+.193,1.31,2.94,1.75,.13,tint,'glass');
           for(let m=-2;m<=2;m++)d.box(u+m*.5,y+.13,1.411,.05,1.86,.05,white);
           d.box(u,y+.682,1.418,3.1,.07,.07,white)
         }else d.box(u,y-.357,1.42,3.16,.093,.09,dark,'metal')
       }else if(k%4===0){
         a.box(u+.82,y-1.28,.302,.813,.561,.61,white);
         d.box(u+.78,y-1.28,.63,.54,.39,.033,0x807d72,'metal')
       }
     }
   }
 }
 // Terrace neighbours. Match the stepped, caged balconies and banded
 // orange gable in the player photo. Dimensions and rear faces approximate.
 function apartments(x,z,w,levels,corner){
   const a=B.batch('平台后居民楼 · 架空层与阳台',x,0,z);
   const d=B.batch('平台后居民楼 · 防护窗与外机',x,0,z,0,90);
   const pitch=3.03,base=3.33,h=base+pitch*levels,r=w/2;
   const wall=corner?0xcf846d:0xeee7d7,red=corner?0xcc735d:0x974942;
   const edge=0xeee7d9,metal=0xbcbeb6,bw=corner?4.1:4.47;
   a.box(0,base/2,-6.11,w,base,8.48,0x938878);
   a.box(0,(h+base)/2,-5.18,w,h-base,10.36,wall);
   for(const u of [-r+.25,-r+bw,r-bw,r-.25]){
     a.box(u,base/2,.11,.44,base,.54,0xcac1b2);
     a.box(u,.56,.11,.52,1.12,.62,0x847970,'stone');
   }
   for(const u of [-r+bw/2,0,r-bw/2]){
     a.box(u,1.33,-1.84,3.49,2.65,.12,0x354144,'glass');
     a.box(u,1.32,-1.735,.11,2.64,.11,metal)
   }
   a.box(0,h+.34,-5.18,w,.68,10.36,wall);
   a.box(0,h+.72,-5.18,w+.32,.15,10.68,edge);
   a.box(-1.38,h+1.57,-6.36,4.27,2.31,4.38,0xc4b49f);
   a.box(-1.38,h+2.75,-6.36,4.55,.14,4.64,trim);
   // Blank gable with thin bands, runoff stains and a downpipe.
   for(let j=0;j<=levels;j+=2)
     a.box(-r-.033,base+j*pitch,-5.18,.087,.108,10.36,edge);
   for(let i=0;i<15;i++){
     const len=.65+((i*13)%17)*.19;
     d.box(-r-.014,h+.67-len/2,-9.6+i*.34,.031,len,.056+(i%4)*.042,corner?0xb87a68:0xd9d3c5)
   }
   a.cyl(-r-.088,h/2,-8.7,.079,h,0xaaa18d,'metal');
   for(let j=0;j<levels;j++){
     const y=base+j*pitch;
     if(!corner)a.box(0,y+1.5,.05,w-bw*2,2.93,.12,red,'brick');
     for(const s of [-1,1]){
       const u=s*(r-bw/2),k=j+(s>0?1:0),tint=pane[(k*3+2)%7];
       const out=k%3===0?1.46:1.26;
       const wrap=corner&&s<0;
       const span=bw+(wrap?1.17:0),mid=u-(wrap?.585:0);
       a.box(mid,y,.845,span,.19,1.69,edge);
       if(j===levels-1)a.box(mid,y+pitch,.845,span,.19,1.69,edge);
       a.box(mid,y+.49,out,span,.91,.17,red);
       a.box(mid,y+.96,out,span,.095,.23,edge);
       a.box(mid,y+2.84,out,span,.29,.2,red);
       a.box(u,y+1.5,.134,bw-.38,2.57,.14,tint,'glass');
       if(k%4!==2)a.box(mid,y+1.84,out-.133,span-.1,1.75,.096,tint,'glass');
       for(const side of [-1,1])a.box(mid+side*(span/2-.078),y+1.52,out,.155,2.86,.24,edge);
       for(let m=-2;m<=2;m++)a.box(mid+m*span/5,y+1.84,out,.058,1.77,.066,edge);
       if(k%4!==2){
         for(let m=1;m<21;m++)d.box(mid+span*(m/21-.5),y+1.845,out+.147,.024,1.81,.028,edge,'metal');
         for(const v of [1.01,1.55,2.35,2.72])d.box(mid,y+v,out+.154,span,.042,.038,metal,'metal')
       }
       if(wrap){
         a.box(-r-.585,y,-1.95,1.17,.19,3.9,edge);
         if(j===levels-1)a.box(-r-.585,y+pitch,-1.95,1.17,.19,3.9,edge);
         a.box(-r-1.08,y+.47,-1.29,.17,.94,5.17,red);
         a.box(-r-1.08,y+1.87,-1.29,.11,1.85,5.17,tint,'glass');
         a.box(-r-1.08,y+2.85,-1.29,.17,.24,5.17,red);
         for(let m=0;m<6;m++)a.box(-r-1.15,y+1.83,-3.78+m,.079,1.87,.085,edge);
         for(let m=0;m<24;m++)d.box(-r-1.19,y+1.84,-3.78+m*.217,.033,1.85,.024,edge,'metal');
         for(const v of [.96,1.75,2.68])d.box(-r-1.2,y+v,-1.29,.04,.05,5.2,edge,'metal')
       }
       const cx=s*(r-bw)*.51;
       a.box(cx,y+1.79,.16,1.94,1.63,.19,tint,'glass');
       a.box(cx,y+.94,.23,2.17,.11,.45,edge);
       d.box(cx,y+1.79,.29,.072,1.64,.067,edge);
       d.box(cx,y+2.23,.29,1.94,.075,.067,edge);
       if(k%3!==1){
         a.box(cx+.49,y+.48,.424,.89,.6,.51,white);
         d.cyl(cx+.39,y+.48,.69,.221,.044,0x767a78,'metal',Math.PI/2);
         d.cyl(cx+.39,y+.48,.723,.071,.037,metal,'metal',Math.PI/2);
         d.beam(cx+.91,y+.4,.49,cx+1.11,y+1,.22,.043,white)
       }
     }
   }
 }
 apartments(49.5,-58.1,14,7,true);
 apartments(66.7,-59.2,17.4,6,false);
 street(79,-37,-1.56,5,5,2);
 street(85,-16,-1.58,7,7,0);
 street(75,4,-1.51,4,4,3);
 street(82,25,-1.6,8,7,5);
 street(78,48,-1.53,5,6,2);
 street(59,76,Math.PI,7,7,4);
 street(-77,-74,.16,8,6,3);
 // Distant towers are a silhouette only, sampled from the gallery panoramas.
 const bank=B.batch('远处城区 · 天际线');
 for(const [x,z,w,h,ry] of [
   [41,-112,24,46,0],[64,-121,21,49,0],[111,-74,31,34,-1.5],[121,-31,48,38,-1.5],
   [119,22,44,32,-1.6],[124,66,34,41,-1.5],[60,128,26,52,3.1],[89,130,23,49,3.1],
   [-23,291,31,76,3.1],[-61,295,31,82,3.1],[-98,291,31,68,3.1],[-145,278,36,64,2.1],
   [-182,234,25,61,2.8],[-207,227,15,56,2.3],[-229,201,23,54,2.1]
 ]){
   bank.box(x,h*.5-3,z,w,h+6,15,0xc2b8a8,'wall',0,ry);
   bank.box(x,h+1.1,z,w*.67,2.15,10,0xb4a590,'wall',0,ry);
   for(let i=1;i<h/3.2;i++)
     bank.box(x+7.61*Math.sin(ry),i*3.2,z+7.61*Math.cos(ry),w-.9,1.52,.25,0x66696a,'glass',0,ry);
   for(let j=-2;j<=2;j++){
     const u=w*.19*j;
     bank.box(x+7.8*Math.sin(ry)+u*Math.cos(ry),h*.5,z+7.8*Math.cos(ry)-u*Math.sin(ry),.81,h,.67,0xd9cbb9,'wall',0,ry)
   }
 }
};
