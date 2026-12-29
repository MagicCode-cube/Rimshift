// The same two dies are used for the 3D medal, buttons and fallback renderer.
window.createOpenCoin=function(parent,choose){
 const stage=document.createElement('div'),tau=2*Math.PI;
 stage.className='oc-stage';stage.hidden=true;parent.append(stage);
 stage.innerHTML='<canvas class="oc-fx"></canvas><div class="oc-head"><small>RIMSHIFT　 /　 COIN TOSS</small><h2>选择硬币正反面</h2></div>'+
   [1,2].map(()=>'<section class="oc-card"><small></small><span class="portrait"></span><strong></strong><b></b></section>').join('')+
   '<canvas class="oc-medal" width="640" height="640"></canvas><p aria-live="polite"></p><div class="oc-coin-options"><button data-face="0">正面</button><button data-face="1">反面</button></div>';
 const $=s=>stage.querySelector(s),cards=[...stage.querySelectorAll('section')],buttons=[...stage.querySelectorAll('button')];
 const fx=$('.oc-fx'),c=fx.getContext('2d'),fallback=$('.oc-medal'),m=fallback.getContext('2d');
 let coin=fallback;
 const names=['正面','反面'],green='#36ff97',blue='#34ceff';
 function disc(ctx,x,y,r,color){
   ctx.fillStyle=color;ctx.beginPath();ctx.arc(x,y,r,0,tau);ctx.fill()
 }
 function face(i){
   const canvas=document.createElement('canvas');canvas.width=canvas.height=512;
   const g=canvas.getContext('2d');g.translate(256,256);
   const grad=g.createLinearGradient(-165,-194,165,194);
   (i?['#8491b7','#ffffff','#b0c1db','#7885a6','#effaff','#8898bb']:['#a86419','#fff9bd','#ffc95a','#c97c21','#fff0a0','#b56c15']).forEach((v,j)=>grad.addColorStop(j/5,v));
   const low=i?'#3c4664':'#783608';
   for(const [r,col] of [[256,grad],[241,low],[236,grad],[201,low],[196,grad],[185,low]])disc(g,0,0,r,col);
   g.fillStyle=low;g.save();
   for(let j=0;j<96;j++){g.fillRect(-2,206,4,j%4?13:24);g.rotate(tau/96)}g.restore();
   g.fillStyle=grad;g.strokeStyle=low;g.lineWidth=11;
   if(i){
     g.fill(new Path2D('M-110 9L-8 -140H105L14 -29H114L-89 149L-27 9Z'))
   }else{
     g.rotate(-.53);disc(g,0,0,135,grad);
     g.stroke(new Path2D('M-135 0H135M0 -135V135M-89 -102Q-2 0 -89 102M89 -102Q2 0 89 102'))
   }
   return canvas
 }
 const faces=[face(0),face(1)];
 buttons.forEach((b,i)=>{b.prepend(faces[i]);b.onclick=()=>{if(!b.disabled){window.effects?.play('ui');choose(i)}}});
 function mint(T){
   if(!T)return;
   const canvas=document.createElement('canvas'),gl=canvas.getContext('webgl2',{alpha:true,antialias:true});
   if(!gl)return;
   const renderer=new T.WebGLRenderer({canvas,context:gl,alpha:true,antialias:true});
   renderer.setSize(512,512,false);
   const scene=new T.Scene(),camera=new T.PerspectiveCamera(26,1,.1,12),model=new T.Group();
   camera.position.z=5.28;scene.add(model,new T.AmbientLight(0xfffbef,1.42));
   const key=new T.DirectionalLight(0xfff8d7,1.77),rim=new T.DirectionalLight(0xbde9ff,2.15);
   key.position.set(-1,3,2);rim.position.set(1,-.3,-1);scene.add(key,rim);
   const metal=color=>new T.MeshPhongMaterial({color,specular:0x9d926b,shininess:47});
   const gold=metal(0xe4a24a),silver=metal(0xc8d7eb),bronze=metal(0x824517);
   function mesh(group,g,mat,z=0){
     const o=new T.Mesh(g,mat);o.position.z=z;group.add(o);return o
   }
   mesh(model,new T.CylinderGeometry(.982,.982,.147,112).rotateX(Math.PI/2),bronze);
   const teeth=new T.InstancedMesh(new T.BoxGeometry(.031,.126,.024),gold,112);
   const matrix=new T.Matrix4();
   for(let j=0;j<teeth.count;j++){
     const a=tau*j/teeth.count;
     matrix.makeRotationZ(a).multiply(new T.Matrix4().makeRotationX(Math.PI/2));
     matrix.setPosition(-.982*Math.sin(a),.982*Math.cos(a),0);teeth.setMatrixAt(j,matrix)
   }
   model.add(teeth);
   faces.forEach((die,i)=>{
     const front=new T.Group(),alloy=i?silver:gold;
     front.rotation.x=i*Math.PI;model.add(front);
     const map=new T.CanvasTexture(die);map.colorSpace=T.SRGBColorSpace;
     const faceMat=metal(0xffffff);faceMat.specular.setHex(0x3e3826);faceMat.map=map;faceMat.bumpMap=map;faceMat.bumpScale=.003;
     mesh(front,new T.CircleGeometry(.978,112),faceMat,.075);
     for(const r of [.977,.757])mesh(front,new T.TorusGeometry(r,.018,8,112),alloy,.075);
     if(i){
       const shape=new T.Shape();
       shape.moveTo(-.45,-.04);shape.lineTo(-.03,.54);shape.lineTo(.4,.54);shape.lineTo(.05,.11);
       shape.lineTo(.43,.11);shape.lineTo(-.34,-.57);shape.lineTo(-.11,-.04);shape.closePath();
       mesh(front,new T.ExtrudeGeometry(shape,{depth:.023,bevelSegments:2,bevelSize:.014,bevelThickness:.012}),silver,.079)
     }else{
       // Domed basketball emboss, registered to the printed seams.
       const dome=new T.CircleGeometry(.52,96);
       {
         const uv=dome.attributes.uv;
         for(let j=0;j<uv.count;j++)uv.setXY(j,.5+(uv.getX(j)-.5)*.531,.5+(uv.getY(j)-.5)*.531)
       }
       dome.attributes.position.setZ(0,.034);dome.computeVertexNormals();
       mesh(front,dome,faceMat,.094);
       mesh(front,new T.TorusGeometry(.521,.019,8,96),gold,.089)
     }
   });
   canvas.className='oc-medal';coin.replaceWith(canvas);coin=canvas;
   canvas.addEventListener('webglcontextlost',()=>{canvas.replaceWith(fallback);coin=fallback;render3D=null});
   return (angle,roll,hit)=>{
     model.rotation.set(angle,0,roll,'ZXY');
     key.position.x=-1+.54*Math.sin(angle*5);
     renderer.render(scene,camera);
     if(hit){
       canvas.style.filter='sepia(1) hue-rotate(95deg) saturate(3.2) drop-shadow(0 0 14px #2affac88)'
     }else canvas.style.removeProperty('filter')
   }
 }
 let render3D;
 try{render3D=mint(window.THREE)}catch{render3D=null}
 function drawCoin(angle,roll,hit){
   m.clearRect(0,0,640,640);m.save();m.translate(320,320);m.rotate(roll);
   const cs=Math.cos(angle),sn=Math.sin(angle),dz=sn*20,side=cs<0?1:0;
   // Each strip joins the ±20 depth rings, with a radial normal for the
   // alternating teeth and a narrow specular response at grazing angles.
   for(let j=0;j<96;j++){
     const a=tau*j/96,b=a+tau/96;
     if(Math.sin((a+b)*.5)*sn<0)continue;
     const x=268*Math.cos(a),y=268*Math.sin(a)*cs,u=268*Math.cos(b),v=268*Math.sin(b)*cs;
     const shine=Math.pow(Math.max(0,Math.cos(a+1.93)),8);
     m.fillStyle=m.strokeStyle='hsl(39 86% '+(29+18*(j%2)+41*shine)+'%)';
     m.beginPath();m.moveTo(x,y-dz);m.lineTo(u,v-dz);m.lineTo(u,v+dz);m.lineTo(x,y+dz);m.closePath();m.fill();m.stroke()
   }
   m.translate(0,side?dz:-dz);m.scale(1,Math.abs(cs));m.drawImage(faces[side],-268,-268,536,536);
   if(hit){
     m.beginPath();m.arc(0,0,268,0,tau);m.clip();m.globalCompositeOperation='source-atop';
     m.fillStyle='#05f199b8';
     for(let j=-5;j<=5;j++)m.fillRect(-295+j*17,j*55,Math.min(700,hit*4200-j*25),54+Math.sin(j)*4);
     m.globalCompositeOperation='multiply';m.drawImage(faces[side],-268,-268,536,536)
   }
   m.restore()
 }
 let state,raf,began,landed,launch,width,height,scale,R,x,y,deadline;
 const timer=document.createElement('span');
 timer.className='oc-timer';timer.setAttribute('role','timer');
 $('.oc-head').append(timer);
 function clock(now){
   const seconds=Math.max(0,Math.min(10,Math.ceil((deadline-now)/1000))),text=seconds+' 秒';
   if(timer.textContent!==text){
     timer.textContent=text;timer.classList.toggle('oc-urgent',seconds<=3)
   }
 }
 const clamp=t=>Math.max(0,Math.min(t,1));
 function size(){
   width=stage.clientWidth;height=stage.clientHeight;scale=Math.min(devicePixelRatio,1.5);
   fx.width=width*scale;fx.height=height*scale;c.setTransform(scale,0,0,scale,0,0);
   R=coin.offsetWidth*.42;x=width*.5;y=coin.offsetTop;
   for(const a of cards){
     const p=a.querySelector('.portrait'),rect=p.getBoundingClientRect(),box=stage.getBoundingClientRect();
     a.cx=rect.x-box.x+rect.width/2;a.cy=rect.y-box.y+rect.height/2;a.r=rect.width*.5
   }
 }
 function paint(){
   const {players,seat,winner,faces:p}=state,me=p[seat],other=p[1-seat];
   stage.classList.toggle('oc-flight',launch&&!landed);
   stage.classList.toggle('oc-landed',landed);
   const same=p[0]!=null&&p[0]===p[1];
   timer.hidden=launch;
   $('.oc-head h2').textContent=landed?same?'同面随机首攻':'首攻揭晓':seat<0?'开局掷币':'选择硬币正反面';
   $('.oc-coin-options').hidden=launch||seat<0;
   $('p').textContent=landed?players[winner].name+'　获得首攻':launch?same?'双方都选了'+names[p[0]]+'，随机决定首攻':'硬币腾空中…':
     (seat<0?'等待双方选择':me!=null?'已选'+names[me]+'，可更换':other!=null?'对方已选'+names[other]:'猜中者先攻')+'　·　同面随机决定首攻';
   buttons.forEach((b,i)=>{b.disabled=seat<0||launch||me===i;b.setAttribute('aria-pressed',String(me===i))});
   cards.forEach((a,i)=>{
     const player=players[i],avatar=Number(player.avatar)||0;
     const icon=a.querySelector('.portrait');icon.style.setProperty('--x',avatar%3*50+'%');icon.style.setProperty('--y',Math.floor(avatar/3)*100+'%');
     icon.classList.toggle('kaiLogo',avatar===6);
     icon.textContent=avatar===6?'07':'';
     a.querySelector('small').textContent=state.solo&&i===1?'CPU':'P'+(i+1)+(seat===i?'  /  YOU':'');
     a.querySelector('strong').textContent=player.name;
     a.querySelector('b').textContent=landed?winner===i?'进攻':'防守':p[i]!=null?names[p[i]]:'待选择';
     if(landed)a.dataset.side=winner===i?'attack':'defend';else delete a.dataset.side
   })
 }
 function ink(t){
   c.save();c.translate(x,y);
   const spread=1-(1-clamp(t*3))**4;
   c.scale(R*spread,R*spread);
   c.rotate(-.43+t*.085);
   // Dry-brush streaks flow from the same stroke, with ragged margins and
   // gaps between bristles. Detached drops follow their own short arcs.
   c.lineCap='round';
   for(let i=0;i<2;i++){
     c.rotate(Math.PI);
     for(let j=0;j<78;j++){
       const h=j/78-.5,l=1.5+.34*Math.cos(88*j)**6+.36*Math.sin(j*.09+i),k=.35+h*.91;
       c.lineWidth=.004+.064*Math.sin(j*9)**4;
       c.strokeStyle=['#0aa479','#0fd77a','#35ff9a','#c1ffbd','#143c42'][j%5];
       c.globalAlpha=.46+.53*Math.cos(j*2.7)**2;
       c.beginPath();c.moveTo(-.77,.56+h);
       c.bezierCurveTo(.1,1.63+h,l*.84,1.15+h,l,k+.11*Math.sin(5*t+j*.08));c.stroke()
     }
     for(let j=0;j<92;j++){
       const a=Math.sin(j*31.7),d=1.03+Math.cos(j*8.6)**6+.29*Math.sin(j)*clamp(t);
       const px=Math.cos(a)*d,py=Math.sin(a)*d*.76+.14*t*t;
       c.globalAlpha=.88-.46*clamp(t);
       const r=.012+.084*Math.sin(j*11.83)**10;
       c.beginPath();c.ellipse(px,py,r*(1.21+Math.cos(j)*.42),r*.79,a,0,tau);
       c.fillStyle=j%3?green:'#079168';c.fill()
     }
   }
   c.restore();
   cards.forEach((a,i)=>{
     c.save();c.translate(a.cx,a.cy);c.scale(a.r,a.r);
     const color=state.winner===i?green:blue;
     const gradient=c.createLinearGradient(0,.35,0,-2.5);
     gradient.addColorStop(0,'#ffffff00');gradient.addColorStop(.4,color);
     gradient.addColorStop(.72,color+'98');gradient.addColorStop(1,color+'00');
     for(let j=0;j<22;j++){
       const phase=(j*.618+t*.91)%1,dx=Math.sin(j*12.23)*.97,dy=-phase*(2.38+.37*Math.cos(j));
       c.globalAlpha=Math.sin(phase*Math.PI)*spread;c.fillStyle=gradient;
       const w=.41-.21*phase,u=dx+.33*Math.sin(t*6+j),v=dx-.41*Math.sin(t*6+j);
       c.beginPath();c.moveTo(dx-w,.26);c.bezierCurveTo(v-w,dy*.36,u-w,dy*.6,v,dy);
       c.bezierCurveTo(u+w,dy*.71,v+w,dy*.36,dx+w,.26);c.fill();
       disc(c,v,dy-.16,.06*(1-phase),color)
     }
     c.restore()
   })
 }
 let previousTime=0;
 const cues=[[.23,'float'],[1.76,'rim'],[2.17,'bounce'],[2.37,'parry']];
 function frame(now){
   if(width!==stage.clientWidth||height!==stage.clientHeight)size();
   const t=launch?Math.max(0,(now-began)/1000):0;
   if(!launch)clock(now);
   for(const [at,key] of cues)if(previousTime<at&&t>=at&&t-at<.22)window.effects?.play(key,.45);
   previousTime=t;
   const hit=Math.max(0,t-2.37);
   if(hit&&!landed){landed=true;paint()}
   c.clearRect(0,0,width,height);
   let angle=.23*Math.cos(now*.002),roll=.09*Math.sin(now*.0015),dy=0,dx=0;
   if(launch){
     const side=state.landed??state.faces[state.winner],hold=clamp(t/.23),flight=clamp((t-.23)/1.53);
     const elapsed=Math.max(0,t-1.76);
     // Ballistic centre of mass and two inelastic rebounds. The final
     // half-turn is chosen before launch from the room's authoritative draw.
     dy=.105*hold**2*(3-2*hold)-1.22*flight*(1-flight);
     dx=.075*Math.sin(flight*tau);
     angle=.23*Math.cos(began*.002)*(1-hold)+(3+side*.5)*tau*flight;
     roll=.09*Math.sin(began*.0015)*(1-hold)+.33*Math.sin(flight*tau);
     const u=elapsed<.41?elapsed/.41:clamp((elapsed-.41)/.2);
     dy-=(elapsed<.41?.255:.064)*u*(1-u);
     angle+=(elapsed<.41?.76:-.31)*Math.sin(Math.PI*u);
     const settle=clamp(hit*3);dy*=1-settle*settle*(3-2*settle);
   }
   c.save();c.translate(x,y+R*1.24);c.scale(R*(1+dy),R*.14);
   c.globalAlpha=.46+dy;c.filter='blur(5px)';disc(c,0,0,1,'#020617');c.restore();
   if(hit)ink(hit);
   coin.style.transform='translate(-50%,-50%) translate('+dx*height+'px,'+dy*height+'px) scale('+(1-.94*Math.max(0,-dy)+.08*Math.sin(clamp(hit*3)*Math.PI))+')';
   (render3D||drawCoin)(angle,roll,hit);
   raf=requestAnimationFrame(frame)
 }
 return {
   show(s){
     state=s;stage.hidden=false;
     if(s.winner==null){
       if(s.remaining!=null||!raf||launch)deadline=performance.now()+(s.remaining??10000);
       launch=false;landed=false;clock(performance.now())
     }
     else if(!launch){launch=true;previousTime=(Number(s.elapsed)||0)/1000;began=performance.now()-previousTime*1000}
     paint();
     if(!raf){size();frame(performance.now())}
   },
   hide(){cancelAnimationFrame(raf);raf=0;stage.hidden=true;landed=launch=false}
 }
};
