// The server owns every online decision. Local CPU uses the same court
// picker but follows its opponent, so it never needs a simulated handshake.
window.createOpening=function(net,coast,locker,play,home){
 const get=id=>document.getElementById(id);
 const root=get('opening'),back=get('openingExit'),wait=get('openingWait');
 const toss=get('coinStage'),map=get('courtStage');
 let local=null,coin,court,cpuTimer,choiceTimer,flipTimer;
 function stopTimers(){
   clearTimeout(cpuTimer);clearTimeout(choiceTimer);clearTimeout(flipTimer)
 }
 const draw=()=>Math.floor(Math.random()*2);
 function localTurn(){
   if(!local||local.winner!==null)return;
   local.remaining=Math.max(0,local.deadline-performance.now());
   if(!local.remaining){
     local.faces[1]=local.cpu;
     local.faces[0]??=1-local.cpu
   }
   if(local.faces.includes(null))return present(local,false);
   stopTimers();
   local.landed=draw();
   local.winner=local.faces[0]===local.faces[1]?draw():local.faces.indexOf(local.landed);
   present(local,false);
   flipTimer=setTimeout(()=>{
     if(coast.id==='baita')present(local,true);
     else play(-1,local.winner===0)
   },4000)
 }
 function connected(){return net.room?.members.slice(0,2).every(p=>p.online)}
 function chooseFace(face){
   if(local){
     if(local.winner!==null)return;
     effects.play('ui');
     if(performance.now()<local.deadline)local.faces[0]=face;
     return localTurn()
   }
   if(net.room?.phase==='coin'&&connected()){effects.start();effects.play('ui');net.send('coin',{face})}
 }
 function choose(spot){
   if(local){
     local.picks=[spot,spot];court.show(local)
   }else if(net.room?.phase==='pick')net.send('pick',{spot});
   effects.play('ui')
 }
 function confirm(){
   if(local){
     const choice=local.picks[0];
     if(choice!==null)play(choice,local.winner===0)
   }else if(net.room?.phase==='pick'&&connected())net.ready()
 }
 function exit(){
   if(local)return home();
   const r=net.room;
   if(!r)return;
   if(r.ids.indexOf(r.self)<2)net.send('cancel');
   else net.leave()
 }
 back.onclick=exit;
 function present(state,select){
   root.hidden=false;
   back.querySelector('span').textContent=local?'返回':state.seat<0?'退出房间':'返回房间';
   const offline=state.players.find(p=>p.online===false);
   wait.hidden=!offline;
   wait.textContent=offline?'等待 '+offline.name+' 重新连接':'';
   map.hidden=!select;toss.hidden=select;
   if(select){
     coin?.hide();
     court??=createOpenCourt(map,choose,confirm);
     court.show(state)
   }else{
     court?.hide();
     coin??=createOpenCoin(toss,chooseFace);
     coin.show(state)
   }
 }
 function close(){
   stopTimers();
   if(root.hidden)return;
   local=null;
   coin?.hide();court?.hide();
   root.hidden=map.hidden=toss.hidden=true
 }
 return {close,exit,
   solo(){
     effects.start();
     local={solo:true,players:[{name:net.name,avatar:net.avatar},{name:coastRoster[locker.id].name,avatar:locker.id}],
       seat:0,winner:null,faces:[null,null],cpu:draw(),deadline:performance.now()+10000,
       picks:[null,null],ready:[false,false],dusk:coast.dusk};
     // The CPU commits before seeing any input. The delay only affects when
     // its choice is revealed. A late human pick cannot change the CPU face.
     cpuTimer=setTimeout(()=>{local.faces[1]=local.cpu;localTurn()},700+Math.random()*480);
     choiceTimer=setTimeout(()=>{local.deadline=0;localTurn()},10000);
     localTurn()
   },
   room(r){
     const index=r.ids.indexOf(r.self),players=r.members.slice(0,2);
     local=null;
     present({players,seat:index<2?index:-1,solo:false,dusk:r.dusk,faces:r.faces,
       remaining:r.remaining,landed:r.landed,elapsed:r.phase==='flip'?4000-r.remaining:0,winner:r.phase==='coin'?null:r.owner,
       picks:r.picks,ready:players.map(p=>p.ready)},r.phase==='pick')
   }
 }
};
