(()=>{
'use strict';
const T=THREE,$=s=>document.querySelector(s),all=s=>[...document.querySelectorAll(s)],V=(...a)=>new T.Vector3(...a),
 pi=Math.PI,clamp=(n,a=0,b=1)=>Math.max(a,Math.min(b,n)),mix=(a,b,u)=>a+(b-a)*u,damp=(x,y,n,dt)=>mix(x,y,1-Math.exp(-n*dt)),angle=a=>Math.atan2(Math.sin(a),Math.cos(a)),rnd=(a,b)=>a+(b-a)*Math.random(),ease=x=>clamp(x)**2*(3-2*clamp(x));
const view=$('#view'),hud=$('#hud'),menu=$('#menu'),overlay=$('#overlay'),guide=$('#guide'),FX=effects.play;
let renderer;
try{renderer=new T.WebGLRenderer({canvas:view,antialias:true,powerPreference:'high-performance'})}catch(e){$('#error').hidden=false;throw e}
renderer.autoClear=false;renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFSoftShadowMap;
const scene=new T.Scene(),camera=new T.PerspectiveCamera(68,1,.025,220),foreground=new T.Scene(),eyes=new T.PerspectiveCamera(68,1,.015,8);
const drawWorld=baitaLight(T,renderer);
function renderWorld(){drawWorld(scene,camera,quality&&coast.id==='baita',coast.sun,coast.dusk)}
// Reproject the existing sun depth map into eye space. The foreground
// camera remains isolated from court depth, with no second shadow pass.
function renderHands(){
 const source=coast.id==='baita'&&coast.sun.shadow;
 handGrade.value=source&&quality&&drawWorld.supported?Number(coast.dusk):-1;
 key.castShadow=!!(source?.map&&renderer.shadowMap.enabled);
 grip.value=key.castShadow&&held.visible;
 if(key.castShadow){
   key.shadow.map=source.map;
   key.shadow.mapSize.copy(source.mapSize);
   key.shadow.matrix.multiplyMatrices(source.matrix,camera.matrixWorld);
   key.shadow.bias=source.bias;
   key.shadow.normalBias=source.normalBias
 }else key.shadow.map=null;
 renderer.clearDepth();renderer.render(foreground,eyes)
}
const ink=createInk($('#ink')),trail=window.createTrail?.(scene),projected=V();
const gear=createGear(),rival=createAthlete(),hands=createHands(),ball=gear.makeBall(),held=gear.makeBall();
scene.add(gear.hoop,rival.root,ball);foreground.add(hands.root,held);
const key=new T.DirectionalLight(0xffddaa,2.13);key.position.set(1,1,-1);
const fill=new T.DirectionalLight(0xd8eaff,1.05);fill.position.set(-2,1,1);
const handSky=new T.HemisphereLight(0xfffaff,0xffbb9e,1.62);
foreground.add(handSky,key,fill);
key.shadow.autoUpdate=false;
// Shared leather textures, separate material. The world ball already goes
// through the campus response pass. Apply it once to the view model too.
const handGrade={value:-1},grip={value:false};
held.children[0].material=held.children[0].material.clone();
foreground.traverse(o=>{
 if(!o.isMesh)return;
 o.receiveShadow=true;
 o.material.onBeforeCompile=shader=>{
   shader.uniforms.handGrade=handGrade;
   shader.fragmentShader='uniform float handGrade;\n'+window.baitaResponse+shader.fragmentShader
     .replace('#include <opaque_fragment>',`
       if(handGrade>=0.)outgoingLight=printDaylight(outgoingLight,handGrade);
       #include <opaque_fragment>
     `);
   if(o.parent===held)return;
   // The held ball only exists in the foreground. Give the supporting
   // fingers contact shade without another render target or shadow pass.
   Object.assign(shader.uniforms,{grip,eyeBall:{value:held.position},eyeSun:{value:key.position}});
   shader.fragmentShader='uniform bool grip;uniform vec3 eyeBall,eyeSun;\n'+shader.fragmentShader
     .replace('#include <aomap_fragment>',`
       #include <aomap_fragment>
       if(grip){
         vec3 delta=eyeBall+vViewPosition;
         float along=dot(delta,eyeSun);
         float shade=smoothstep(.0,.045,along)*(1.-smoothstep(.107,.129,length(delta-along*eyeSun)));
         float contact=1.-smoothstep(.119,.18,length(delta));
         reflectedLight.directDiffuse*=1.-.84*shade;
         reflectedLight.directSpecular*=1.-.84*shade;
         reflectedLight.indirectDiffuse*=1.-.39*contact;
       }
     `);
 }
});
const blob=courtShadow(scene),foot=courtShadow(scene),hoop=V(0,3.05,0);
const settings=createComfort(),pref=settings.camera;
effects.setMix(settings.mix);
renderer.shadowMap.enabled=settings.graphics.shadows;
let quality=settings.graphics.quality==='high',screen='menu',training=false,t=0,last=0,mode='menu',freeze=0;
function resize(){
 let scale=Math.min(devicePixelRatio,quality?1.5:1,Math.sqrt((quality?3200000:1450000)/(innerWidth*innerHeight)));
 renderer.setPixelRatio(scale*settings.graphics.scale/100);renderer.setSize(innerWidth,innerHeight,false);
 camera.aspect=eyes.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();eyes.updateProjectionMatrix();
}
addEventListener('resize',resize);resize();
// Translucent speed strokes on the ground, also used to signal a change of direction.
// All 18 impact lines share the same lifetime and one instance buffer.
const streaks=Array.from({length:18},()=>new T.Object3D());
const cone=new T.ConeGeometry(.026,1,4);cone.rotateX(pi/2);
const burstMesh=new T.InstancedMesh(cone,new T.MeshBasicMaterial({
 transparent:true,depthWrite:false,blending:T.AdditiveBlending
}),streaks.length);
burstMesh.visible=false;burstMesh.frustumCulled=false;scene.add(burstMesh);
burstMesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
function moveBurst(dt){
 if(!burstMesh.visible)return;
 const m=burstMesh.material;
 m.opacity=Math.max(0,m.opacity-dt*2.85);
 if(!m.opacity){burstMesh.visible=false;return}
 for(let i=0;i<streaks.length;i++){
   const o=streaks[i];o.translateZ(dt*3);o.updateMatrix();burstMesh.setMatrixAt(i,o.matrix)
 }
 burstMesh.instanceMatrix.needsUpdate=true
}
let nextShadow=0,halfWidth=9,halfEnd=11.925,free=null;
function placeRim(g){
 const x=g?.x??0,z=g?.z??0;
 hoop.set(x,3.05,z);
 gear.hoop.position.set(x,0,z);gear.hoop.rotation.y=g?.sign<0?pi:0;
 gear.settleNet();
 nextShadow=0
}
const coast=createCourts(scene,(id,orientation=1,board)=>{
 nextShadow=0;gear.setCourt(id,board);
 const campus=id==='baita';
 if(free&&mode!=='menu'&&!campus){
   // Preserve the local shot when switching to a single-court map on pause.
   const s=free.current.sign;
   for(const p of [me,ball.position]){p.x=(p.x-hoop.x)*s;p.z=(p.z-hoop.z)*s}
   for(const v of [vel,dir,flight]){v.x*=s;v.z*=s}
   if(layup)layup.forward.multiplyScalar(s);
   if(s<0)yaw+=pi;
   free.target(free.home);trail?.reset()
 }
 free=campus&&training&&mode!=='menu'?coast.practice:null;
 placeRim(free?.current);
 camera.far=campus?392:220;camera.updateProjectionMatrix();
 halfWidth=campus?7.5:9;halfEnd=campus?12.425:11.925;
 if(mode!=='menu'){
   if(out(me))limit(me);
   if(out(ai))limit(ai)
   scoreUI()
 }
 key.color.setHex(id==='bay'?0xffddaa:0xfff3d9);
 key.position.set(id==='bay'?1:-orientation,1,campus?.4*orientation:-1)
});
// First-person hands are drawn by a separate camera. Put the campus sun
// into eye coordinates so it stays on the same side of the ball on turns.
let handLight='';
function syncHands(){
 const campus=coast.id==='baita';
 const light=coast.dusk?'dusk':coast.id;
 if(light!==handLight){
   handLight=light;
   if(!campus){
     key.intensity=2.13;
     fill.color.setHex(0xd8eaff);fill.intensity=1.05;fill.position.set(-2,1,1);
     handSky.color.setHex(0xfffaff);handSky.groundColor.setHex(0xffbb9e);
     handSky.intensity=1.62;handSky.position.set(0,1,0)
   }
   nextShadow=0
 }
 if(campus){
   const {sun,bounce,hemi}=coast,view=camera.matrixWorldInverse;
   key.color.copy(sun.color);key.intensity=sun.intensity;
   key.position.subVectors(sun.position,sun.target.position).transformDirection(sun.parent.matrixWorld).transformDirection(view);
   fill.color.copy(bounce.color);fill.intensity=bounce.intensity;
   fill.position.subVectors(bounce.position,bounce.target.position).transformDirection(bounce.parent.matrixWorld).transformDirection(view);
   handSky.color.copy(hemi.color);handSky.groundColor.copy(hemi.groundColor);
   handSky.intensity=hemi.intensity;handSky.position.copy(hemi.position).transformDirection(view)
 }
}
const updateText=(node,value)=>{if(node.textContent!==value)node.textContent=value};
const rangeToRim=()=>Math.hypot(me.x-hoop.x,me.z-hoop.z);
const rimYaw=()=>Math.atan2(me.x-hoop.x,me.z-hoop.z);
const radialToPlayer=p=>p.set(me.x-hoop.x,0,me.z-hoop.z);
function selectPracticeRim(){
 const g=free.choose(me,yaw);
 if(g===free.current)return;
 free.target(g);placeRim(g);scoreUI()
}
const hudPart=Object.fromEntries(['pauseHint','clock','beat','aim','range','power','zone','wipe','feedback','tell','drive small','pressure','pressure i'].map(key=>[key,$('#'+key)]));
const segmentFill=[];
const runLines=$('#rush'),needle=$('#needle'),track=$('#track'),arcLength=track.getTotalLength(),segments=all('#drive i');
for(let i=0;i<78;i++){
 const path=document.createElementNS('http://www.w3.org/2000/svg','path'),a=2*pi*i/78,dx=Math.sin(a),dy=Math.cos(a),r=1/Math.max(Math.abs(dx),Math.abs(dy));
 const width=rnd(.9,10),far=rnd(.52,.98);
 let x=800+dx*r*816,y=450+dy*r*462;
 path.setAttribute('d','M'+(x-dy*width)+' '+(y+dx*width)+'L'+(x+dy*width)+' '+(y-dx*width)+'L'+(800+dx*r*800*far)+' '+(450+dy*r*450*far)+'Z');
 path.setAttribute('opacity',rnd(.14,.68));runLines.firstElementChild.append(path)}
let layup=false,quick=false,intro=0,camLag=0,alertTime=0;
const finishNames={high:'高手上篮',finger:'指尖挑篮',low:'低手上篮',glide:'凌空换手'};
let fake=0,fakeCooldown=0,closeout=0,slip=0,slipSide=1,queued=0,glideWindow=0,cutDrive=false,dashLength=.39;
let showSide=1,straight=false,stealAnim=null;
let swat=null,blocks=0,possessions=0,arcPlay=false,deepDrought=0,lastDeep=false;
function impact(blue=false){
 if(!pref.splash)return;
 runLines.setAttribute('fill',blue?'#63eaff':'#80ff73');
 runLines.getAnimations().forEach(x=>x.cancel());
 runLines.animate([{opacity:.0095*pref.splash,transform:'scale(.98)'},{opacity:.0075*pref.splash,offset:.36},{opacity:0,transform:'scale(1.33)'}],{duration:blue?480:370,easing:'ease-out'})}
function burst(pos,blue=false){
 for(const o of streaks){
   o.position.copy(pos);o.position.y=rnd(.03,.85);o.rotation.y=rnd(0,pi*2);o.scale.z=rnd(.18,.75)
 }
 burstMesh.material.color.set(blue?0x48dfff:0x79ff8a);
 burstMesh.material.opacity=1;burstMesh.visible=true;moveBurst(0)
}
const ring=new T.Mesh(new T.RingGeometry(.69,.735,64),new T.MeshBasicMaterial({transparent:true,opacity:.94,depthWrite:false}));ring.rotation.x=-pi/2;scene.add(ring);
const heldInputs=new Map(),keys=new Set(),down=k=>Number(keys.has(k)),me=V(),ai=V(),vel=V(),av=V(),flight=V(),dir=V(),adir=V();
let yaw,pitch,lookWait,attack,clock,score=[0,0],made=0,attempts=0,stops=0,energy,beat,botBeat,hand,carry,botHand,botCarry;
let charge,load,block,parry,dash,back,cool,penalty,perfect,aiJump,aiStun,aiGuard,aiDash,aiLoad,aiShot,aiMove,aiSide,aiWait,aiFake,aiDrives,release,elapsed,stepBank,endTime,flashTime,tipTime,points,goal,shotQuality;
let air=false,preSide=0,repeats=0,mouseX=0,mouseY=0;
let shotContact=0;
const playback=createRemoteView(),shownPosition=V();
const crown=createCrown(scene);
const spectator=createSpectator({scene,camera,rival,ball,blob,hud,down,pref,trail,ink,FX,gear,hoop,crown});
const locker=createLocker(id=>{
 if(!net.active){rival.setSkin(id);scoreUI()}
});
const net=createOnline(receive,()=>{ $('#prefs').hidden=true;home() },coast,settings);
const opening=createOpening(net,coast,locker,(spot,first)=>start(false,spot,first),home);
let remoteFinish=0,remoteFake=0,remoteYaw=0,remoteFacing=0,nextSent=false,lastPacket=0,outcome=0;
// Defensive timers count down in seconds. Only the ball handler resolves contact.
let reach=0,remoteReach=0,raised=0,remoteRaised=0,lunge=0,remoteLunge=0;
let heat=0,planted=0,botEnergy=3,botRecovery=0,remotePenalty=0;
let switchWait=0;
const blueDir=V();
const outcomes=['','命中','未命中','踩线出界','进攻超时','遭到封盖','被蓝防抢断','被切球抢断'];
function receive(m){
 if(m.type==='standings'){
   const room=net.room;
   spectator.setChampion(room);
   hud.classList.toggle('vsChampion',!!room.champion&&room.ids[1-room.ids.indexOf(room.self)]===room.champion);
   return
 }
 if(m.type==='opening'){
   screen='opening';mode='menu';leaveCourt();spectator.leave();
   menu.hidden=hud.hidden=overlay.hidden=$('#prefs').hidden=$('#rotation').hidden=true;
   opening.room(net.room);return
 }
 if(['watch','round','room','done'].includes(m.type))opening.close();
 if(m.type==='watch'||m.type==='round'||m.type==='done')$('#rotation').hidden=true;
 if(spectator.active){
   if(m.type==='state')return spectator.state(m);
   if(m.type==='pause'||m.type==='resume')return spectator.pause(m.type==='pause');
 }
 switch(m.type){
 case 'watch':
   if(!spectator.active){
     training=false;mode='watch';freeze=0;ink.reset();trail?.reset();flash('transparent',0);
     foot.visible=ring.visible=false;burstMesh.visible=false;
     $('#prefs').hidden=true;resume()
   }
   spectator.enter(m,net.room,coast.practice?.home.label);
   break;
 case 'prepare':{
   const r=net.room;
   if(r.ids.indexOf(r.self)<2)rival.setSkin(r.members.slice(0,2).find(p=>p.id!==r.self)?.avatar??locker.id);
   else rival.setSkin(r.members[0]?.avatar);
   break
 }
 case 'room':
   screen='room';mode='menu';heldInputs.clear();keys.clear();spectator.leave();
   if(document.pointerLockElement)document.exitPointerLock();
   menu.hidden=hud.hidden=overlay.hidden=$('#prefs').hidden=true;
   ink.reset();trail?.reset();flash('transparent',0);
   break;
 case 'round':
   spectator.leave();
   if(m.fresh){
     $('#prefs').hidden=true;
     blocks=possessions=deepDrought=0;lastDeep=false;
     training=false;energy=3;made=attempts=stops=blocks=repeats=preSide=0;
     resume();
   }
   score=m.score;nextSent=false;outcome=lastPacket=0;remoteFacing=1;
   reset(m.attack,true);
   if(!attack){me.set(.18,0,4.7);ai.set(0,0,7.11)}
   break;
 case 'pause':if(screen!=='pause')panel('pause',true);break;
 case 'resume':playback.clear();$('#prefs').hidden=true;nextSent=false;resume();break;
 case 'done':score=m.score;panel('done');break;
 case 'state':playback.push(m,performance.now());readOpponent(m.data,m.motion);break;
 }
}
// The ball handler simulates the shot. The other player sends their
// own position and defensive windows, and follows the same ball in flight.
function publish(now){
 if(!net.active||screen!=='game'||nextSent||now-lastPacket<15)return;
 lastPacket=now;
 const packet={stamp:Math.round(now),data:[me.x,me.z,vel.x,vel.z,block,parry,facing(),clock,
   charge,load,dash,beat,carry,+air,ball.position.x,ball.position.y,ball.position.z,
   elapsed,release,outcome,goal?points:0,endTime,
   swat?.point.x??0,swat?.point.y??0,swat?.point.z??0,reach,raised,lunge,heat,penalty,angle(yaw)],
   motion:[layup?Object.keys(finishNames).indexOf(layup.style)+1:0,fake,back,air?points:0,shotContact]};
 // Keep sub-millimetre positions without sending long floating point tails.
 for(const a of [packet.data,packet.motion])for(let i=0;i<a.length;i++)a[i]=Math.round(a[i]*10000)/10000;
 net.send('state',packet);
}
function readOpponent(data,cues){
 remoteFinish=cues?.[0]||0;remoteFake=cues?.[1]||0;
 const [x,z,vx,vz,jump,guard,face,time,shot,gather,drive,bounce,side,flying,
   bx,by,bz,age,follow,result,value,remaining,sx,sy,sz,poke,handsUp,dive,stress,stagger,rotation]=data;
 ai.set(x,0,z);limit(ai);av.set(vx,0,vz);
 remoteYaw=rotation;
 if(stagger>0&&!remotePenalty){burst(me,true);FX('break');impact(true);flash('#53dcff55',.19)}
 remotePenalty=stagger;
 if(attack){
   if((guard>.7&&!aiGuard)||(dive>.48&&!remoteLunge&&!aiGuard)){burst(ai,true);FX('dash')}
   remoteReach=poke;remoteRaised=handsUp;remoteLunge=dive;aiJump=jump;aiGuard=guard;remoteFacing=face;return}
 heat=stress;clock=time;aiShot=shot;aiLoad=gather;aiDash=drive;botBeat=bounce;botCarry=-side;
 if(flying&&!air){FX('shot');mode='flight';air=true}
 if(air){
   ball.position.set(bx,by,bz);elapsed=age;release=follow;
   if(sy&&!swat)swat={point:V(sx,sy,sz),side:Math.sign(sx-me.x)||1,duration:.14,hit:false};
 }
 if(result&&mode!=='end'){
   if(result===6||result===7)takeBall(result===7);
   else if(result===5&&swat)hitSwat();
   else if(value){
     goal=true;score[1]+=value;ink.hit('away');FX('goal');flash('#ff6e3944');
     finish('对手  +'+value,value===3?'三分球':'两分球');
   }else finish(outcomes[result]||'回合结束','交换球权');
 }
 endTime=remaining;
}

function notify(s,col='#fff7e7',d=.85){
 const o=$('#feedback');o.textContent=settings.describe(s,attack?'attack':'defense');o.style.color=col;tipTime=d}
function flash(color,time=.25){if(color.startsWith('#'))color=color.slice(0,7)+Math.round(parseInt(color.slice(7),16)*pref.flash/100).toString(16).padStart(2,'0');$('#vignette').style.setProperty('--flash',color);flashTime=time}
function scoreUI(){
 $('#you').textContent=String(training?made:score[0]).padStart(2,'0');$('#cpu').textContent=String(training?attempts:score[1]).padStart(2,'0');
 const room=net.room;
 const [left,right]=all('.playerName');
 left.textContent=training?'命中':room?room.names[room.self]:'你';
 right.textContent=training?'出手':room?room.names[room.ids.find(id=>id!==room.self)]:coastRoster[locker.id].name;
 $('#target').textContent=training?(free?free.current.label:'自由练习')+'　/　命中率 '+(attempts?Math.round(made/attempts*100):0)+'%':(coast.id==='baita'?coast.practice.home.label+'　/　':'')+'先得 11 分'}
function duel(){
 screen='opening';mode='menu';leaveCourt();menu.hidden=overlay.hidden=hud.hidden=true;
 opening.solo()
}
function start(probe,selection,first=true){
 opening.close();
 coast.beginMatch(selection);
 free=probe?coast.practice:null;
 if(free){free.target(free.home);placeRim(free.home)}
 blocks=possessions=deepDrought=0;lastDeep=false;
 training=probe;score=[0,0];made=attempts=stops=repeats=preSide=0;energy=3;reset(first,true);resume()}
function reset(off,first=false){
 const roaming=free&&!first;
 const previousLook=lookWait;
 // Do not carry a held shot or guard into another possession.
 for(const [input,id] of heldInputs)if(!/^Key[WASD]$/.test(id)){heldInputs.delete(input);keys.delete(id)}
 playback.clear();
 const seats=net.room?.members.slice(0,2);
 hands.setSkin(seats?.find(p=>p.id===net.room.self)?.avatar??net.avatar);
 const other=seats?.find(p=>p.id!==net.room.self);
 rival.setSkin(other?.avatar??locker.id);remoteFinish=remoteFake=0;
 reach=remoteReach=raised=remoteRaised=lunge=remoteLunge=heat=planted=botRecovery=remotePenalty=0;
 switchWait=0;botEnergy=3;blueDir.set(0,0,0);
 shotContact=0;swat=stealAnim=null;showSide=1;straight=false;fake=fakeCooldown=closeout=slip=queued=glideWindow=0;cutDrive=false;dashLength=.39;
 hud.classList.remove('swat','denied','steal');trail?.reset();ink.reset();layup=false;quick=false;camera.fov=pref.fov;intro=.115;alertTime=0;camLag=0;air=false;mode='live';attack=off;clock=12;charge=-1;load=block=parry=dash=back=cool=penalty=perfect=aiJump=aiStun=aiGuard=aiDash=aiLoad=release=elapsed=stepBank=endTime=tipTime=lookWait=freeze=0;goal=false;aiShot=-1;aiMove='approach';aiDrives=0;
 aiSide=Math.random()>.5?1:-1;aiWait=rnd(.8,1.42);
 arcPlay=false;
 if(!off){
   ++possessions;
   const odds=lastDeep?.18:score[0]-score[1]>=3?.64:.43;
   arcPlay=deepDrought>=2||(possessions===2&&!lastDeep)||Math.random()<odds;
   if(arcPlay){aiMove='perimeter';aiWait=rnd(.72,1.17)}
 }
 aiFake=Math.random()<.25;hand=carry=1;botHand=botCarry=-1;
 energy=3;beat=botBeat=.5;
 ai.set(off?.18:0,0,off?4.7:7.25);av.set(0,0,0);
 if(roaming){
   intro=0;lookWait=previousLook;selectPracticeRim()
 }else{
   if(!training||first||out(me))me.set(0,0,off?7.11:4.9);
   vel.set(0,0,0);
   yaw=off?rimYaw():pi;pitch=off?Math.atan2(1.33,rangeToRim()):-.09
 }
 remoteYaw=off?pi:0;rival.root.rotation.y=off?0:pi;
 $('#result b').textContent=$('#result small').textContent=$('#tell').textContent='';
 showKeys(off);
 $('#possession').textContent=off?'进攻':'防守';scoreUI();
 if(off&&!training&&!net.active&&made>=1){alertTime=4}
 if(!training)notify(off?(alertTime?'紧逼防守 · 变向拉开':'进攻回合'):'防守回合 · 留意外线',off?'#dbff5a':'#83edff',1.25)
}
function showKeys(off){
 const actions=off?[['hand','换手'],['dash','突破'],['brake','后撤'],['shoot','轻点拜佛 / 按住投篮']]:
   [['guard','蓝防'],['poke','抢断'],['raise','举手'],['block','封盖']];
 $('#keys').innerHTML=actions.map(([id,title])=>'<b>'+settings.label(id)+'</b> '+title).join('　')
}
function lock(){
 if(screen!=='game'||document.pointerLockElement||document.hidden)return;
 try{view.requestPointerLock()?.catch(()=>{})}catch{}
}
function leaveCourt(){
 heldInputs.clear();keys.clear();queued=0;
 // An escaped mouse-up must never finish a held shot on resume.
 if(mode==='live'&&attack&&!layup&&charge>=0){charge=-1;quick=false}
 if(document.pointerLockElement===view)document.exitPointerLock();
}
function resume(){camera.fov=pref.fov;screen='game';hud.hidden=false;menu.hidden=overlay.hidden=true;heldInputs.clear();keys.clear();effects.start();lock();last=performance.now()}
const handbook=createGuide(guide,home,settings.describe);
function panel(name,remote=false){
 if(spectator.active&&name==='pause')name='watchMenu';
 settings.selectRole(spectator.active?'watch':attack?'attack':'defense');
 $('#swapOpponent').hidden=net.active||training||name==='help';
 $('#swapCourt').hidden=net.active||name==='help';
 $('#resume').disabled=false;$('#back').textContent=net.active?'退出房间':'返回主菜单';
 if(net.active&&name==='pause'&&screen==='game'&&!remote)net.send('pause');
 screen=name;leaveCourt();
 overlay.hidden=false;hud.hidden=true;let helping=name==='help',done=name==='done';
 $('#heading').textContent=helping?'球场手册':done?(score[0]>score[1]?'你赢了！':'下场再战'):'暂停比赛';
 overlay.classList.toggle('reading',helping);
 guide.hidden=!helping;$('#settings').hidden=helping;$('#stats').hidden=helping;
 $('#stats').textContent=(training?'自由练习':score.join('　:　'))+'　　 投篮 '+made+' / '+attempts+'　　 精防 '+stops+' 次　 盖帽 '+blocks+' 次';
 $('#resume').textContent=helping?'返回菜单　×':done?'再来一局':'继续比赛';$('#back').hidden=helping;
 if(name==='watchMenu'){
   $('#heading').textContent='自由观战';$('#resume').textContent='返回观战';
   $('#stats').textContent='观战菜单不会暂停比赛。胜者留场，败者排到队尾。'
 }
 if(helping)handbook.open();
}
function home(){
 opening.close();
 hud.classList.remove('vsChampion');
 if(free){free.target(free.home);free=null;placeRim()}
 training=false;
 screen=mode='menu';leaveCourt();spectator.leave();net.close();coast.restore();
 $('#rotation').hidden=$('#prefs').hidden=true;
 ink.reset();trail?.reset();freeze=0;runLines.getAnimations().forEach(x=>x.cancel());
 menu.hidden=false;hud.hidden=overlay.hidden=true;flash('transparent',0)
}
$('#play').onclick=duel;$('#practice').onclick=()=>start(true);$('#help').onclick=()=>panel('help');
$('#resume').onclick=()=>{
 if(spectator.active)return resume();
 if(net.active){
   net.ready();return
 }
 screen==='help'?home():screen==='done'?duel():resume()
};
$('#back').onclick=()=>{
 if(net.active)net.leave();
 else home();
};

const watchHelp=$('#watchHud div').textContent;
function updateHints(){
 $('#watchHud div').textContent=settings.describe(watchHelp,'watch');
 if(mode!=='menu')showKeys(attack)
}
updateHints();
settings.listen(group=>{
 if(group==='keys')updateHints();
 if(group==='mix')effects.setMix(settings.mix);
 if(group==='graphics'){
   quality=settings.graphics.quality==='high';
   renderer.shadowMap.enabled=settings.graphics.shadows;nextShadow=0;resize()
 }
});
$('#full').onclick=async()=>{try{if(!document.fullscreenElement)await document.documentElement.requestFullscreen();else await document.exitFullscreen()}catch{}};
for(let o of all('button'))o.addEventListener('click',()=>FX('ui'));
document.addEventListener('pointerlockchange',()=>{
 // Pointer lock can resolve after arriving at a menu or switching tabs.
 if(document.pointerLockElement===view&&screen!=='game')document.exitPointerLock();
 else if(!document.pointerLockElement&&screen==='game')panel('pause')
});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&screen==='game')panel('pause')});
$('#pauseHint').onclick=()=>{if(screen==='game')panel('pause')};
addEventListener('blur',()=>{if(screen==='game')panel('pause')});
addEventListener('contextmenu',e=>e.preventDefault());
addEventListener('mousemove',e=>{
 if(screen!=='game'){mouseX=e.clientX/innerWidth-.5;mouseY=e.clientY/innerHeight-.5;return}
 if(spectator.active){
   if(document.pointerLockElement===view)spectator.look(e.movementX,e.movementY);
   return
 }
 if((!free&&mode!=='live'&&pref.flight>0)||Math.abs(e.movementX)+Math.abs(e.movementY)>450)return;
 let s=.00195*pref.sensitivity/100;yaw-=e.movementX*s;pitch=clamp(pitch-e.movementY*s,-.89,1.32);lookWait=.86;
});
function press(input){
 const id=settings.code(input,spectator.active?'watch':attack?'attack':'defense');
 if(!id||heldInputs.has(input))return;
 if(id==='KeyP'){panel('pause');return}
 if(id==='KeyV'||id==='KeyM')return;
 heldInputs.set(input,id);
 if(keys.has(id))return;
 keys.add(id);
 if(spectator.active){
   if(id==='KeyR')spectator.reset();
   if(id==='KeyF')spectator.toggle();
   return
 }
 if(id==='dash'||id==='guard')skill();
 if(id==='hand'&&mode==='live'&&!switchWait&&!penalty&&!dash&&!back&&charge<0){
   hand=-hand;switchWait=.34;FX('bounce',.55)
 }
 if(id==='shoot'||id==='block')primary();
 if(id==='brake')brake();
 if(id==='poke')pokeBall()
}
function releaseInput(input){
 const id=heldInputs.get(input);
 if(!id)return;
 heldInputs.delete(input);
 if([...heldInputs.values()].includes(id))return;
 keys.delete(id);
 if(id==='shoot'&&screen==='game')lift()
}
addEventListener('keydown',e=>{
 if(document.querySelector('dialog[open]'))return;
 if(e.code==='Escape'){if(screen==='opening')opening.exit();else if(screen==='game')panel('pause');else if(screen==='help')home();return}
 if(screen==='help'){handbook.key(e);return}
 if(screen!=='game'||e.ctrlKey||e.metaKey||e.altKey)return;
 if(e.code==='Space'||e.code.startsWith('Arrow'))e.preventDefault();
 if(!e.repeat)press(e.code)
});
addEventListener('keyup',e=>releaseInput(e.code));
view.addEventListener('mousedown',e=>{
 if(screen!=='game')return;
 e.preventDefault();
 if(!document.pointerLockElement){lock();if(net.active&&e.button===0)return}
 press('Mouse'+e.button)
});
addEventListener('mouseup',e=>releaseInput('Mouse'+e.button));
view.addEventListener('auxclick',e=>e.preventDefault());
const dist=()=>me.distanceTo(ai),facing=()=>Math.cos(yaw-Math.atan2(me.x-ai.x,me.z-ai.z)),onBeat=()=>Math.min(beat,1-beat)<.165-heat*.05;
// Very short taps are a live-dribble hesitation. The shot and the fake
// share the first frames, so either can still be cancelled into a drive.
function fakeShot(){
 if(fakeCooldown>0){charge=-1;quick=false;return}
 charge=-1;quick=false;beat=.5;fake=.54;fakeCooldown=.86;
 FX('shoe');
 const bite=!net.active&&!training&&dist()<4.85&&me.clone().sub(ai).dot(me)>0&&aiJump<.22;
 if(bite&&(aiWait<1.12||perfect>.43)&&!remoteReach){closeout=.83;aiStun=Math.min(aiStun,.09);aiGuard=0}
 notify(closeout?'拜佛 · 诱出防守':'拜佛','#ffe472',.51);
}
function getFinish(){
 const d=rangeToRim(),aligned=Math.cos(yaw-rimYaw())>.36;
 if(!aligned||d<.72||(free&&(me.z-hoop.z)*free.current.sign<-.15))return '';
 if((dash>0||glideWindow>0)&&d<4.75)return 'glide';
 if(d>3.05||(vel.length()<2.4&&!perfect))return '';
 const angleIn=Math.acos(clamp((me.z-hoop.z)*(free?.current.sign??1)/d,-1,1));
 return angleIn<.52?'high':angleIn<1.04?'finger':'low'
}
function takeOff(style){
 const forward=radialToPlayer(V()),d=forward.length(),sideSpeed=(vel.x*forward.z-vel.z*forward.x)/d;
 const side=Math.abs(forward.x)>.48?Math.sign(forward.x)*(free?.current.sign??1):Math.abs(sideSpeed)>1.3?Math.sign(sideSpeed):hand;
 const time={high:.425,finger:.47,low:.48,glide:.59}[style];
 layup={style,side,time,origin:me.clone(),forward:forward.divideScalar(d),arc:clamp(sideSpeed*.072,-.54,.54),distance:d};
 if(style==='glide'){
  layup.arc=Math.abs(layup.arc)<.22?side*.36:layup.arc;
  ink.hit('lift');FX('float')
 }
 charge=0;dash=back=fake=queued=0;quick=false;
 notify(finishNames[style],'#e1ff72',time)
}
function pokeBall(){
 if(mode!=='live'||block||parry>.38||reach||penalty)return;
 if(energy<1)return notify('能量不足','#ffab66',.45);
 energy--;parry=0;raised=0;reach=.58;cool=.58;FX('shoe');
 notify('切球','#6feaff',.24)
}
function canJump(){
 return mode==='live'||(mode==='flight'&&!swat&&elapsed<.18)
}
function primary(){
 if(!attack&&screen==='game'&&canJump()&&!block&&!reach&&!penalty){
   if(parry && parry<.71&&parry>.38)return;
   if(parry>=.71){
     lunge=.72;parry=0;
     if(!blueDir.lengthSq())blueDir.set(-Math.sin(yaw),0,-Math.cos(yaw));
     notify('飞身扑盖','#74eaff',.45)
   }
   raised=0;block=.72;FX('shoe');return
 }
 if(screen!=='game'||mode!=='live'||penalty>0)return;
 if(attack){
  if(charge>=0)return;
  if(free)selectPracticeRim();
  const style=getFinish();
  if(style){takeOff(style);return}
  if(dash>0){
   // A click during the first sidestep stays buffered through the cut.
   queued=dash+.29;return
  }
  if(contested()&&dist()<1.48)notify('贴身防守 · 右键后撤','#ffab66',.68);
  showSide=carry<0?-1:1;fake=0;charge=0;quick=false;back=0
 }
}
function lift(){
 if(screen!=='game'||!attack||mode!=='live'||charge<0||layup)return;
 if(charge<.225)fakeShot();
 else if(charge<.34)quick=true;
 else launch()
}
function skill(){
 if((attack?mode!=='live':!canJump())||penalty||layup||block||reach)return;
 if(attack&&charge>=0&&charge<=.46){
   if(fakeCooldown||cool||energy<1+(heat>.8?1:0))return;
   fakeShot()
 }
 if(charge>=0||cool>0)return;
 if(attack){
 const good=onBeat(),cross=closeout>0||fake>0,cost=(good||cross?1:2)+(heat>.8?1:0);
 if(energy<cost){notify('能量不足 · 等待落球','#ffe589');return}
 const lateral=down('KeyD')-down('KeyA');
 straight=!!down('KeyW')&&!lateral;
 let side=lateral||-hand;
 if(!straight)hand=side;
 energy-=cost;dash=cross?.59:straight?.455:.39;dashLength=dash;perfect=good||cross?.97:0;cool=dash+.1;back=0;
 cutDrive=cross||straight;glideWindow=dash+.23;
 const sin=Math.sin(yaw),cos=Math.cos(yaw);
 if(straight)dir.set(-sin,0,-cos);
 else dir.set(-sin*.68+side*cos*.82,0,-cos*.68-side*sin*.82).normalize();
 repeats=preSide===side?repeats+1:0;preSide=side;
 // The closeout begins before both feet leave the floor. Reward the
 // planted hesitation, but keep a straight rush into set feet stoppable.
 const committed=aiJump>0||closeout>0&&closeout<.68&&dist()<3.35;
 if(!net.active&&cross&&!training&&dist()<4.85&&committed){
   aiStun=.75;aiGuard=0;aiJump=aiJump||.68;av.clampLength(0,2.4);
   energy=Math.min(3,energy+.5)
 }else if(!net.active&&!training&&dist()<2.75&&aiJump===0&&aiStun===0){
 if(!good&&repeats>=1&&!straight&&!remoteReach&&botEnergy>=1){botEnergy--;aiGuard=.55;notify('被预判！右键急停','#7de6ff',.55)}
 else if(!straight)aiStun=good?.48:.26}
 closeout=fake=0;
 ink.hit('dash');impact();FX('dash');flash('#0beb6f72');burst(me);
 if(!aiGuard)notify(cross?'拜佛过人 · 切入':straight?'直线绿闪':good?'节拍绿闪 · 省一格':'绿闪突破','#7aff9c',.66)
 }else if(!parry){
 if(energy<1)return notify('能量不足','#ffab66',.45);
 const x=down('KeyD')-down('KeyA'),z=down('KeyW')-down('KeyS');
 blueDir.set(Math.cos(yaw)*x-Math.sin(yaw)*z,0,-Math.sin(yaw)*x-Math.cos(yaw)*z).normalize();
 energy--;raised=0;burst(me,true);impact(true);
 ink.hit('guard');parry=.92;cool=.96;FX('dash');flash('#42bfff77',.23);if(!counter())notify(blueDir.lengthSq()?'蓝闪':'精防','#83edff',.24)}
}
// Intercept animation follows the same ball from release to palm to floor.
function startSwat(){
 const origin=ball.position.clone(),defender=attack?ai:me;
 const lane=origin.clone().sub(defender).setY(0).normalize();
 const tangent=V(lane.z,0,-lane.x);
 const point=defender.clone().addScaledVector(lane,attack?.56:.71);
 point.y=attack?2.54:2.61;
 const side=attack?Math.sign(rival.root.worldToLocal(point.clone()).x||-1):
   Math.sign(camera.worldToLocal(origin.clone()).x||1);
 swat={origin,point,side,tangent,lane,duration:clamp(origin.distanceTo(point)/6.7,.095,.173),hit:false};
 // Reach for a specific spot; the snap occurs when the leather gets there.
 flight.subVectors(point,origin).divideScalar(swat.duration)
}
function hitSwat(){
 swat.hit=true;swat.at=elapsed;
 if(!net.active||attack){
 ball.position.copy(swat.point);
 flight.copy(swat.tangent).multiplyScalar((attack?1:-1)*swat.side*5.5)
       .addScaledVector(swat.lane,2.1);flight.y=-6.4;
 }
 if(!attack){blocks++;energy=3}
 hud.classList.add('swat');hud.classList.toggle('denied',attack);
 ink.hit(attack?'denied':'block');impact(true);flash(attack?'#ff3e1ca0':'#59dfffb8',.22);
 FX('swat');freeze=.078;
 finish(attack?'遭到封盖':'排球大帽',attack?(net.active?'交换球权':'DENIED   /   '+coastRoster[locker.id].name+'  '+coastRoster[locker.id].number):'BLOCK   /   夺回球权');
 endTime=1.13
}
function handStrike(){
 const age=swat.hit?elapsed-swat.at:0;
 return {side:swat.side,weight:ease(elapsed/swat.duration)*(1-ease((age-.19)/.23)),down:ease(age/.215)}
}
function swipePose(){
 if(!swat||attack)return null;
 const hit=camera.worldToLocal(swat.point.clone());
 // The hand is in the foreground camera. Match the projected contact point.
 hit.multiplyScalar(.67/Math.max(.35,-hit.z));
 hit.y=clamp(hit.y,-.08,.32);hit.x=clamp(hit.x,-.34,.34);
 return {...handStrike(),hit}
}
function botSwipe(){
 if(!swat||!attack)return null;
 return {...handStrike(),hit:rival.root.worldToLocal(swat.point.clone())}
}
function snatchPose(){
 if(!stealAnim)return null;
 const {side,initial,age}=stealAnim;
 const reach=ease(age/.205),pull=ease((age-.176)/.413),settle=ease((age-.63)/.43);
 const center=initial.clone().lerp(V(side*.218,-.098,-.665),ease(age/.229));
 center.lerp(V(-side*.076,-.131,-.468),pull);
 center.y+=Math.sin(pi*pull)*.136;
 center.x+=side*(.21*settle);center.y-=.162*settle;
 return {side,center,pull,reach}
}
function takeBall(poke=false){
 const initial=camera.worldToLocal(ball.position.clone());
 const side=Math.sign(initial.x||1);
 stealAnim={side,initial,age:0,grabbed:false};
 aiStun=1.28;aiDash=0;stops++;energy=3;
 burst(ai,true);impact(true);ink.hit('strip');FX('parry');
 hud.classList.add('steal');
 finish(poke?'精准切球':'蓝防抢断','STEAL   /   能量全满');
 endTime=1.19
}
function counter(){
 if(!net.active&&!attack&&parry>.63&&aiDash>.025&&dist()<2.34&&facing()>.56){
   takeBall();return true
 }
 return false
}
function brake(){
 if(layup||!attack||mode!=='live'||(dash&&dashLength-dash<.095)||back>0||energy<1||charge>.48||penalty>0)return;
 const broken=!net.active&&!training&&!slip&&(aiGuard>0||aiJump>0||closeout>0||remoteReach>0);
 energy--;quick=false;charge=-1;back=.32;dash=queued=glideWindow=closeout=fake=0;cool=.28;perfect=1.15;hand=-hand;
 dir.set(Math.sin(yaw),0,Math.cos(yaw));
 if(broken){
   slip=.96;slipSide=-hand;aiStun=.97;aiGuard=0;
   av.set(Math.cos(yaw)*slipSide,0,-Math.sin(yaw)*slipSide).multiplyScalar(2.85);
   ink.hit('break');FX('break');flash('#ffb23069',.23);
   notify('晃开防守 · 空位','#ffe47b',.72)
 }else notify('急停后撤');FX('shoe')
}
function out(p){return !(free&&p===me)&&(Math.abs(p.x)>halfWidth||p.z< -1.575||p.z>halfEnd)}
function limit(p){
 if(free&&p===me){free.constrain(p);return}
 p.x=clamp(p.x,.08-halfWidth,halfWidth-.08);p.z=clamp(p.z,-1.47,halfEnd-.085);
 if(p.length()<1.09)p.setLength(1.09)}
