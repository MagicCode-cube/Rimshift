// Painted coastal architecture. All opaque facades, roof details and piers
// share one atlas and one draw. Nothing is built or shuffled during play.
window.buildHarbour=function({scene,mesh,flat,texture}){
 const T=THREE,{PI:pi,sin,cos,max,min,abs}=Math;
 let seed=361;const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const map=texture(2048,1024,(c,w,h)=>{
   c.fillStyle='#fff';c.fillRect(0,0,w,h);
   // Six facade families. Crop to a whole number of floors and bays.
   for(let id=0;id<6;id++){
     const x=id%3*512,y=Math.floor(id/3)*512;
     c.save();c.translate(x,y);
     c.fillStyle=['#7b7297','#eda580','#625d88','#ded2bc','#594c76','#3b576f'][id];
     c.fillRect(0,0,512,512);
     for(let j=0;j<16;j++){
       c.fillStyle='#1b22473c';c.fillRect(0,j*32,512,5);
       for(let i=0;i<16;i++){
         const u=i*32,v=j*32;
         const glass=id===5||id===2;
         const frame=glass?1:id===4?4:6;
         c.fillStyle=rand()<.16?(rand()<.55?'#ffcd85':'#ff9b67'):
           ['#313959','#504d74','#615b80','#776c87','#324161','#3b5064'][Math.floor(rand()*6)];
         c.fillRect(u+frame,v+(glass?1:6),32-frame*2,glass?30:20);
         c.fillStyle='#181f446e';c.fillRect(u+15,v+4,1,23);
         if(!glass){c.fillStyle='#fff4c475';c.fillRect(u+4,v+26,24,2)}
         if(rand()<.38){c.fillStyle='#f9b79848';c.fillRect(u+frame,v+6,32-frame*2,4+rand()*12)}
       }
       if(id===1||id===4){
         c.fillStyle='#23193866';c.fillRect(0,j*32+21,512,8);
         c.fillStyle='#ffd2aa';c.fillRect(0,j*32+19,512,1);c.fillRect(0,j*32+29,512,2)
       }
     }
     if(id===2||id===5){
       c.fillStyle='#efa8c533';c.beginPath();c.moveTo(0,85);c.lineTo(512,340);c.lineTo(512,409);c.lineTo(0,154);c.fill();
       c.fillStyle='#d2cddd';for(let i=0;i<8;i++)c.fillRect(64*i,0,2,512)
     }
     c.restore()
   }
   for(let i=0;i<4;i++){
     c.fillStyle=['#17344a','#ca5636','#653e70','#277778'][i];c.fillRect(1536,64+i*120,512,112);
     c.fillStyle='#ffdea4';c.fillRect(1536,70+i*120,512,3);
     c.fillStyle='#fff1d2';c.textAlign='center';c.font='italic 1000 63px Arial';
     c.fillText(['BAY  •  DINER','SUN HOUSE','ARCADE','SURF CLUB'][i],1792,145+120*i,468);
   }
 });
 const coords=[],uv=[],rgb=[],index=[],colors=new Map();
 function tint(hex){
   if(!colors.has(hex))colors.set(hex,new T.Color(hex));return colors.get(hex)
 }
 function quad(a,b,c,d,hex=0xffffff,light=1,tile=-1,cols=1,floors=1){
   const n=coords.length/3,shade=tint(hex);
   coords.push(...a,...b,...c,...d);
   for(let k=0;k<4;k++){
     const f=light*(tile>=0&&tile<6&&k<2?.65:1);
     rgb.push(shade.r*f,shade.g*f,shade.b*f)
   }
   index.push(n,n+1,n+2,n,n+2,n+3);
   let x=1900,y=960,w=4,h=4;
   if(tile>=6){x=1536;y=64+(tile-6)*120;w=512;h=112}
   else if(tile>=0){x=tile%3*512;y=Math.floor(tile/3)*512;w=32*min(cols,16);h=32*min(floors,16)}
   const l=(x+1)/2048,r=(x+w-1)/2048,top=1-(y+1)/1024,low=1-(y+h-1)/1024;
   uv.push(l,low,r,low,r,top,l,top)
 }
 // Base y is absolute, +Z is inland. Tint sunward walls warm.
 function box(x,y,z,w,h,d,c,tile=-1,floors=1){
   const l=x-w*.5,r=x+w*.5,n=z-d*.5,f=z+d*.5,t=y+h;
   const cols=max(1,Math.round(w/.96)),rows=max(1,Math.round(d/.96)),light=tile<0?.93:1.04;
   quad([r,y,n],[l,y,n],[l,t,n],[r,t,n],c,light,tile,cols,floors);
   quad([l,y,f],[r,y,f],[r,t,f],[l,t,f],c,.45,tile,cols,floors);
   quad([r,y,f],[r,y,n],[r,t,n],[r,t,f],c,.81,tile,rows,floors);
   quad([l,y,n],[l,y,f],[l,t,f],[l,t,n],c,.54,tile,rows,floors);
   quad([l,t,f],[r,t,f],[r,t,n],[l,t,n],c,.96)
 }
 // Broken mountain ridges behind the coast, with a lowered seaward gap.
 for(let layer=0;layer<3;layer++){
   const r=93+layer*21;
   let a,b;
   for(let j=0;j<=432;j++){
     const angle=pi*(j/216-1),x=sin(angle)*r,z=-cos(angle)*r;
     const open=max(0,1-abs(angle-.28)*1.34);
     const h=max(-2,3+2.7*layer+3.1*cos(9*angle+layer)+1.4*sin(17*angle-layer)+.62*sin(36*angle)+rand()*.78-11*open*open);
     const c=[x,-2.14,z],d=[x,h,z];
     if(j)quad(a,c,d,b,[0x51395f,0x793f68,0x9f5273][layer]);
     a=c;b=d
   }
 }
 const stone=0x465168,cap=0xffc28c,steel=0x283951,dark=0x1e2947;
 // Continuous promenade behind the court, and two wharfs framing open water.
 box(0,-2.12,53.1,164,1.98,77.8,stone);
 box(0,-.14,53.1,164,.09,77.8,0xb47c70);
 box(0,-.052,25.9,100,.045,7.6,0x40405b);
 for(let i=-16;i<=16;i++)box(i*3,-.004,26,1.6,.01,.095,cap);
 for(const s of [-1,1]){
   const x=s*26;
   box(s*55,-2.14,-10.9,58,2.1,50.4,stone);
   box(s*55,-.04,-10.9,58,.23,50.4,0xc39b88);
   box(x,-.25,-11,.38,.31,50.3,cap);
   box(s*55,-.24,-36,58,.26,.35,cap);
   for(let j=0;j<=16;j++){
     const z=-35+j*3;
     box(x,-2,z,.36,2.21,.26,steel);
     if(j%2===0){
       box(x,.15,z,.067,2.81,.067,dark);
       box(x,2.88,z,.22,.38,.22,0xffcb71)
     }
   }
   for(const y of [.35,.64])box(x,y,-11,.045,.04,48,steel);
   // A narrow gangway and balustrade connect the court to the land.
   box(17*s,-.092,16.01,18,.05,1.65,0xe8a674);
   for(let j=0;j<=8;j++)box(s*(11.7+j*1.73),-.13,14.4,.066,1.09,.066,steel);
   box(18.63*s,.92,14.4,13.93,.074,.072,cap)
 }
 function tower(x,z,w,d,n,family,base=.19){
   const h=n*1.52,roof=base+h;
   box(x,base,z,w,h,d,0xffffff,family,n);
   const accent=[0xa597ab,0xffc4a0,0x948ca7,0xf4dabc,0xca8b8b,0x74a7aa][family];
   box(x,roof,z,w+.23,.19,d+.23,accent);
   box(x,roof-.18,z,w+.08,.14,d+.08,dark);
   if(n>=8){
     box(x,roof+.18,z,w*.69,.82,d*.62,stone);
     box(x,roof+.98,z,w*.72,.13,d*.65,accent);
     if(family===2||family===5){
       for(const s of [-1,1])box(x+s*w*.45,base,z,.13,h+.68,d+.11,accent);
       box(x,roof+.28,z,w*.66,1.58,d*.41,0xb7b2cf,family,1)
     }else{
       box(x+.4,roof+.95,z,.065,1.9,.065,steel);
       box(x+.4,roof+2.8,z,.105,.12,.105,0xff7c4c)
     }
   }else box(x+w*.2,roof+.16,z-.22,1.16,.52,1.44,stone);
   if(family===1||family===4){
     for(let k=1;k<n;k++)box(x,base+k*1.52-.08,z,w+.43,.104,d+.43,accent);
   }
   if(family===3)for(const s of [-1,1])box(x+s*w*.44,base,z,.4,h+.36,d+.16,0xf8c89f)
 }
 for(const s of [-1,1]){
   // Six-storey waterfront, varied mid-rise blocks and a distant glass core.
   const rows=s===-1?[[4,8,7,5,4],[9,14,10,7,6],[11,8,15,12,10]]:[[5,4,8,6,5],[8,7,12,11,8],[9,15,9,13,7]];
   rows.forEach((blocks,i)=>blocks.forEach((n,j)=>{
     tower(s*(32+i*10.4),-30+j*9.55,5.9+rand()*2.2,5.76+rand()*1.8,n,
       i===0?[3,1,5,4,0][j]:[2,5,0,3,4][(j+i)%5])
   }));
 }
 for(let row=0;row<3;row++){
   const height=[[6,7,5,5,3,4,3,5,7,5,4],[8,11,7,9,8,5,7,12,10,7,9],[13,15,10,13,16,7,11,14,11,15,13]][row];
   height.forEach((n,i)=>tower((i-5)*10.28+row*2.7,34.2+row*12,6.2+rand()*2,6+rand(),n,[0,3,1,5,2,4][(i+row*2)%6],-.05))
 }
 // Low art deco kiosks leave a sightline from the gate to the boulevard.
 for(const s of [-1,1])for(let i=0;i<3;i++){
   const x=s*(7.6+10.12*i),z=18.85,w=9.7,f=(i+(s>0?0:2))%4;
   const facade=[0x92b5bd,0xec946b,0xb5849b,0x87a490][f],roof=3.35+f*.23;
   box(x,-.1,z,w,roof,4.52,facade);
   box(x,roof-.1,z,w+.12,.18,4.75,cap);
   box(x,roof+.08,z,w-.46,.48,4.4,facade);
   box(x,roof+.56,z,w-.28,.095,4.6,cap);
   box(x,2.25,z-2.59,w+.15,.28,1.18,dark);
   box(x,2.39,z-2.59,w+.21,.06,1.26,0xff986a);
   for(let j=-4;j<=4;j++){
     const px=x+j*.99;
     box(px,.26,z-2.265,.856,1.82,.047,0x263957);
     box(px,1.72,z-2.303,.82,.22,.036,j%3?0xffbe6c:0xec774e);
     box(px,.45,z-2.3,.82,.045,.02,0xc17a6a);
     box(px,.42,z-2.32,.08,1.24,.025,0x4c5d70)
   }
   const y=2.58,b=z-2.31;
   quad([x+2.21,y,b],[x-2.21,y,b],[x-2.21,y+.88,b],[x+2.21,y+.88,b],0xffffff,1,6+f);
   for(const a of [-1,1])box(x+4.49*a,-.09,z-2.69,.13,2.44,.13,cap)
 }
 // Slim catboats at different distances give scale to the central view.
 for(const [x,z,k,s] of [[-13,-28,.76,-1],[21,-43,1,1],[9,-57,.63,-1],[-28,-51,.84,1]]){
   const h=-1.87;
   box(x,h,z,2.89*k,.19*k,.81*k,0x453246);
   box(x,h+.16*k,z,3.04*k,.055,.87*k,0xffca80);
   box(x,h,z,.039,4.1*k,.04,steel);
   const p=(u,v)=>[x+s*u*k,h+k*v,z];
   quad(p(-.08,.54),p(-1.41,.56),p(-.36,3.34),p(-.08,3.94),0xffead1);
   quad(p(.08,.44),p(1.33,.68),p(.15,3.18),p(.08,3.32),0xf59278);
   quad(p(-.17,.23),p(-1.51,.25),p(-1.81,.49),p(-.17,.47),0xffb468);
 }
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute(coords,3));
 geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
 geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
 geo.setIndex(index);
 const coast=mesh(geo,flat(0xffffff,{map,vertexColors:true,side:T.DoubleSide}),0,0,0,scene);
 coast.name='Sunset Bay / wharfs and skyline';
};
