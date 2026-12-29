// Practice uses a single fixed campus. Only the detailed rim and its net
// move between sockets. Player, camera, trails and ball stay in world space.
window.baitaPractice=function(frames,selectFrame){
 const goals=frames.map((frame,i)=>{
   const e=frame.elements,row=(i>>1)%2,col=i>>2,number=7*row+col+1;
   return {frame,row,col,number,label:String(number).padStart(2,'0')+' 场 · '+(e[10]>0?'北篮':'南篮'),
     siteX:e[12],siteZ:e[14],x:0,z:0,sign:1}
 });
 let ox,oz,sign,current,home;
 function place(frame){
   const e=frame.elements;
   ox=e[12];oz=e[14];sign=e[10];
   for(const g of goals){
     g.x=(g.siteX-ox)*sign;g.z=(g.siteZ-oz)*sign;
     g.sign=g.frame.elements[10]*sign;
     if(g.frame===frame)current=home=g
   }
   selectFrame(frame)
 }
 function target(g){
   if(g===current)return;
   current=g;selectFrame(g.frame)
 }
 // Choose the playing surface under the player, then use the view to
 // resolve its two baskets. Small dead bands prevent flicker on the seams.
 function choose(p,yaw){
   const x=ox+p.x*sign,z=oz+p.z*sign;
   let col=current.col,row=current.row;
   if(z<3.65)row=0;
   if(z>4.35)row=1;
   for(let i=0;i<goals.length;i+=4)
     if(Math.abs(x-goals[i].siteX)+.55<Math.abs(x-goals[col*4].siteX))col=i/4;
   const index=col*4+row*2,north=goals[index],south=goals[index+1];
   const facing=sign*Math.cos(yaw);
   const fromNorth=z-north.siteZ,fromSouth=south.siteZ-z;
   if(fromNorth<-.4)return north;
   if(fromSouth<-.4)return south;
   if(facing>.29)return north;
   if(facing<-.29)return south;
   if(Math.abs(fromNorth-fromSouth)<1.1&&(current===north||current===south))return current;
   return fromNorth<fromSouth?north:south
 }
 // No internal sidelines or midcourt barriers. Keep the body clear of the
 // actual posts, bins, netting and perimeter. 120 Hz movement prevents tunnelling.
 const fixtures=[[-.94,4,.65],[-.94,34.8,.65],[-.94,-43.36,.65],
   [64.45,31,.85],[64.45,32.15,.85],[-43,-31.5,.57],[-43,-41.5,.57]];
 function constrain(p){
   let x=ox+sign*p.x,z=oz+sign*p.z;
   function avoid(a,b,r){
     const dx=x-a,dz=z-b,len2=dx*dx+dz*dz;
     if(len2>r*r)return;
     if(len2<1e-10){x=a+r;return}
     const push=r/Math.sqrt(len2)-1;
     x+=dx*push;z+=dz*push
   }
   for(const g of goals){
     if(Math.abs(x-g.siteX)<.78)avoid(g.siteX,g.siteZ-2.25*g.frame.elements[10],.74)
   }
   for(const f of fixtures)avoid(f[0],f[1],f[2]);
   if(Math.abs(z+36.5)<.51){
     for(const a of [4.2,39.7])avoid(Math.max(a-3.34,Math.min(x,a+3.34)),-36.5,.5)
   }
   x=Math.min(64.53,Math.max(-56.26,x));
   z=Math.min(35.64,Math.max(-43.53,z));
   p.x=(x-ox)*sign;p.z=(z-oz)*sign
 }
 // Fold only a single fixed physics step into the nearest board's frame.
 // A rebound can contact a different board from the one originally aimed at.
 function step(gear,p,v,dt){
   let g=current;
   for(const other of goals){
     if(Math.abs(p.x-other.x)>1.65)continue;
     const z=(p.z-other.z)*other.sign;
     if(z>=-3.2&&z<=.94){g=other;break}
   }
   const s=g.sign;
   p.x=(p.x-g.x)*s;p.z=(p.z-g.z)*s;v.x*=s;v.z*=s;
   const event=gear.step(p,v,dt);
   p.x=g.x+p.x*s;p.z=g.z+p.z*s;v.x*=s;v.z*=s;
   if(event==='goal'&&g!==current)target(g);
   return event
 }
 return {place,choose,target,constrain,step,goals,get home(){return home},get current(){return current}}
};
