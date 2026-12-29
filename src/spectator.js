// Render both seats on the same delayed timeline. Never interpolate outcomes,
// possession, the start of a jump or the transition to a ball in flight.
function watchTrack(initial,motion,now,preroll=85){
 const queue=[],continuous=[0,1,2,3,7,9,12,26,28,29],timers=[4,5,10,25,27];
 function push(data,cues,time){
   if(queue.length>=24)queue.shift();
   queue.push({data,cues:cues||[0,0,0,0,0],time});
 }
 push(initial,motion,now-preroll);
 function sample(time){
   while(queue.length>1&&queue[1].time<=time)queue.shift();
   const [a,b]=queue;
   if(!b||time<=a.time||b.time-a.time>250)return a;
   const u=(time-a.time)/(b.time-a.time),d=a.data.slice(),n=b.data;
   const blend=k=>{d[k]+=(n[k]-d[k])*u};
   for(const k of continuous)blend(k);
   for(const k of timers)if(n[k]<=d[k])blend(k);
   if(d[8]>=0&&n[8]>=0)blend(8);
   if(d[13]&&n[13]&&a.cues[4]===b.cues[4])for(let k=14;k<=18;k++)blend(k);
   const delta=n[30]-d[30];
   d[30]+=Math.atan2(Math.sin(delta),Math.cos(delta))*u;
   let beat=n[11]-d[11];
   if(beat<-.5)beat++;
   d[11]=(d[11]+beat*u+1)%1;
   return {data:d,cues:a.cues}
 }
 return {push,sample}
}

