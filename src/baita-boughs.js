// The canopy is built at three scales: woody limbs, terminal shoots and
// individual leaf pairs. Rasterise the last two once instead of drawing a
// separate mesh for each leaf. All four cuts share a mipmapped atlas.
window.baitaBoughs=function(T){
 const canvas=document.createElement('canvas'),size=768;
 canvas.width=canvas.height=size*2;
 const c=canvas.getContext('2d');
 let seed=38415;
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const {sin,cos,PI}=Math;
 function ink(val,green,blue){
   return 'rgb('+[val,green,blue].map(v=>Math.floor(v)).join(',')+')'
 }
 function leaf(x,y,angle,len,radius,light){
   const b=light*(.63+.55*random()),v=1.1-.16*random();
   c.save();c.translate(x,y);c.rotate(angle);
   // A narrow petiole, two differently lit halves and a pointed tip.
   c.beginPath();c.moveTo(0,0);c.bezierCurveTo(.26*len,-radius,.76*len,-.88*radius,len,-.05*len);
   c.quadraticCurveTo(len*.52,radius*.14,0,0);
   c.fillStyle=ink(197*b,220*b,169*b*v);c.fill();
   c.beginPath();c.moveTo(0,0);c.bezierCurveTo(.16*len,.92*radius,.66*len,radius,len,-.05*len);
   c.quadraticCurveTo(len*.53,-.065*radius,0,0);
   c.fillStyle=ink(151*b,189*b,153*b*v);c.fill();
   c.beginPath();c.moveTo(0,0);c.lineTo(len*.87,-.015*len);
   c.strokeStyle='rgba(246,239,189,.34)';c.lineWidth=.73;c.stroke();
   c.restore()
 }
 function sprig(x,y,a,len,count,scale,tone){
   const tilt=(random()-.5)*.8;
   let u=x,v=y;
   for(let i=0;i<count;i++){
     const t=(i+1)/count,h=a+tilt*t+(random()-.5)*.3;
     const bx=u+len*cos(h)/count,by=v+len*sin(h)/count;
     c.beginPath();c.moveTo(u,v);c.lineTo(bx,by);c.lineWidth=3.1-2*t;
     c.strokeStyle='#7b7653';c.stroke();u=bx;v=by;
     const s=scale*(.78+.38*random())*(1.-.21*t);
     for(const side of [-1,1]){
       const turn=h+side*(.56+.83*random());
       leaf(u,v,turn,s,s*(.22+.26*random()),tone*(.84+.24*t))
     }
   }
   leaf(u,v,a+tilt,scale,.32*scale,tone*1.14)
 }
 c.lineCap='round';
 for(let slot=0;slot<4;slot++){
   c.save();c.translate((slot%2)*size,Math.floor(slot/2)*size);
   c.beginPath();c.rect(8,8,size-16,size-16);c.clip();
   if(slot===2){
     // Needle boughs, with separate alternating tiers and drooping tips.
     for(let i=0;i<32;i++){
       const t=i/32,w=(1-t)*271+39;
       for(const s of [-1,1]){
         const a=s===1?.26:PI-.26;
         for(let j=0;j<15;j++){
           const p=j/15;
           sprig(384+w*p*s,670-t*598+w*p*.21,a+random()-.5,75-32*t,7,24,1.02-.24*p)
         }
       }
     }
   }else{
     const shrub=slot===3,open=slot===1;
     const shoots=open?8:shrub?16:13;
     for(let i=0;i<shoots;i++){
       const a=-PI*.5+((i*.61803)%1-.5)*(open?2.54:3.98);
       const u=384+(random()-.5)*109,v=open?541:463;
       const length=(open?218:180)*(1.08+random()*.61);
       const tone=(.65+.37*random())*(.87+.28*i/shoots);
       const x=u+cos(a)*length,y=v+sin(a)*length;
       c.beginPath();c.moveTo(381,open?693:551);c.quadraticCurveTo(u,v,x,y);
       c.strokeStyle='#76624b';c.lineWidth=5.41;c.stroke();
       for(let j=0;j<6;j++){
         const t=.1+.142*j;
         sprig(u+(x-u)*t,v+(y-v)*t,a+(j%2?1:-1)*(.5+random()*.98),80+random()*54,6,shrub?49:open?38:43,tone+.21*t)
       }
       sprig(x,y,a,65,4,36,1.12)
     }
   }
   c.restore()
 }
 const map=new T.CanvasTexture(canvas);map.anisotropy=4;
 return map
};