function plan(dt){
 let desired=V(),gap=dist();
 if(attack){
 botRecovery=Math.max(0,botRecovery-dt);
 botEnergy=Math.min(3,botEnergy+dt*.55);
 remoteRaised=damp(remoteRaised,!aiStun&&!aiGuard&&!aiJump&&!remoteReach&&gap<2.38?1:0,15,dt);
 if(!aiStun&&!aiGuard&&!aiJump&&!botRecovery&&botEnergy>=1&&gap<1.55&&charge<0&&!dash&&exposed()){
   remoteReach=.58;botRecovery=1.75;botEnergy--;remoteRaised=0;FX('shoe')
 }
 if(remoteReach){av.multiplyScalar(Math.exp(-dt*18));return}
 let read=alertTime>0?1.35:1.72;
 let target=me.clone().multiplyScalar(1-Math.min(.58,read/me.length()));
 target.x+=Math.sin(t*2.7)*.23;
 if(closeout>0&&aiStun===0){
   // The defender attacks the fake, leaving his original lane unguarded.
   desired.subVectors(me,ai).normalize().multiplyScalar(clamp((gap-1.42)*6,0,6.65));
   if(closeout<.62&&gap<2.66&&aiJump===0){aiJump=.68;closeout=.43}
 }else if(aiStun===0&&aiJump===0&&aiGuard===0){
 desired.subVectors(target,ai).multiplyScalar(6.2).clampLength(0,5.4);
 if(charge>(layup?.19:.35)&&charge<.48&&aiWait<.99){
   if(gap<1.86)aiJump=.68;
   else if(gap<3.15&&botEnergy>=1&&!botRecovery){
     botEnergy--;botRecovery=1.5;remoteLunge=aiJump=.72;
     adir.subVectors(me,ai).normalize();burst(ai,true);FX('dash')
   }
 }}
 if(remoteLunge>.48)desired.copy(adir).multiplyScalar(9.2);
 if(aiGuard>.35){desired.subVectors(me,ai).normalize().multiplyScalar(8.8)}
 if(straight&&dash>0&&aiStun>0){
   const lane=V(-dir.z,0,dir.x),off=ai.clone().sub(me).dot(lane);
   desired.copy(lane).multiplyScalar(Math.sign(off||hand)*clamp((1.5-Math.abs(off))*9,0,6.8))
 }
 if(aiGuard>0&&aiGuard<.3&&dash>.02&&gap<2.65){
 burst(ai,true);FX('parry');flash('#2dbaff99');finish('突破被截','同侧连续突破被预判，试试踩拍或急停');return}
 }else{
 if(aiStun){av.multiplyScalar(Math.exp(-dt*15));return}
 aiWait-=dt;
 if(aiMove==='perimeter'){
   // Dribble sideways outside the arc and create a pocket on closeout.
   const radial=ai.clone().normalize(),tan=V(radial.z,0,-radial.x);
   const cushion=gap<1.96, planting=aiWait<.27;
   desired.copy(tan).multiplyScalar(aiSide*(planting?.32:cushion?3.7:2.55));
   desired.addScaledVector(radial,clamp(((cushion?7.88:7.15)-ai.length())*5,-1.7,3.8));
   botHand=-aiSide;
   if(aiWait<=0){
     if(cushion&&deepDrought<2&&Math.random()<.30){
       aiMove='wind';aiWait=.29;aiSide*=-1;aiFake=false;FX('shoe')
     }else{aiMove='shot';aiShot=0;av.multiplyScalar(.26)}
   }
 }else if(aiMove==='approach'){
 // Punish camping in the paint even on a planned drive.
 if(aiDrives===0&&gap>3.32&&ai.length()>6.88&&me.length()<4.25){
    aiMove='shot';aiShot=0;av.multiplyScalar(.2);return
 }
 let target=ai.clone().normalize().multiplyScalar(-1);
 desired.set(target.x+aiSide*.6,0,target.z).normalize().multiplyScalar(gap>1.82?3.62:1.55);
 if(aiWait<=0||ai.length()<2.3){
 if(ai.length()<2.3||aiDrives>=2||clock<4||(aiDrives===1&&Math.random()<.78)){
 aiMove='shot';aiShot=0
 }else{
 aiMove='wind';aiWait=.31;aiSide=ai.x>4?-1:ai.x< -4?1:Math.random()<.5?1:-1;botHand=-aiSide;FX('shoe')}}
 }else if(aiMove==='wind'){
 desired.set(-aiSide*.5,0,.42);
 if(aiWait<=0){
 if(aiFake){aiFake=false;aiMove='approach';aiWait=.58;aiSide*=-1;FX('shoe')}
 else{
 aiDash=.39;aiMove='drive';aiDrives++;adir.copy(ai).normalize().negate();let x=adir.x;
 adir.x-=aiSide*adir.z*.83;adir.z+=aiSide*x*.83;adir.normalize();
 FX('dash');burst(ai)}}}
 else if(aiMove==='drive'){
 if(counter())return;
 desired.copy(adir).multiplyScalar(8.7);
 if(aiDash===0||ai.length()<1.72){aiDash=0;aiMove='approach';aiWait=rnd(.26,.66);aiSide*=-1}
 }else if(aiMove==='shot'){
 aiShot+=dt;aiLoad=clamp(aiShot/.58);
 if(aiShot>.28&&aiShot<.35&&aiJump===0)aiJump=.74;
 if(aiShot>.63){launch();return}}
 }
 let k=1-Math.exp(-dt*(aiDash?28:10));av.lerp(desired,k);ai.addScaledVector(av,dt);limit(ai);
}
// Use the same dribble curve and hand offset as the rival model. A low
// bounce, a crossover or the first frames of a gather expose the ball.
function exposed(){
 const runner=attack?me:ai,defender=attack?ai:me;
 const angle=attack?yaw:net.active?remoteYaw:Math.atan2(ai.x,ai.z);
 const side=attack?carry:-botCarry,bounce=attack?beat:botBeat,shot=attack?charge:aiShot;
 if(shot>=.21||layup||(attack?dash:aiDash))return false;
 const height=1-(2*bounce-1)**2;
 const x=runner.x-defender.x+.49*side*Math.cos(angle)-.39*Math.sin(angle);
 const z=runner.z-defender.z-.49*side*Math.sin(angle)-.39*Math.cos(angle);
 return Math.hypot(x,z)<1.23+heat*.18&&(shot>=0||height<.62||Math.abs(side)<.68||(attack?penalty:aiStun)>0)
}
function defense(){
 const runner=attack?me:ai,defender=attack?ai:me;
 const lane=runner.clone().sub(defender);
 const face=attack?(net.active?remoteFacing:1):facing();
 const up=attack?remoteRaised:raised,jump=attack?aiJump:block;
 const open=attack?aiStun||remoteReach||aiGuard>.38||remoteLunge:reach||parry>.38||lunge;
 const inLane=lane.normalize().dot(runner.clone().normalize())>.34;
 const front=!training&&!open&&face>.47&&inLane;
 return {front,inLane,face,up,jump}
}
function contact(dt){
 if(net.active&&!attack)return;
 const {front,face,jump}=defense(),gap=dist();
 const swipe=attack?remoteReach:reach;
 if(swipe<.51&&swipe>.345&&face>.62&&gap<1.92&&exposed()){
   if(!attack)takeBall(true);
   else{burst(me,true);FX('parry');flash('#ff953f88');finish('被切球抢断','运球暴露 · 交换球权')}
   return
 }
 const steady=front&&!jump&&(attack?av:vel).length()<4.6;
 planted=steady?planted+dt:0;
 heat=clamp(heat+dt*(front&&!jump&&gap<2.12?.48:gap>2.65?-1.65:-.65));
 const drive=attack?dash:aiDash;
 if(!drive||gap>1.47||planted<.09)return;
 const toDefender=(attack?ai:me).clone().sub(attack?me:ai).normalize();
 if(toDefender.dot(attack?dir:adir)<.83)return;
 if(attack){
   penalty=.35;dash=queued=glideWindow=perfect=0;vel.copy(toDefender).multiplyScalar(-4);
 }else{
   aiDash=0;aiStun=.35;aiWait=.53;aiMove='approach';av.copy(toDefender).multiplyScalar(-4);
 }
 freeze=.055;impact(true);FX('break');burst(attack?ai:me,true);
 flash(attack?'#ff833855':'#53dcff55',.19);
 notify(attack?'撞停 · 失衡':'卡位成功 · 右键切球',attack?'#ffad63':'#75edff',.45)
}
function blueVelocity(){
 if(parry>.72)return 13.6;
 if(lunge>.48)return 9.2;
 return 0
}
function move(dt){
 const side=down('KeyD')-down('KeyA'),forward=down('KeyW')-down('KeyS');
 const s=Math.sin(yaw),c=Math.cos(yaw);
 const wish=V(c*side-s*forward,0,-s*side-c*forward).clampLength(0,1).multiplyScalar(penalty||reach||parry>.38?.42:charge>=0||block?.22:attack?6.55:raised>.1?3.75:7.15);
 // While airborne keep the takeoff momentum. Steer around the front of
 // the rim on a curved path and carry lateral velocity through the landing.
 if(!attack&&blueVelocity())wish.copy(blueDir).multiplyScalar(blueVelocity());
 else if(layup){
  const u=clamp(charge/layup.time),glide=layup.style==='glide';
  const axis=layup.forward,side=V(axis.z,0,-axis.x);
  const reach=Math.max(0,layup.distance-(glide?1.31:1.41));
  const sweep=glide?1.55:1;
  wish.copy(axis).multiplyScalar(-reach/layup.time*(1.32-.64*u));
  wish.addScaledVector(side,(Math.cos(pi*u)*layup.arc*pi*sweep+layup.side*(glide?.51:.23))/layup.time);
  const distance=rangeToRim();
  if(distance<1.47)wish.addScaledVector(axis,Math.max(0,-wish.dot(axis))*clamp((1.47-distance)/.32));
 }else if(dash){
  const curved=cutDrive||queued>0;
  wish.copy(dir);
  if(curved&&!straight){
    const bend=ease((dashLength-dash-.095)/.18);
    wish.lerp(radialToPlayer(V()).normalize().negate(),bend).normalize();
  }
  wish.multiplyScalar(curved?11.8:10.85)
 }else if(queued>0)radialToPlayer(wish).normalize().multiplyScalar(-7.3);
 else if(back)wish.copy(dir).multiplyScalar(slip?6.08:5.7);
 vel.lerp(wish,1-Math.exp(-dt*(dash||back||blueVelocity()?42:layup?26:19)));me.addScaledVector(vel,dt);
 if(free){
   free.constrain(me);
   if(charge<0&&!queued)selectPracticeRim()
 }else if(me.length()<1.11)me.setLength(1.11);
 if(queued>0&&rangeToRim()<4.65&&Math.cos(yaw-rimYaw())>.36&&(!free||getFinish()==='glide'))takeOff('glide');
 if(!training){
 if(!net.active)plan(dt);
 else if(attack&&dash>.025&&aiGuard>.63&&dist()<2.34&&remoteFacing>.56){
   burst(me,true);FX('parry');finish('被蓝防抢断','交换球权');return
 }
 if(mode!=='live')return;
 contact(dt);
 if(mode!=='live')return;
 // Resolve player capsules without allowing dash movement to teleport through the defender.
 let gap=dist(),minGap=attack?1.28:1.33;
 if(gap<minGap){
 let normal=me.clone().sub(ai).normalize(),delta=minGap-gap;
 let share=net.active?1:attack?(planted>.09?1:.82):(planted>.09?0:.13);
 me.addScaledVector(normal,share*delta);ai.addScaledVector(normal,-(1-share)*delta);
 if(dash||(!net.active&&!attack&&aiDash)){
 const runner=dash?me:ai,v=dash?dir:adir;
 let tangent=v.clone().addScaledVector(normal,-v.dot(normal));
 runner.addScaledVector(tangent.normalize(),delta*.66)}
 limit(ai);
 if(dist()<minGap)me.copy(ai).addScaledVector(normal,minGap)}
 }
 if(out(me)){if(attack){finish('踩线出界',training?'回到弧顶':'交换球权');return}limit(me)}
}
function contestStrength(){
 const {front,up}=defense();
 return front?clamp((3-dist())/1.72)*(.46+.39*up):0
}
const timing=()=>clamp((.142-rangeToRim()*.007+(perfect?.031:0))*(1-contestStrength())*(1-.22*heat),.012,.17);
const contested=()=>contestStrength()>.16;
function jumpInRange(){
 if(training||(attack&&aiStun))return false;
 const {jump,face,inLane}=defense();
 const dive=attack?remoteLunge:lunge;
 return jump>.105&&jump<.635&&face>.24&&dist()<(inLane?1.88:1.49)+(dive?.38:0)
}
// Swept reach around the jumping player's extended palm, before the apex.
function lateBlock(){
 if(training||(attack&&aiStun)||swat||mode!=='flight'||elapsed>.23||flight.y<=0)return;
 const {jump}=defense();
 if(jump<=.1||jump>=.665)return;
 const defender=attack?ai:me,dive=attack?remoteLunge:lunge;
 const axis=attack?(net.active?remoteYaw:Math.atan2(ai.x-me.x,ai.z-me.z)):yaw;
 const palm=ball.position.clone().sub(defender).setY(0);
 const forward=V(-Math.sin(axis),0,-Math.cos(axis));
 if(palm.dot(forward)<.18)return;
 palm.clampLength(0,dive?1.18:.94).add(defender);
 palm.y=2.18+.59*Math.sin(pi*jump/.72);
 if(palm.distanceTo(ball.position)<.48){
   startSwat();swat.point.copy(ball.position);hitSwat();return true
 }
}
function launch(){
 if(mode!=='live')return;
 const from=attack?radialToPlayer(V()):ai,d=from.length(),pressure=contested();
 points=d>6.75||Math.abs(from.x)>6.6?3:2;
 let blockHit=false,miss=0,scatter=0,good=false;
 if(attack){
 attempts++;
 const dy=angle(yaw-rimYaw()),dh=pitch-Math.atan2(1.33,d),err=Math.hypot(dy,dh),window=timing();
 good=Math.abs(charge-.68)<=window;
 const accuracy=Math.max(0,err-.065)*Math.max(1.85,d)*.78;
 const off=Math.max(0,Math.abs(charge-.68)-window);
 miss=Math.sign(charge-.68)*off*(1.63+contestStrength()*2.4)-dh/(err||1)*accuracy;
 scatter=dy/(err||1)*accuracy;
 if(err>.7){scatter=1.6*Math.sign(dy||1);miss=-1}
 blockHit=jumpInRange();
 const force=contestStrength();
 if(pressure&&aiJump&&!blockHit)scatter+=Math.sign(scatter||1)*(good?.04:.17);
 if(layup){
   miss=0;scatter=layup.side*clamp((force-.28)*.95,0,.49);good=true;
 }
 shotQuality=layup?(scatter?'对抗上篮':finishNames[layup.style]):err>.115?'偏离篮筐':good?(pressure?'顶防出手':'完美出手'):charge<.68?'出手偏早':'出手偏晚';
 notify(shotQuality,good&&err<.11?'#daff53':'#ffce87',1.22);
 }else{
 blockHit=jumpInRange();
 lastDeep=points===3;deepDrought=lastDeep?0:deepDrought+1;
 const chance=(lastDeep?.52:d<3?.82:.61)*(1-contestStrength())*(1-heat*.23);
 if(Math.random()>chance){scatter=rnd(.23,.46)*(Math.random()>.5?1:-1);miss=rnd(-.26,.14)}
 shotQuality=pressure?'干扰出手':lastDeep?'外线跳投':'空位投篮';notify(shotQuality)
 }
 air=true;mode='flight';elapsed=0;stepBank=0;goal=false;FX('shot');
 if(attack){
 let start=held.position.clone();if(!layup)start.y=Math.max(start.y,-.13);camera.localToWorld(start);ball.position.copy(start);
 ball.quaternion.copy(camera.quaternion).multiply(held.quaternion)}
 const p=ball.position;
 const aim=hoop.clone().addScaledVector(from.clone().normalize(),-miss).addScaledVector(V(-from.z,0,from.x).normalize(),scatter);
 const length=Math.hypot(aim.x-p.x,aim.z-p.z),rise=aim.y-p.y;
 const duration=Math.sqrt(2*(Math.max(length*(layup?.style==='finger'?1.34:1.07),layup?.style==='finger'?2.44:layup?.style==='low'?1.96:1.65)+Math.max(rise,0))/9.81);
 flight.subVectors(aim,p).divideScalar(duration);flight.y+=4.905*duration;
 if(attack&&!layup&&Math.abs(angle(yaw-rimYaw()))>.55){
 flight.set(-Math.sin(yaw),0,-Math.cos(yaw)).multiplyScalar(Math.max(2,d/duration));flight.y=5.1}
 if(blockHit)startSwat();
 scoreUI()
}
function finish(label,detail){
 if(mode==='end')return;
 if(net.active&&attack)outcome=goal?1:outcomes.indexOf(label);
 mode='end';endTime=training?.67:1.04;tipTime=0;
 $('#result b').textContent=label;$('#result small').textContent=detail;$('#result').animate([{opacity:0,scale:'1.24'},{opacity:1,scale:'.97',offset:.65},{opacity:1,scale:'1'}],{duration:142});$('#result b').style.color=swat?(attack?'#ff7950':'#6ff6ff'):goal?(attack?'#dcff50':'#ff8655'):label.includes('蓝防')||label==='精准切球'?'#60ebff':'#fff9e6';
 if(!goal)FX('click');scoreUI()
}
function fly(dt){
 elapsed+=dt;
 if(swat&&!swat.hit){
  const u=clamp(elapsed/swat.duration);
  ball.position.lerpVectors(swat.origin,swat.point,u);ball.position.y+=.076*Math.sin(pi*u);
  ball.rotateX(-dt*5.7);
  if(u===1)hitSwat();
  return
 }
 stepBank+=dt;
 while(stepBank>=1/120){
 stepBank-=1/120;
 const hit=free?free.step(gear,ball.position,flight,1/120):gear.step(ball.position,flight,1/120);
 if(lateBlock())return;
 if(hit==='goal'&&!goal&&mode==='flight'){
 if(free&&(hoop.x!==free.current.x||hoop.z!==free.current.z)){
   placeRim(free.current);gear.swish()
 }
 goal=true;ink.hit(attack?'score':'away');if(attack)made++;score[attack?0:1]+=points;FX('goal');
 flash(attack?'#d8ff4560':'#ff6e3944');finish((attack?'命中  +':'对手  +')+points,shotQuality+'　/　'+(points===3?'三分球':'两分球'))}
 else if(hit==='floor'){
 FX('bounce',.55);if(mode==='flight')finish('未命中',shotQuality)}
 else if(hit==='rim'||hit==='board'){shotContact=(Math.abs(shotContact)+1)*(hit==='rim'?1:-1);FX(hit)}
 if(mode==='flight'&&elapsed>3.1)finish('未命中',shotQuality)
 }
 ball.rotateX(-dt*(swat?15:5.7));if(swat)ball.rotateZ(dt*11*swat.side);
}
function update(dt){
 intro=Math.max(0,intro-dt);
 moveBurst(dt);
 tipTime-=dt;flashTime-=dt;if(flashTime<=0)$('#vignette').style.removeProperty('--flash');
 const dec=n=>Math.max(0,n-dt);
 fake=dec(fake);fakeCooldown=dec(fakeCooldown);closeout=dec(closeout);slip=dec(slip);glideWindow=dec(glideWindow);queued=dec(queued);
 block=dec(block);parry=dec(parry);dash=dec(dash);back=dec(back);penalty=dec(penalty);cool=dec(cool);perfect=dec(perfect);
 switchWait=dec(switchWait);reach=dec(reach);remoteReach=dec(remoteReach);lunge=dec(lunge);remoteLunge=dec(remoteLunge);
 if(!attack)raised=damp(raised,down('raise')&&parry<=.38&&!block&&!reach&&mode==='live'?1:0,20,dt);
 aiJump=dec(aiJump);aiStun=dec(aiStun);aiGuard=dec(aiGuard);aiDash=dec(aiDash);lookWait=dec(lookWait);
 if(mode==='live'){
 const regen=attack?(training?1.5:.94):reach||parry||block?0:defense().front&&dist()<2.25?1.03:.44;
 energy=Math.min(3,energy+dt*regen);
 if(net.active&&!attack){
   move(dt);return
 }
 if(!training)clock-=dt;alertTime=dec(alertTime);
 if(clock<=0){FX('whistle');finish('进攻超时','交换球权');return}
 if(charge>=0){charge+=dt;if((layup&&charge>=layup.time)||charge>=1.05||(quick&&charge>=.34)){launch();return}}
 const sell=fake>0?ease((.60-fake)/.19)*ease(fake/.29):0;
 load=damp(load,charge>=0?clamp(charge/(layup?.time||.29)):sell*.82,fake?25:19,dt);
 let cycle=dt*(dash?3.5:1.52+vel.length()*.11);
 if(attack&&charge<0&&!fake){beat+=cycle;if(beat>=1){beat%=1;FX('bounce',.78)}}
 if(!attack&&aiShot<0){botBeat+=dt*(aiDash?3.4:1.62);if(botBeat>=1){botBeat%=1;FX('bounce',.62)}}
 carry=damp(carry,hand,18,dt);botCarry=damp(botCarry,botHand,17,dt);
 move(dt)
 }else{
 if(!attack&&mode==='flight'&&elapsed<.23&&blueVelocity()){
    me.addScaledVector(blueDir,dt*blueVelocity());limit(me)
 }
 if(stealAnim){
    stealAnim.age+=dt;
    if(!stealAnim.grabbed&&stealAnim.age>.198){
      stealAnim.grabbed=true;freeze=.066;FX('snatch');flash('#ffcf4f96',.2);
      ink.hit('snatch');impact(true)
    }
 }
 if(layup&&elapsed<.32&&!swat){
   vel.multiplyScalar(Math.exp(-dt*8));me.addScaledVector(vel,dt);limit(me)
 }else if(free){
   // Follow a shot or start running to another court before the ball returns.
   const s=Math.sin(yaw),c=Math.cos(yaw),side=down('KeyD')-down('KeyA'),forward=down('KeyW')-down('KeyS');
   const wish=V(c*side-s*forward,0,-s*side-c*forward).clampLength(0,1).multiplyScalar(6.55);
   vel.lerp(wish,1-Math.exp(-dt*19));me.addScaledVector(vel,dt);free.constrain(me)
 }
 if(net.active&&!attack){if(air)ball.rotateX(-dt*5.7);return}
 if(air){if(attack)load=damp(load,1,18,dt);fly(dt);release=clamp(elapsed/.73)}
 if(mode==='end'){
 endTime-=dt;
 if(endTime<=0){
   if(net.active){
     if(!nextSent){net.send('next',{points:goal?points:0});nextSent=true}
     return
   }
   if(!training&&Math.max(...score)>=11)panel('done');else reset(training||!attack);return}}
 }
}

