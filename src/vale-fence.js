// The play area remains open. All rails and garden beds are beyond the lines.
window.buildValeFence=function(e){
 const {T,pi,tau,sin,cos,rnd,pick,abs,rail,spray,flags,clock,foliage}=e;
 const honey=0xc38b51,oak=0x9b5b32,post=0x8e552f,bark=0x75442b;
 function garden(x,z,a,length,count){
   const f=rail.local(x,0,z,a),span=length/count;
   for(let j=0;j<count;j++){
     const g=f.local(j*span,0,0);
     for(const h of [.33,.795]){
       const u=h+rnd(-.039,.039);
       g.beam(0,h,span,u,-.032,.164,.115,h>.6?honey:oak);
       g.beam(0,h+.075,span,u+.075,.025,.023,.025,0xe3aa64);
       for(let k=0;k<4;k++){
         const d=rnd(.12,span-.69),v=h+rnd(-.058,.061);
         g.beam(d,v,d+rnd(.22,.62),v+(u-h)*.21,.029,.012,.008,0x885631)
       }
     }
     if(j===0||j===count-1||count>7&&j===4)
       g.beam(.081,.29,span-.081,.83,-.116,.13,.08,honey);
     const v=rnd(1.02,1.14);
     g.box(0,v*.45,0,.183,v*1.1,.2,post);g.box(0,v-.017,0,.193,.049,.21,honey);
     g.box(0,v+.031,0,.148,.055,.162,0xe1b078);
     g.box(-.07,v*.47,.103,.015,v*.89,.009,0xb7804c);
     for(const h of [.34,.806])g.box(0,h,.113,.052,.052,.033,0x493731)
   }
   for(let i=0;i<length*34;i++){
     const u=rnd(0,length),v=rnd(-.33,.68),h=rnd(.094,.32)*(1-.67*abs(v));
     for(let j=0;j<4;j++){
       const w=rnd(.02,.047),t=rnd(-.12,.12);
       foliage.face([f.at(u-w,-.026,v),f.at(u+w,-.026,v),f.at(u+t,h*rnd(.8,1.6),v+rnd(-.15,.15))],
         pick([0x86b829,0x498c20,0xa0cc2b,0x6dad26]),[.32,.42,1.32])
     }
   }
   for(let i=0;i<length*1.7;i++){
     const u=rnd(.1,length-.1),v=rnd(-.26,.36),h=rnd(.13,.41);
     for(let j=0;j<3;j++)spray(...f.at(u,h*.48,v),.64,h*1.76,a+j*1.05,.32,0,0,0xbcf6a0,.74);
     const tone=pick([0xfffaf0,0xfffcf4,0xffbe24,0xfff8d3,0xff9967]);
     for(let k=0;k<5;k++){
       const s=rnd(.035,.081),x=u+rnd(-.24,.24),y=h*rnd(1.13,1.89),z=v+rnd(-.14,.28);
       const p=(a,r)=>f.at(x+cos(a)*r,y+sin(a)*r*.81,z-sin(a)*r*.51);
       foliage.face([f.at(x-.013,0,z),f.at(x+.013,0,z),f.at(x,y,z)],0x55821b);
       for(let j=0;j<6;j++){
         const a=j*tau/6;
         foliage.face([p(a-.45,s*.23),p(a-.33,s),p(a+.33,s),p(a+.45,s*.23)],tone,[.72,1.16,1.16,.82])
       }
       foliage.face([p(0,s*.47),p(pi*.66,s*.47),p(pi*1.33,s*.47)],0xffb21e)
     }
   }
   for(let i=0;i<length*5;i++){
     const v=rnd(-.3,.52),h=rnd(.13,.41);
     spray(...f.at(rnd(0,length),h*.395,v),.69,h,a+rnd(-.6,.64),.23,0,3,0xeaffbf,.91);
   }
   // Timber poles support a shallow catenary of two-tone pennants.
   function string(start,end){
     for(const u of [start,end]){
       f.turn(u,0,-.17,[[0,.079],[2.68,.058],[2.76,.091],[2.85,0]],oak,8);
       f.turn(u,2.4,-.17,[[0,.081],[.14,.08]],0xffdb93,8)
     }
     const v=t=>2.64-1.6*t*(1-t),n=Math.round((end-start)/.51);
     for(let j=0;j<n;j++){
       const a=j/n,b=(j+1)/n,u=start+(end-start)*a,w=start+(end-start)*b;
       f.beam(u,v(a),w,v(b),-.17,.018,.018,bark);
       flags.face([f.at(u+.04,v(a),-.17),f.at(w-.04,v(b),-.17),f.at((u+w)*.5,v((a+b)*.5)-.49,-.13)],
         [0xffba24,0xfff8d2,0x108573,0xffcf3a,0xfff6d5][j%5],[.82,1,1.21])
     }
   }
   if(a===0){string(0,5.1);string(length-5.1,length)}
   else if(a===pi){string(0,7);string(length-7,length)}
   else string(3.4,length-3.4)
 }
 garden(-11.6,-3.39,0,23.2,12);garden(11.6,13.79,pi,23.2,12);
 garden(11.6,-3.39,-pi/2,17.18,9);garden(-11.6,13.79,pi/2,17.18,9);
 const pennants=new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true});
 pennants.onBeforeCompile=s=>{
   s.uniforms.clock=clock;
   s.vertexShader='uniform float clock;\n'+s.vertexShader.replace('#include <begin_vertex>',
     '#include <begin_vertex>\nif(gl_VertexID%3==2){float a=clock*2.7+position.z+position.x*1.42;transformed.x+=.069*sin(a);transformed.z+=.13*cos(a);transformed.y+=.038*sin(a*2.);}')
 };
 flags.finish('festival pennants',false,pennants);
};
