// DSC09715 and the wide 篮球场 view. Local (0,0) is the outside corner
// of the peach gable. The lower gallery projects farther than the balconies.
window.buildBaitaHousing=function(T,B){
 const pi=Math.PI;
 let seed=9715;
 const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 function plaster(style){
   const el=document.createElement('canvas'),w=512,h=512;
   el.width=w;el.height=h;
   const c=el.getContext('2d');
   c.fillStyle='#f9f8f6';c.fillRect(0,0,w,h);
   const patch=style==='repair',drip=style==='runoff';
   if(patch){
     // Irregular unpainted render on the older red-and-white elevation.
     for(let i=0;i<38;i++){
       const x=rand()*w,y=rand()*h;
       c.fillStyle=rand()<.5?'#bcb8b2':'#a8a49f';
       for(let j=0;j<20;j++)c.fillRect(x+rand()*39,y+rand()*12,6+rand()*22,rand()*42)
     }
   }
   for(let i=0;i<450;i++){
     const x=rand()*w, y=i%2?0:h*.93;
     c.fillStyle=i%2?'#764c310d':'#45432b13';
     c.fillRect(x,y,1+rand()*10,(i%2?1:-1)*rand()**3*105)
   }
   if(drip){
     for(let i=0;i<360;i++){
       const x=209+(rand()+rand()-1)*89;
       c.fillStyle=i%6?'#471d100d':'#2f261c23';
       c.fillRect(x,rand()*42,rand()*6,(1-Math.abs(x-212)/95)*rand()*483);
       c.fillStyle=i%4?'#6a402435':'#fffdf490';
       c.fillRect(rand()*512,Math.pow(rand(),3)*485,rand()*10,rand()*15)
     }
   }
   const data=c.getImageData(0,0,w,h),p=data.data;
   for(let k=0;k<p.length;k+=4){
     const u=k/4%w,v=Math.floor(k/4/w);
     const grain=(rand()-.5)*24+3*Math.sin(u*.132+Math.sin(v*.154))+4*Math.cos(u*.035+v*.097);
     const shade=1-.18*Math.exp(-v/21)-.23*Math.exp((v-h)/23);
     for(let j=0;j<3;j++)p[k+j]=p[k+j]*shade+grain
   }
   c.putImageData(data,0,0);
   const map=new T.CanvasTexture(el);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
   return new T.MeshStandardMaterial({map,roughness:.9,bumpMap:map,bumpScale:.013})
 }
 const stucco=plaster('paint'),runoff=plaster('runoff'),repairs=plaster('repair');
 const shell=0xf5a48c,rose=0xe9927f,lip=0xb86051,ivory=0xfff4e3,iron=0xa7998f;
 const a=B.batch('图书馆东 · 粉橙山墙和挑台',47.5,0,-50.75,.075);
 const d=B.batch('住宅 · 铁窗和外机',47.5,0,-50.75,.075,88);
 const glasses=[0x4c4947,0x443d39,0x68534d,0x6a726e,0x394244];
 function windowBay(main,trim,x,y,z,w,h,n,frame=0xefe5d8){
   main.box(x,y,z+.03,w+.14,h+.14,.105,0x8e6959,'dark');
   main.box(x,y,z+.084,w+.075,h+.075,.076,frame,'metal');
   main.box(x,y,z+.126,w,h,.026,glasses[Math.floor(rand()*5)],'glass');
   B.reveal(trim,x,y,z+.143,w,h,frame);
   const pane=w/n;
   if(rand()>.36)trim.box(x+(rand()>.5?1:-1)*(w-pane)*.5,y,z+.146,pane*.85,h,.017,rand()>.5?0xc0ad96:0x938a7b,'glass');
   for(let j=1;j<n;j++)trim.box(x-w/2+j*pane,y,z+.178,.048,h,.053,frame,'metal');
   trim.box(x,y+.31*h,z+.179,w,.046,.057,frame,'metal');
   main.box(x,y-h/2-.078,z+.131,w+.23,.07,.29,frame,'stone')
 }
 function ac(main,trim,x,y,z){
   main.box(x,y,z+.282,.88,.57,.45,0xeee7d8,'metal');
   main.cyl(x-.089,y,z+.517,.232,.029,0x5d5e59,'metal',pi/2);
   trim.cyl(x-.089,y,z+.548,.064,.03,iron,'metal',pi/2);
   for(let j=-2;j<=2;j++)trim.box(x-.089,y+j*.079,z+.54,.31+.11*(1-Math.abs(j)*.5),.016,.025,iron,'metal');
   for(const s of [-1,1])trim.beam(x+.326*s,y-.49,z+.015,x+.326*s,y-.27,z+.428,.039,0x66544c,'metal');
   trim.beam(x+.47,y-.11,z+.18,x+.65,y+.3,z+.045,.055,ivory,'metal')
 }
 // Open cages: separate side returns, front bars, awning, floor and braces.
 function cage(x1,x2,y,z,depth,plants=false){
   const w=x2-x1,x=(x1+x2)/2,front=z+depth;
   a.box(x,y+1.958,z+depth*.5,w+.23,.066,depth+.26,0x615248,'metal',.065);
   a.box(x,y-.025,z+depth*.5,w+.08,.087,depth+.05,0x786357,'metal');
   const bars=Math.round(w/.127);
   for(let j=0;j<=bars;j++)d.box(x1+j*w/bars,y+.95,front,.022,1.9,.026,0xd4c9ba,'metal');
   for(const u of [x1,x2]){
     for(let j=0;j<depth;j+=.13)d.box(u,y+.95,z+j,.033,1.9,.023,0xbfb8ab,'metal');
     for(const v of [.04,.81,1.89])a.box(u,y+v,z+depth*.5,.036,.044,depth,iron,'metal')
   }
   for(const v of [0,.16,.81,1.9])a.box(x,y+v,front,w,.04,.055,0xc0b5a7,'metal');
   const sections=Math.ceil(w/1.26);
   for(let j=0;j<=sections;j++){
     const u=x1+w*j/sections;
     a.box(u,y+.95,front,.048,1.91,.042,0x9c9085,'metal');
     d.beam(u,y-.31,z-.12,u,y-.046,front-.05,.035,0x62544b,'metal')
   }
   if(plants)for(let j=0;j<4;j++){
     const u=x1+.5+j*.48;
     d.box(u,y+.14,front-.22,.39,.244,.24,0xb7a58d,'stone');
     for(let k=0;k<4;k++)d.box(u+rand()*.21-.1,y+.31,front-.2,.105,.17+rand()*.21,.13,0x55673b,'dark',0,rand(),rand()-.5)
   }
 }
 const base=5.1,pitch=2.97,levels=7,top=base+pitch*levels,width=11.15;
 // The nearly blank flank is the broad orange plane in the reference.
 a.box(width/2,(top+.7)/2,-5.7,width,top+.7,11.4,shell,stucco);
 for(let j=0;j<levels;j+=2)a.box(-.015,base+j*pitch,-4.18,.05,.164,8.38,ivory,'dark');
 // The return behind the blank flank is visible in the older game photo.
 a.box(-.47,(top-.28)/2,-10.03,.96,top-.28,3.38,rose,stucco);
 a.box(-.163,(top-1.77)/2,-12.44,2.25,top-1.77,1.63,0x4c5a5b,'glass');
 for(let j=0;j<levels;j++){
   const y=base+j*pitch;
   a.box(-.976,y+1.39,-9.62,.077,1.32,.82,0x513f38,'glass');
   a.box(-1.06,y+.67,-9.62,.23,.087,1.02,lip,'stone');
   a.box(-1.33,y,-12.44,.14,.12,1.73,iron,'metal');
   if(j===levels-1)continue;
   a.box(width+.02,y+1.45,-5.21,.076,1.64,1.55,0x684d46,'glass');
   a.box(width+.11,y+.607,-5.21,.28,.069,1.74,ivory,'stone');
   d.box(width+.086,y+1.45,-5.21,.08,1.64,.044,ivory,'metal')
 }
 a.box(width/2,top+.74,-5.7,width+.23,.143,11.6,ivory,'stone');
 a.box(width/2,top+.91,-5.7,width-.2,.19,11.3,0x706966,'stone');
 a.cyl(-.041,top/2,-10.97,.055,top,0xb9937e,'metal');
 // Deep terrace at the second storey. Broad stained pier at its left end.
 a.box(1.48,2.52,1.61,2.96,5.08,3.22,0xf6aa91,runoff);
 a.box(7.13,4.92,1.61,8.34,.36,3.22,0xd78068,stucco);
 a.box(7.13,5.59,3.14,8.34,1.07,.16,shell,stucco);
 a.box(1.48,5.57,3.14,2.96,1.04,.16,0xf1a58f,stucco);
 a.box(5.65,6.13,3.14,11.36,.091,.26,lip,'metal');
 a.box(.077,5.58,1.49,.16,1.1,3.13,shell,stucco);
 a.box(11.16,5.58,1.49,.16,1.1,3.13,shell,stucco);
 a.box(7.04,2.75,.73,8.21,4.05,1.48,0xca725b,stucco);
 for(const x of [3.13,5.93,10.96]){
   a.box(x,4.46,2.33,.203,.55,1.76,0xe89b81,stucco);
   a.box(x,4.21,2.24,.19,.68,1.52,0xd3846b,'dark',-.33)
 }
 a.box(3.76,2.25,1.52,.94,2.63,.105,0xf2d6a5,'metal');
 windowBay(a,d,3.76,2.99,1.58,.72,.92,3,iron);
 for(const x of [5.15,7.23,9.34])windowBay(a,d,x,2.62,1.47,.96,2.37,3,0xb78c70);
 a.box(7.1,1.04,1.53,8.23,.2,.21,0x845d49,'stone');
 a.box(11.07,2.84,2.15,.42,3.94,1.52,rose,stucco);
 a.cyl(10.73,2.96,1.71,.05,4.22,0xaa6451,'metal');
 a.box(8.95,6.99,1.4,4.41,2.06,2.82,rose,stucco);
 windowBay(a,d,8.96,7.035,2.81,4.24,1.73,6,iron);
 cage(6.7,11.23,6.15,3.18,.87);
 d.box(9.14,7.44,3.76,.46,.54,.078,0xdbd6c3,'dark');
 d.box(7.43,7.41,3.75,.42,.71,.084,0xd1cdc9,'dark');
 ac(a,d,8.4,5.64,3.25);
 // Washing, planters and a projecting air conditioner on the open section.
 d.box(4.09,7.38,1.95,4.26,.05,.055,iron,'metal');
 for(const x of [2.01,6.17])d.box(x,6.29,1.95,.046,2.22,.047,iron,'metal');
 for(let i=0;i<6;i++)d.box(2.35+i*.59,6.94+rand()*.08,1.956,.32+rand()*.22,.91,.079,
   [0x303536,0xb0c3cc,0x655553,0xd8d6c6,0x383c46,0x5e7180][i],'dark',0,rand()*.3,.13-rand()*.25);
 for(let i=0;i<6;i++){
   d.box(.29+i*.45,6.23,3.1,.37,.135,.23,0xaa7556,'stone');
   d.box(.29+i*.45,6.36,3.1,.38,.16+rand()*.15,.22,0x526631,'dark')
 }
 // First balcony sits above the broad gallery. The run switches between
 // an enclosed centre bay and an open balcony with a smaller right cage.
 for(let j=0;j<levels;j++){
   const y=base+j*pitch;
   windowBay(a,d,1.26,y+1.85,0,1.88,1.57,3,0x855446);
   windowBay(a,d,5.04,y+1.44,0,3.51,2.56,4);
   windowBay(a,d,9.24,y+1.85,0,2.32,1.68,3,0x89594b);
   if(j===0)continue;
   const lo=2.81,hi=9.45,mid=(lo+hi)/2;
   a.box(mid,y-.11,.91,hi-lo,.266,1.82,0xffcfb2,stucco);
   a.box(mid,y+.407,1.76,hi-lo,.97,.18,0xed9276,stucco);
   a.box(mid,y+.932,1.76,hi-lo+.13,.097,.285,lip,'metal');
   for(const x of [lo+.08,hi-.08]){
     a.box(x,y+.416,.84,.16,.961,1.72,rose,stucco);
     a.box(x,y+.932,.85,.23,.097,1.78,lip,'metal')
   }
   a.box(mid,y+1.27,1.68,hi-lo,.033,.053,iron,'metal');
   for(let t=0;t<=6;t++)d.box(lo+.16+t*1.04,y+1.109,1.68,.041,.332,.053,iron,'metal');
   if(j===1||j===3||j===6)cage(2.72,j===1?6.28:7.95,y+.98,1.84,.77,j===3);
   if(j===2||j===5)cage(6.75,9.56,y+.98,1.84,.63);
   if(j===3||j===6)cage(1.09,3.08,y+.953,.12,1.02);
   if(j===4)cage(2.7,8.05,y+.98,1.85,.56);
   if(j!==4)ac(a,d,2.08,y+.51,.01);
   if(j%2===0)ac(a,d,2.98,y+2.32,.08);
   if(j===1||j===3)for(let k=0;k<3;k++)d.box(7.01+k*.54,y+1.41,1.05,.42,.69,.085,k===1?0xa1645b:0xc2b1a0,'dark')
 }
 a.box(6.08,top,.89,6.96,.21,2.13,ivory,'stone');
 // The red-and-white building behind the gable runs back into the lane.
 // Patchy render, paired reveals, white end wall and narrow stair lights.
 const b=B.batch('后排 · 红白旧楼',70,0,-64,-.97);
 const t=B.batch('后排 · 窗罩与落水管',70,0,-64,-.97,82);
 const n=7,H=3.08*n,cream=0xf2e9e3;
 b.box(0,H/2,-4.24,24,H,8.48,cream,repairs);
 b.box(0,H+.39,-4.24,24,.78,8.48,cream,stucco);
 b.box(0,H+.84,-4.24,24.34,.145,8.77,ivory,'stone');
 for(const u of [-8,-.25,7.5]){
   b.box(u,H/2,.12,5.68,H,.275,0x984c41,'brick');
   for(let i=0;i<n;i++){
     const y=i*3.08;
     for(const s of [-1,1]){
       const x=u+1.37*s;
       windowBay(b,t,x,y+1.84,.26,2.16,1.66,3);
       if((i+s)%3===0)ac(b,t,x+.46,y+.58,.32);
       if((i+Math.round(u)+s)%3===0)for(let k=-6;k<=6;k++)
         t.box(x+k*.159,y+1.83,.56,.026,1.77,.035,iron,'metal')
     }
     b.box(u,y+.92,.32,5.7,.14,.23,cream,'stone');
     const side=u+3.46;
     b.box(side,y+1.39,.133,.62,1.29,.21,0x695a4c,'glass');
     b.box(side,y+.69,.21,.81,.11,.38,cream,'stone')
   }
   b.cyl(u-2.94,H/2,.3,.069,H,0xc8bcb4,'metal')
 }
 b.box(12,H*.5,-4.24,.18,H,8.49,cream,'tile');
 for(let j=0;j<n;j++){
   b.box(12.1,j*3.08,-4.24,.057,.14,8.49,0x994738);
   b.box(12.115,j*3.08+1.55,-4,.09,.92,.72,0x82736e,'glass');
   t.box(12.173,j*3.08+1.55,-4,.055,1,.04,ivory)
 }
};