const reachPose=value=>ease((.58-value)/.1)*ease((value-.18)/.17);
function renderPlayers(dt){
 const sample=net.active&&screen==='game'?playback.sample(performance.now()):null;
 if(sample){
   shownPosition.set(sample[0],0,sample[1]);limit(shownPosition);
   const length=shownPosition.distanceTo(me);
   if(length<1.17&&length>.001)shownPosition.sub(me).setLength(1.17).add(me);
   if(!attack&&air&&sample[13])ball.position.set(sample[14],sample[15],sample[16])
 }else shownPosition.copy(ai);
 let jumping=block?.38*Math.sin(pi*block/.72):attack&&charge>=0?.31*ease((charge-.29)/.37)*(1-ease((charge-.79)/.37+elapsed*2.7)):0;
 let run=clamp(vel.length()/6.5)*(mode==='live'||free?1:0),stride=t*12.1;
 // Finish poses use a longer hang phase than a jumper, synchronised with
 // the arm extension and a soft landing instead of halting at the gather.
 const progress=layup?clamp(charge/layup.time):0,gliding=layup?.style==='glide';
 const hang=layup?ease(progress/(gliding?.68:.88))*(1-ease(elapsed/(gliding?.53:.4))):0;
 if(layup)jumping=(gliding?.69:layup.style==='low'?.32:.51)*hang;
 const sway=pref.sway/100;
 const lean=layup?layup.side*Math.sin(pi*progress)*(gliding?.062:.026):0;
 const turn=slipSide*Math.sin(pi*back/.32)*(slip?.044:.013);
 let y=1.72+jumping*pref.jump/100+sway*(Math.sin(stride)*run*.022+Math.sin(t*2.4)*.009-.11*Math.sin(pi*dash/dashLength)-.09*Math.sin(pi*back/.32));
 let tracking=!attack&&!air,focus=tracking?shownPosition:hoop,dy=tracking?1.15+.98*ease(aiLoad*1.35):3.05;
 if(swat){focus=swat.point;dy=focus.y-.12}
 else if(!attack&&air){focus=ball.position.clone().lerp(hoop,ease(elapsed/1.26));dy=Math.min(focus.y,4.35)}
 let rate=layup?15:tracking?11:vel.length()>2?7:4.6;
 if(air&&!attack){rate=swat?13:6;lookWait=0}
 rate*=air?pref.flight/100:pref.follow/85;
 // Never steer a run back to a basket the player is leaving. The usual
 // follow assist still settles on a rim when facing it and preparing to shoot.
 const range=rangeToRim();
 const canTrack=!free||layup||(range>.93&&Math.abs(angle(rimYaw()-yaw))<.64&&
   (charge>=0||vel.length()<.5)&&!lookWait);
 if(canTrack&&!stealAnim&&(!lookWait||layup||mode!=='live')){
 let yawGoal=Math.atan2(me.x-focus.x,me.z-focus.z);
 yaw+=clamp(angle(yawGoal-yaw)*(1-Math.exp(-dt*rate)),-dt*5.2,dt*5.2);
 const targetPitch=Math.atan2(dy-(tracking||swat?y:1.72),Math.hypot(me.x-focus.x,me.z-focus.z));
 pitch=damp(pitch,targetPitch,rate,dt)}
 camera.position.set(me.x,y,me.z);
 const strafe=clamp((vel.x*Math.cos(yaw)-vel.z*Math.sin(yaw))/4,-1,1);
 camLag=damp(camLag,attack&&air&&!swat?pref.flight/100*(.13*Math.sin(Math.min(pi,elapsed*2.65))+.15):0,12,dt);
 camera.rotation.set(pitch+(attack&&!swat?Math.atan2(3.05-y,range)-Math.atan2(1.33,range):0)-(attack?Math.atan(.18*Math.tan(camera.fov*pi/360)):0)+camLag,yaw,sway*(lean+turn-.023*strafe-.016*hand*Math.sin(pi*dash/dashLength)),'YXZ');
 camera.fov=pref.fov+damp(camera.fov-pref.fov,pref.zoom/100*(dash*25+back*11-load*3+run*4+(gliding?hang*5:0)),11,dt);camera.updateProjectionMatrix();camera.updateMatrixWorld();
 eyes.fov=camera.fov;eyes.updateProjectionMatrix();syncHands();
 let drill=1-(2*beat-1)**2,visibleBeat=sample?.[11]??botBeat,drillAI=1-(2*visibleBeat-1)**2;
 let flying=air&&attack&&elapsed<.16?camera.worldToLocal(ball.position.clone()):null;
 const show=layup||air?0:charge>=0?1-ease((charge-.225)/.18):fake?1:ease(load/.44);
 const snatch=snatchPose(),swipe=swipePose();
 let local=hands.pose({t,dt,flying,layup,progress,show,showSide,snatch,swipe,speed:run,side:strafe,defend:!attack,dribble:drill,hand:carry,gather:load,release:attack?release:0,parry:snatch?0:ease((parry-.41)*4)*ease((.92-parry)*14),block:Math.max(raised*.72,Math.sin(pi*block/.72)),dash:Math.sin(pi*dash/dashLength),steal:reachPose(reach)});
 held.position.copy(local);held.visible=(attack&&!air)||!!snatch;
 held.rotation.set((beat-.5)*1.1*(1-load)+(snatch?snatch.pull*3:0)+progress*.67,carry*.17+progress*.43,-.28*carry+(gliding?.78*layup.side*Math.sin(progress*pi):0));
 rival.root.visible=foot.visible=!training;rival.root.position.copy(shownPosition);
 let facingAI=net.active?(sample?.[30]??remoteYaw)+pi:attack?Math.atan2(me.x-ai.x,me.z-ai.z):Math.atan2(-ai.x,-ai.z);
 rival.root.rotation.y+=angle(facingAI-rival.root.rotation.y)*(1-Math.exp(-dt*16));
 let botJump=sample&&!attack?remoteElevation(sample,remoteFinish):.44*Math.max(0,Math.sin(pi*aiJump/.74));
 const aiBall=training?null:rival.pose({
   t,dt,defend:attack,flightAge:!attack&&air?(sample?.[17]??elapsed):-1,
   finish:attack?0:remoteFinish,fake:attack?0:remoteFake,
   slip:slipSide*ease((.96-slip)/.3)*ease(slip/.52)*(1-ease(aiJump/.2)),swipe:botSwipe(),
   speed:mode==='live'?clamp((sample?Math.hypot(sample[2],sample[3]):av.length())/3.6):0,
   side:clamp((sample?.[2]??av.x)/3,-1,1),dribble:drillAI,
   hand:sample?-sample[12]:botCarry,gather:sample?.[9]??aiLoad,
   release:attack?0:Math.sin(pi*(sample?.[18]??release)),jump:botJump,
   parry:clamp((aiGuard-.38)*5),raised:remoteRaised,stun:clamp(Math.max(aiStun,remotePenalty)*3),
   dash:Math.sin(pi*clamp(aiDash/.39)),steal:reachPose(remoteReach)
 });
 ball.visible=(!attack||air)&&!snatch;
 if(aiBall&&!attack&&!air&&!snatch){ball.position.copy(aiBall);rival.root.localToWorld(ball.position);ball.rotation.x=(visibleBeat-.5)*2}
 foot.position.set(shownPosition.x,.009,shownPosition.z);foot.scale.set(1.7,1.08,1);foot.material.opacity=1-botJump;
 ring.visible=!training&&(aiMove==='wind'||aiDash>0||aiGuard>0);ring.position.set(shownPosition.x,.016,shownPosition.z);ring.material.color.set(aiGuard?0x48cbff:0x45ff96);
 blob.visible=ball.visible;blob.position.set(ball.position.x,.007,ball.position.z);blob.scale.setScalar(.54+ball.position.y*.24);blob.material.opacity=1/(1+ball.position.y);
}
function ui(){
 updateText(hudPart['pauseHint'],net.active&&!document.pointerLockElement?'点击球场锁定鼠标　/　'+settings.label('KeyP')+' 暂停':'ESC  /  '+settings.label('KeyP')+'　暂停 / 设置');
 updateText(hudPart['clock'],training?'∞':String(Math.max(0,Math.ceil(clock))).padStart(2,'0'));hudPart['clock'].style.color=clock<4?'#ed4b32':'';
 const aiming=attack&&charge>=0&&mode==='live',beatMark=hudPart['beat'];
 if(hudPart.aim.hidden!==(mode!=='live'))hudPart.aim.hidden=mode!=='live';beatMark.setAttribute('r',aiming?10:attack?12+Math.sin(pi*beat)*16:18);
 beatMark.style.stroke=attack?(onBeat()&&!aiming?'#73ff76':'#ffffffae'):'#74eaff';beatMark.style.strokeWidth=attack&&onBeat()?4:2;
 updateText(hudPart['range'],attack?rangeToRim().toFixed(1)+' M':dist().toFixed(1)+' M');
 hudPart['power'].style.display=aiming&&!layup?'block':'none';
 if(aiming&&!layup){
 let w=timing(),p=track.getPointAtLength(clamp(charge/1.05)*arcLength);
 hudPart['zone'].setAttribute('stroke-dasharray','0 '+(.68-w)*95+' '+w*190+' 101');
 needle.setAttribute('transform','translate('+p.x+' '+p.y+') rotate('+((.53-charge)*66)+')')}
 hud.classList.toggle('defend',!attack);hud.classList.toggle('air',air);
 hudPart['wipe'].style.opacity=Math.max(intro/.115,!free&&mode==='end'?clamp(1-endTime/.14):0);
 hudPart['feedback'].style.opacity=clamp(tipTime*5)*(hudPart['tell'].textContent?0:1);
 let prompt='';
 if(mode==='live'){
  if(penalty||remotePenalty)prompt=attack?'失衡':'失衡  /  右键切球';
  else if(reach)prompt=reach>.345?'切球':'收招';
  else if(parry)prompt=parry>.71?'飞扑  /  左键':parry>.38?'收招':'';
  else if(attack&&charge<0){
    const type=getFinish();
    if(closeout||fake)prompt='切入  /  Shift';
    else if(type)prompt=finishNames[type]+'  /  左键';
  }else if(!attack){
    prompt=!net.active&&aiMove==='wind'?'蓄势':aiDash>0?'绿闪  /  Shift':aiShot>=0?(ai.length()>6.75?'三分 · ':'')+'封盖  /  左键':raised>.5?'举手干扰':dist()<1.8&&exposed()?'切球  /  右键':''
  }
 }
 updateText(hudPart['tell'],settings.describe(prompt,attack?'attack':'defense'));
 updateText(hudPart['drive small'],attack?'DRIVE':'GUARD');
 if(hudPart.pressure.hidden!==training)hudPart.pressure.hidden=training;
 if(!training)hudPart['pressure i'].style.transform='scaleX('+heat.toFixed(3)+')';
 hudPart['pressure'].classList.toggle('critical',heat>.8);
 for(let i=0;i<segments.length;i++){
   const pct=Math.round(clamp(energy-i)*1000)/10,key=pct+(attack?101:0);
   if(segmentFill[i]===key)continue;
   segmentFill[i]=key;
   segments[i].style.background='linear-gradient(90deg,'+(attack?'#d3fc40 ':'#56dcff ')+pct+'%,#0b1428dd 0)'
 }
}
let mx=0,my=0;
function cover(dt){
 mx=damp(mx,mouseX,4,dt);my=damp(my,mouseY,4,dt);
 rival.root.visible=foot.visible=ring.visible=false;burstMesh.visible=false;
 camera.fov=57;camera.updateProjectionMatrix();
 const x=(.028*Math.sin(t*.27)+mx*.074)*pref.sway/100,base=.23;
 camera.position.set(x,.136-my*.019*pref.sway/100,6.53);camera.rotation.set(.175+my*.018*pref.sway/100,base+x*.06,0,'YXZ');
 ball.visible=blob.visible=true;ball.position.set(.094,.12,5.975);ball.rotation.set(-.05,.08,-.24);
 blob.position.set(ball.position.x,.005,ball.position.z);blob.material.opacity=1;blob.scale.set(.49,.39,1)
}
function glidingTrail(){return layup?.style==='glide'&&elapsed<.08?1:dash}
let previousScreen='',pausedWidth=0,pausedHeight=0,previousQuality;
function frame(now){
 if(screen==='opening'){last=now;requestAnimationFrame(frame);return}
 if(locker.active){last=now;locker.draw(now);requestAnimationFrame(frame);return}
 // An idle menu and a paused match do not need a full-rate 3D redraw.
 // Keep the entire match loop (including local input) at the display rate.
 const same=previousScreen===screen&&pausedWidth===view.width&&pausedHeight===view.height&&previousQuality===quality;
 previousScreen=screen;pausedWidth=view.width;pausedHeight=view.height;previousQuality=quality;
 if(now>last&&same&&(screen==='menu'?now-last<1000/36:screen!=='game'&&screen!=='watchMenu'&&now-last<220)){
   requestAnimationFrame(frame);return
 }
 let dt=clamp((now-last)/1000,0,.06);last=now;
 if(screen==='game'||screen==='menu')t+=dt;else dt=0;
 if(freeze>0){freeze-=dt;dt*=.08}
 if(mode==='menu'){crown.hide();cover(dt)}else if(spectator.active)spectator.draw(dt,t);else{
 if(dt){let n=Math.ceil(dt*120);for(let i=0;i<n;i++)update(dt/n)}
 renderPlayers(dt);ui();publish(now);
 const room=net.room;
 if(room?.champion&&room.ids[1-room.ids.indexOf(room.self)]===room.champion)
   crown.show(rival,camera,ball,t);
 else crown.hide();
 trail?.update({dt,t,me,ai:shownPosition,ball:ball.position,air,attack,training,dash:attack?glidingTrail():blueVelocity(),aiDash:attack?Number(aiGuard>.72||remoteLunge>.48):aiDash,speed:vel.length(),goal,blocked:swat?.hit});
 if(swat)projected.copy(swat.point).project(camera);
 else if(stealAnim)projected.copy(held.position).project(eyes);
 else if(slip)projected.copy(ai).setY(1.05).project(camera);
 else projected.copy(hoop).project(camera);
 ink.draw(dt,projected,mode==='live'?vel.length():0,pref.splash/100)}
 coast.sky.position.copy(camera.position);coast.update(t,quality,camera,renderer);gear.animate(t,spectator.paused?0:dt);
 // Keep the last complete view while a freshly selected atlas decodes.
 // Network and possession updates above never wait for the renderer.
 if(coast.loading){requestAnimationFrame(frame);return}
 // The shadow camera is fixed to the court. Reuse its depth map between
 // updates, while still animating every visible mesh on each display frame.
 renderer.shadowMap.autoUpdate=false;
 if(renderer.shadowMap.enabled&&(!same||now>=nextShadow)){
   renderer.shadowMap.needsUpdate=true;
   nextShadow=now+(mode==='menu'?45:14.5)
 }
 renderWorld();
 if(mode!=='menu'&&!spectator.active)renderHands();
 window.ready=true;requestAnimationFrame(frame)
}
// Prime the actual meshes, shadow passes, hand morphs and trail before the first possession.
async function warm(){
 await coast.ready;
 reset(true,true);renderPlayers(.016);
 ring.visible=true;burst(ai);ball.visible=true;ball.position.set(0,2,4);
 for(let i=0;i<4;i++)trail?.update({dt:.016,t:i*.016,me,ai,ball:ball.position,air:true,attack:true,training:false,dash:.25,aiDash:0,speed:8,goal:false});
 renderWorld();renderHands();
 const present=()=>new Promise(resolve=>requestAnimationFrame(resolve));
 hud.hidden=false;ui();$('#wipe').style.opacity=0;
 ink.hit('dash');ink.draw(.06,hoop,8);impact();flash('#0beb6f72');
 await present();await present();
 ink.hit('score');ink.draw(.3,V(),0);flash('#d8ff4560');goal=true;mode='flight';finish('命中  +3','完美出手');
 hud.classList.add('air');held.visible=false;
 renderWorld();renderHands();
 await present();await present();
 home();runLines.getAnimations().forEach(x=>x.cancel());cover(0);renderWorld();$('#boot').hidden=true;net.init()
}
warm().then(()=>{
requestAnimationFrame(frame);
});
})();