function createSpectator({scene,camera,rival,ball,blob,hud,down,pref,trail,ink,FX,gear,hoop,crown}){
 const $=s=>document.querySelector(s),pi=Math.PI,V=()=>new THREE.Vector3();
 const clamp=x=>Math.min(1,Math.max(0,x)),ease=x=>clamp(x)**2*(3-2*clamp(x));
 const actors=[rival],point=V(),move=V(),focus=V(),axis=V(),impact=V(),grip=V();
 const call=$('#watchCall'),styles=['','高手上篮','指尖挑篮','低手上篮','凌空换手'];
 let spotLabel,tracks,owner,ids,score,yaw,pitch,paused,active=false,auto,cut,distance,clock=0;
 let previous,shown,notice,life,priority,runs,paint,champion=-1;
 const rings=[0xd6ff44,0xff7953].map(color=>{
   const ring=new THREE.Mesh(new THREE.RingGeometry(.46,.49,48),new THREE.MeshBasicMaterial({
     color,transparent:true,opacity:.82,depthWrite:false
   }));
   ring.rotation.x=-pi/2;ring.visible=false;scene.add(ring);return ring
 });
 const tags=[0,1].map(i=>{
   const tag=document.createElement('span');
   tag.className='courtTag seat'+i;hud.append(tag);return tag
 });
 function reset(){
   auto=false;camera.fov=pref.fov;camera.position.set(7,5.2,10);
   yaw=Math.atan2(7,5.8);pitch=-.37
 }
 function setChampion(room){
   champion=room.ids.slice(0,2).indexOf(room.champion)
 }
 function enter(m,room,site){
   spotLabel=site;
   if(!active){reset();auto=true;cut=true}
   if(!actors[1]){
     actors.push(createAthlete(true));scene.add(actors[1].root)
   }
   active=true;paused=m.paused;owner=m.owner;score=m.score;ids=room.ids.slice(0,2).map(id=>room.names[id]);
   setChampion(room);
   crown.hide();
   paint??=createWatchPaint(scene);
   paint.reset();
   hud.classList.add('watching');$('#watchHud').hidden=false;
   $('.team .playerName').textContent=ids[0];
   $('#cpu').nextSibling.textContent=ids[1];
   $('#possession').textContent='观战';$('#clock').style.color='';
   trail?.reset();ink.reset();call.hidden=true;life=priority=0;notice='';runs=[0,0];
   const now=performance.now();
   tracks=m.states.map((data,i)=>{
     const attack=i===owner;
     if(!data){
       data=Array(31).fill(0);
       data[1]=attack?7.11:4.7;data[7]=12;data[8]=-1;
       data[11]=.5;data[12]=1;data[30]=attack?0:pi;
     }
     actors[i].setSkin(room.members[i]?.avatar);
     actors[i].root.visible=true;tags[i].textContent=ids[i]+(attack?'　攻':'　防');
     return watchTrack(data,m.motion?.[i],now)
   });
   shown=tracks.map(track=>track.sample(now));
   previous=m.states[owner]?shown:null;
   // Late spectators should see an in-progress guard or dash without
   // replaying the whistle or the sound of an earlier scoring event.
   if(previous&&!shown[owner].data[19])paintSkills(shown[owner].data,shown[1-owner].data,shown[owner].cues);
 }
 function leave(){
   if(!active)return;
   active=paused=false;actors[1].root.visible=false;
   crown.hide();paint.reset();champion=-1;
   for(const ring of rings)ring.visible=false;
   trail?.reset();ink.reset();call.hidden=true;
   hud.classList.remove('watching');$('#watchHud').hidden=true;
 }
 function look(x,y){
   if(!x&&!y)return;
   auto=false;
   const k=.00195*pref.sensitivity/100;
   yaw-=x*k;pitch=THREE.MathUtils.clamp(pitch-y*k,-1.54,1.54)
 }
 function frameCourt(dt,h,d){
   const x=down('KeyD')-down('KeyA'),z=down('KeyW')-down('KeyS'),y=down('KeyE')-down('KeyQ');
   if(x||z||y)auto=false;
   const p=camera.position;
   if(auto){
     // Keep the same sideline throughout a possession. Fit the rim, players
     // and shot inside the safe area below the scoreboard.
     yaw=1.04;pitch=-.35;camera.fov=47;
     camera.rotation.set(pitch,yaw,0,'YXZ');
     const follow=pref.follow/100,flight=h[13]?pref.flight/100*(h[19]?ease(h[21]):1):0;
     point.set((h[0]+d[0])*.36,1.68,(h[1]+d[1])*.31)
       .lerp(move.set(0,1.68,3.6),1-follow);
     if(flight)point.lerp(move.set(h[14],Math.min(5,h[15]),h[16]),.23*flight);
     focus.lerp(point,cut?1:1-Math.exp(-5*dt));
     const inverse=camera.quaternion.clone().invert(),tan=Math.tan(camera.fov*pi/360);
     let fit=7.3;
     function include(x,y,z){
       point.set(x,y,z).sub(focus).applyQuaternion(inverse);
       fit=Math.max(fit,point.z+Math.max(Math.abs(point.x)/(.84*camera.aspect),Math.abs(point.y)/.66)/tan)
     }
     include(0,3.65,0);
     for(const a of [h,d]){include(a[0],0,a[1]);include(a[0],2.7,a[1])}
     if(h[13]&&!h[19])include(h[14],h[15]+.5,h[16]);
     distance=cut?fit:distance+(fit-distance)*(1-Math.exp(-(fit>distance?10:2.6)*dt));
     p.copy(focus).addScaledVector(axis.set(0,0,1).applyQuaternion(camera.quaternion),distance);
     cut=false
   }else{
     move.set(x*Math.cos(yaw)-z*Math.sin(yaw),y,-x*Math.sin(yaw)-z*Math.cos(yaw));
     p.addScaledVector(move.normalize(),dt*(down('ShiftLeft')||down('ShiftRight')?15:6));
     p.clamp(point.set(-15,.4,-7),axis.set(15,16,18));
     camera.rotation.set(pitch,yaw,0,'YXZ');
     camera.fov+=(pref.fov-camera.fov)*(1-Math.exp(-4*dt));
   }
   camera.updateProjectionMatrix();camera.updateMatrixWorld();
   $('#watchHud b').textContent=auto?'转播跟拍':'自由观战'
 }
 function drawActor(i,dt,h,style){
   const {root,pose}=actors[i],attack=i===owner;
   const data=shown[i].data,[x,z,vx,vz,block,guard,,,shot,gather,dash,beat,side,air,,,,age,follow]=data;
   rings[i].visible=true;rings[i].position.set(x,.014,z);
   root.position.set(x,0,z);root.rotation.y=data[30]+pi;
   const jump=attack?remoteElevation(data,style):.38*Math.sin(pi*block/.72);
   const speed=h[19]||air?0:clamp(Math.hypot(vx,vz)/5);
   runs[i]+=(speed-runs[i])*(1-Math.exp(-18*dt));
   const ended=h[19]?clamp((h[19]===5?1.13:1.04)-h[21]):0,stolen=h[19]===6||h[19]===7;
   let swipe=null;
   if(!attack&&(h[23]||stolen)){
     const hit=stolen?point.set(-.2,1.02,.5):root.worldToLocal(point.set(h[22],h[23],h[24]));
     swipe={hit,side:hit.x<0?-1:1,weight:stolen?ease(ended/.14):ease(h[17]/.095)*(1-ease((ended-.19)/.23)),down:stolen?0:ease(ended/.215)}
   }
   const local=pose({t:clock,dt,flightAge:air?age:-1,finish:style,fake:attack?shown[i].cues[1]:0,defend:!attack,speed:runs[i],side:(vx*Math.cos(data[30])-vz*Math.sin(data[30]))/4,
     jump,swipe,parry:clamp((guard-.38)*5),raised:data[26],
     steal:ease((.58-data[25])/.1)*ease((data[25]-.18)/.17),
     dribble:1-(2*beat-1)**2,hand:-side,gather:gather*(1-ease((age-.12)/.46)),release:Math.sin(pi*follow),
     stun:clamp(data[29]*3),dash:clamp(dash*4)});
   if(attack){
     grip.copy(root.localToWorld(point.copy(local)));
     ball.position.copy(grip);
     if(air)ball.position.lerp(point.set(h[14],h[15],h[16]),ease(age/.085));
     if(stolen)ball.position.lerp(actors[1-owner].root.localToWorld(point.set(-.2,.93,.35)),ease(ended/.23));
     ball.rotateX(-dt*(h[19]===5?15:5.7))
   }
   point.copy(root.position);point.y=(i===champion?2.59:2.26)+jump+.25*Math.max(gather,data[26]);point.project(camera);
   const tag=tags[i];tag.hidden=Math.abs(point.z)>1||Math.abs(point.x)>.97||Math.abs(point.y)>.96;
   tag.style.left=(50+point.x*50)+'%';tag.style.top=(50-point.y*50)+'%';
 }
 function placeTags(){
   // Keep the projected ball and the block contact point clear of labels.
   point.copy(ball.position).project(camera);
   const bx=(1+point.x)*innerWidth/2,by=(1-point.y)*innerHeight/2;
   const rects=tags.map(tag=>tag.getBoundingClientRect());
   let last=null;
   for(const i of [owner,1-owner]){
     if(tags[i].hidden)continue;
     const r=rects[i];
     let bottom=r.bottom;
     if(last&&r.right>last.left&&r.left<last.right&&Math.abs(bottom-last.bottom)<r.height+4)
       bottom=last.bottom-r.height-4;
     if(bx>r.left-22&&bx<r.right+22&&by>bottom-r.height-22&&by<bottom+22)
       bottom=by-24;
     if(last&&r.right>last.left&&r.left<last.right&&Math.abs(bottom-last.bottom)<r.height+4)
       bottom=last.bottom-r.height-4;
     if(bottom!==r.bottom)tags[i].style.top=bottom+'px';
     last={left:r.left,right:r.right,bottom}
   }
 }
 function announce(text,defense,rank,duration=.7){
   if(priority>rank&&life>0)return;
   life=duration;priority=rank;notice=ids[defense?1-owner:owner]+'　'+text;
   call.className=(defense?'defense ':'')+(rank===4?'result':'')
 }
 function paintSkills(h,d,cues,a=[],b=[],old=[]){
   if(!pref.splash)return;
   const rising=(n,p)=>n>0&&(!p||n>p+.09);
   if(rising(h[10],a[10]))paint.start(owner,'dash',h[0],h[1],h[30]);
   else if(rising(cues[2],old[2]))paint.start(owner,'back',h[0],h[1],h[30]);
   if(rising(d[27],b[27]))paint.start(1-owner,'lunge',d[0],d[1],d[30]);
   else if(rising(d[5],b[5]))paint.start(1-owner,'guard',d[0],d[1],d[30])
 }
 function events(dt,h,d,cues){
   life-=dt;
   const [style,fake,back,points,contact]=cues;
   const a=previous?.[owner].data||[],b=previous?.[1-owner].data||[],old=previous?.[owner].cues||[];
   const result=h[19];
   if(!a[19])paintSkills(h,d,cues,a,b,old);
   if(result){
     const label=['','命中  +'+h[20],'未命中','踩线出界','进攻超时','封盖','蓝防抢断','切球抢断'][result];
     announce(label||'回合结束',result>=5,4);
     if(!a[19]){
       if(result===1){impact.copy(hoop);ink.hit('score');gear.swish();FX('goal')}
       else if(result===5){impact.set(h[22],h[23],h[24]);ink.hit('block');FX('swat')}
       else if(result>=6){impact.copy(ball.position);ink.hit('snatch');FX('parry')}
       else FX(result===2?'bounce':'whistle')
     }
   }else{
     if(h[10]&&!a[10]){announce('突破',false,1);ink.hit('dash');FX('dash')}
     if(d[5]&&!b[5]){announce('蓝防',true,2);ink.hit('guard');FX('dash')}
     if(d[27]&&!b[27])announce('蓝防飞扑',true,2);
     if(d[25]&&!b[25])announce('伸手切球',true,1);
     if(d[4]&&!b[4]){announce('起跳封堵',true,2);FX('shoe')}
     if(fake&&!old[1])announce('投篮假动作',false,2);
     if(back&&!old[2])announce('后撤步',false,2);
     if(style&&!old[0]){announce(styles[style],false,3);ink.hit('lift')}
     if(!h[13]&&h[8]<0&&a[11]-h[11]>.5)FX('bounce',.58);
     if(h[13]&&!a[13]){
       announce(styles[style]||(points===3?'三分出手':points===2?'两分出手':'投篮出手'),false,3,.95);FX('shot')
     }
     if(contact&&contact!==old[4]){FX(contact>0?'rim':'board');announce(contact>0?'碰筐':'打板',false,3,.42)}
   }
   previous=shown;
   call.hidden=life<=0||paused;call.textContent=notice;
 }
 function draw(dt){
   const step=paused?0:dt;
   clock+=step;
   if(!paused){
     const time=performance.now()-85;
     shown=tracks.map(track=>track.sample(time))
   }
   const {data:h,cues}=shown[owner],d=shown[1-owner].data;
   frameCourt(dt,h,d);
   drawActor(1-owner,step,h,0);drawActor(owner,step,h,cues[0]);
   placeTags();
   ball.visible=blob.visible=true;blob.position.set(ball.position.x,.007,ball.position.z);
   if(champion>=0)crown.show(actors[champion],camera,ball,clock);
   else crown.hide();
   blob.material.opacity=1/(1+ball.position.y);
   events(step,h,d,cues);
   paint.update(step,actors,pref.splash/100);
   if(step)trail?.update({dt:step,t:clock,me:actors[owner].root.position,ai:actors[1-owner].root.position,
     eyePosition:camera.position,ball:ball.position,air:h[13],dash:h[10]||(cues[0]===4&&!h[13]),
     aiDash:d[5]>.72||d[27]>.48,goal:h[19]===1,blocked:h[19]===5});
   if(pref.splash)ink.draw(step,point.copy(impact).project(camera),0,pref.splash/100,h[19]?.43:1);
   else ink.reset();
   $('#clock').textContent=String(Math.max(0,Math.ceil(h[7]))).padStart(2,'0');
   for(let i=0;i<2;i++)$(i?'#cpu':'#you').textContent=String(score[i]+(i===owner?h[20]:0)).padStart(2,'0');
   $('#target').textContent=paused?'场上暂停':(ids[owner]+' 进攻　·　'+(spotLabel||'先得 11 分'));
   $('#pauseHint').textContent=document.pointerLockElement?'ESC　观战菜单':'点击球场控制镜头';
 }
 return {enter,leave,look,reset,draw,setChampion,get active(){return active},get paused(){return paused},
   toggle(){auto=!auto;cut=auto},state(m){tracks[m.seat].push(m.data,m.motion,performance.now())},
   pause(value){paused=value}};
}
