// Screen-space brush work. Scoring bursts are pinned to the projected rim.
window.createInk=function(canvas){
 let c=canvas.getContext('2d');const pi=Math.PI,clamp=x=>Math.min(1,Math.max(0,x));
 let seed=6;const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296),r=(a,b)=>a+(b-a)*rnd();
 let event='',age=0,dirty=false,life=1;
 const neon=['#061d35','#008d69','#0dff92','#d1ff38','#ffffde'],ice=['#101c48','#1946fb','#229fff','#4af6ff','#f2ffff'],fire=['#23132e','#e52f47','#ff6915','#ffdb23','#ffffcb'];
 function drop(x,y,a,b,angle=0){c.beginPath();c.ellipse(x,y,a,b,angle,0,2*pi);c.fill()}
 function brush(size,width,bend){
 // Tapered bristle silhouette, pooling paint and flyaway hairs.
 c.beginPath();c.moveTo(-width*.4,0);
 for(let s of [1,-1]){
 for(let k=0;k<=24;k++){
 let u=s>0?k/24:1-k/24,thin=Math.pow(1-u,.77);
 c.lineTo(u*size+r(-.15,.22)*width,bend*u*u+s*thin*width*r(.43,.88))}
 }c.fill();
 for(let i=0;i<11;i++){
 const y=r(-.94,.94)*width,end=r(.53,1.3);
 c.beginPath();c.moveTo(0,y);
 c.quadraticCurveTo(size*end*.5,y*.7,size*end,y*.46+bend*end*end);
 c.quadraticCurveTo(size*end*.5,y*.7+r(.01,.19)*width,0,y+width*.09);c.fill()}
 for(let i=0;i<12;i++){
 let u=r(.05,1.2),rad=width*.21*rnd()**2+.42;
 drop(u*size,bend*u*u+r(-1.36,1.36)*width,rad*r(1,2.4),rad,Math.atan2(bend*u*2,size))}
 }
 // Cache the brush layers so a burst doesn't tessellate thousands of new paths on contact.
 const library=new Map();
 function stamp(kind,pal,index){
 const key=kind+pal[1]+index;
 if(!library.has(key)){
 const sheet=document.createElement('canvas'),prior=c;
 sheet.width=kind==='side'?720:760;sheet.height=kind==='side'?920:760;
 c=sheet.getContext('2d');seed=711+index*717;const color=pal[index];
 c.fillStyle=color;
 if(kind==='side'){
 for(let i=0;i<6;i++){
 c.save();c.translate(-30,r(-48,968));c.rotate(r(-.38,.38));
 brush(r(172,510)*(1-index*.07),r(19,87)*(1-index*.13),r(-122,122));c.restore()}
 }else{
 c.translate(380,380);const n=[10,11,12,10,6][index],m=[1,.94,.88,.71,.46][index];
 for(let i=0;i<n;i++){
 let a=(i+r(-.45,.45))*2*pi/n,L=m*r(89,287)*(1-.3*Math.abs(Math.sin(a)));
 c.save();c.rotate(a);c.translate(10,0);brush(L,r(11,51)*m,r(-34,18));c.restore()}
 }
 library.set(key,sheet);c=prior
 }
 return library.get(key)}
 for(const p of [neon,ice,fire]){
 for(let i=0;i<5;i++){
 stamp('burst',p,i);if(p!==fire&&i<4)stamp('side',p,i)
 }}
 function explode(x,y,u,pal){
 let v=1-(1-u)**5;
 c.save();c.translate(x,y);c.scale(.28+v*.74,.28+v*.74);c.rotate(-.05+u*.14);
 for(let layer=0;layer<5;layer++){
 c.fillStyle=pal[layer];
 let m=[1,.94,.88,.71,.46][layer];
 const size=760*(1+u*(.24+.04*layer));
 c.drawImage(stamp('burst',pal,layer),-size/2,-size/2,size,size);
 for(let i=0;i<44;i++){
 let a=r(0,pi*2),dist=r(70,450)*m*(.68+u*.87),rad=(1-u)*r(1,10);
 drop(Math.cos(a)*dist,Math.sin(a)*dist*.77+u*u*144,rad*r(1,2.4),rad,a)}
 }
 c.globalCompositeOperation='destination-out';c.beginPath();c.arc(0,0,27+u*u*280,0,pi*2);c.fill();
 c.restore()
 }
 function sweep(side,u,pal){
 c.save();c.translate(side<0?0:1600,450);c.scale(-side,1);
 for(let j=0;j<4;j++){
 c.drawImage(stamp('side',pal,j),-u*(280+j*35),-460+Math.sin(j*4+u*5+side*2)*56)}
 c.restore()}
 // Two different silhouettes: a broken vertical bolt at the block point,
 // and a pair of dry-brush arcs wrapping around the stolen ball.
 function swipeArc(x,y,u,radius,start,length,width,pal){
   c.save();c.translate(x,y);c.rotate(start);
   for(let j=0;j<21;j++){
     let off=j<3?j*.05:r(-.19,.25);
     c.strokeStyle=pal[j===0?0:j===1?2:j===2?3:j%5];c.lineWidth=width*(j===0?1:j===1?.66:j===2?.22:r(.016,.09));
     c.beginPath();c.arc(0,0,radius*(1+off),j<3?0:r(-.45,1.3),length+r(-.37,.37));c.stroke();
   }
   for(let i=0;i<48;i++){
     let a=r(-.48,length),d=radius*r(.78,1.4);
     c.fillStyle=pal[i%5];drop(Math.cos(a)*d,Math.sin(a)*d,r(2,7),r(4,21)*(1-u),a-.22)
   }
   c.restore()
 }
 function shattered(x,y,u,pal,amount){
   const f=1-(1-u)**5;
   c.save();c.translate(x,y);c.rotate(-.27+u*.19);c.scale(1.34,.9);
   // Keep the contact itself readable through an expanding aperture.
   for(let i=0;i<36;i++){
     const a=pi*(2*i/36+r(-.026,.026)),radius=90+f*r(125,358),tail=76+u*166;
     c.save();c.rotate(a);
     c.fillStyle=pal[1+i%3];c.beginPath();c.moveTo(tail,0);
     c.lineTo(radius*.81,-r(4,18));c.lineTo(radius*.67,r(0,10));c.lineTo(radius+u*80,0);
     c.lineTo(radius*.76,11);c.closePath();c.fill();
     c.fillStyle='#fffded';drop(radius*.86,0,9,1.8);
     c.restore()
   }
   c.restore();
   for(let i=0;i<3;i++){
    const sx=x-252+i*79+170*u,sy=y-420+480*u;
    c.save();c.translate(sx,sy);c.rotate(.99);c.fillStyle=pal[2+i];brush(690*(1-.48*u),44-11*i,68);c.restore()
   }
   c.globalCompositeOperation='destination-out';drop(x,y,82+u*150,82+u*150);
   c.globalCompositeOperation='source-over';
   if(amount){
    c.globalAlpha*=amount;
    for(let i=0;i<2;i++)swipeArc(x,y,u,261+180*u,i*pi+.6+u*2,1.84,8,pal)
   }
 }
 function hit(k){age=0;event=k;life=({dash:.4,guard:.28,strip:.24,snatch:.68,break:.57,lift:.63,block:.56,denied:.56})[k]||.87}
 function reset(){event='';age=0;if(dirty)c.clearRect(0,0,1600,900);dirty=false}
 function draw(dt,projected,speed,amount=1,scale=1){
 if(!amount)speed=0;
 if(!event&&speed<5.45){if(dirty)reset();return}
 c.clearRect(0,0,1600,900);dirty=true;seed=112;
 if(speed>5.45){
 c.fillStyle='rgba(233,255,201,'+clamp((speed-5.45)*.13)*amount+')';
 for(let i=0;i<44;i++){
 let x=i%2?1600:0,y=r(-50,950),d=(rnd()+performance.now()*.002)%1;
 c.beginPath();c.moveTo(x,y);c.lineTo(x+(800-x)*d*.35,y+(450-y)*d*.35);c.lineTo(x,y+5);c.fill()}
 }
 if(!event)return;
 age+=dt;let u=clamp(age/life);seed=711;
 c.globalAlpha=clamp((1-u)*2.1);
 const x=clamp(.5+projected.x/2)*1600,y=clamp(.5-projected.y/2)*900;
 if(scale!==1){c.save();c.translate(x,y);c.scale(scale,scale);c.translate(-x,-y)}
 if(event==='block'||event==='denied')shattered(x,y,u,event==='block'?ice:fire,amount);
 else if(event==='snatch'||event==='strip'){
   const t=event==='strip'?1-u:u,R=159+111*t;
   const bx=Math.min(1310,Math.max(290,x)),by=Math.min(680,Math.max(265,y));
   swipeArc(bx,by,u,R,-2.87+4.1*t,3.54,44,ice);
   swipeArc(bx,by,u,R*1.22,.13+3.46*t,2.4,17,ice);
   // A reduced spectator burst is anchored to the steal, not the screen.
   // Drawing edge wipes inside that transform leaves a hard rectangle.
   if(amount&&event==='snatch'&&scale===1){c.globalAlpha*=amount*.66;sweep(1,u,ice);sweep(-1,u,ice)}
 }else if(event==='break'){
   c.save();c.translate(x,y+76);c.scale(1,.36);
   swipeArc(0,0,u,154+u*195,-.48+u*2,4.96,32,fire);
   c.restore();
   for(const s of [-1,1]){
    c.save();c.translate(x+s*(130+u*100),y+90+u*22);
    c.rotate(s===1?-.53:pi+.53);c.fillStyle='#ff6c30';brush(295,24,-47*s);
    c.fillStyle='#ffec84';brush(198,11,-35*s);c.restore()
   }
 }else if(event==='lift'){
    c.globalAlpha*=amount*.7;c.save();c.translate(800,490);c.scale(1.6,1);
    swipeArc(0,0,u,384+95*u,2.4+u*2.15,2.3,17,neon);
    swipeArc(0,0,u,477-44*u,5.63+u*2,1.89,26,neon);c.restore()
 }
 else if(event==='dash'||event==='guard'){c.globalAlpha*=amount;sweep(1,u,event==='dash'?neon:ice);sweep(-1,u,event==='dash'?neon:ice)}
 else if(event==='parry')explode(800,421,u,ice);
 else explode(clamp(.5+projected.x/2)*1600,clamp(.5-projected.y/2)*900,u,event==='score'?fire:neon);
 if(scale!==1)c.restore();
 c.globalAlpha=1;if(u>=1)event=''
 }
 return {draw,hit,reset}
}
