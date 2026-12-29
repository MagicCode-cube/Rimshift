function createOnline(onMessage,onExit,courts,settings){
 const $=s=>document.querySelector(s),lobby=$('#lobby'),status=$('#connection'),club=$('#club');
 const avatars=coastRoster.slice(0,6).map(player=>player.title);
 const prefixes=['西岸','金州','落日','海湾','长滩','洛城','街角','后场','底角','禁区','弧顶','街区','半场','夜场','篮下','海岸','威尼斯','湾区'];
 const suffixes=['单挑王','狙击手','飞人','闪电','猎手','神射','扣将','热浪','飓风','终结者','黑豹','暴扣王','控卫','跳投怪','浪人','快枪手'];
 let pingTime=0,rtt=0;
 const nameHelp=$('#nameHint').textContent;
 let namePool=[];
 function shuffle(){
   const field=$('#username');
   if(!namePool.length)namePool=prefixes.flatMap(a=>suffixes.map(b=>a+b)).filter(n=>n!==field.value);
   const index=Math.floor(Math.random()*namePool.length);
   const [next]=namePool.splice(index,1);
   field.value=next===field.value?namePool.pop()||'西岸全明星':next;
   preview();
 }
 function paint(el,id){
   el.style.setProperty('--x',(id%3)*50+'%');
   el.style.setProperty('--y',Math.floor(id/3)*100+'%');
   el.setAttribute('aria-label',avatars[id]);
 }
 function icon(id){
   const el=document.createElement('span');el.className='portrait';paint(el,id);return el;
 }
 function preview(){
   const id=Number($('#avatars input:checked').value);
   const name=$('#username').value.trim();
   paint($('#portrait'),id);
   $('#previewName').textContent=name||'街球新人';
   $('#previewName').classList.toggle('long',name.length>7);
   $('#playerNumber').textContent=coastRoster[id].name+'　/　'+coastRoster[id].number;
   $('#nameHint').textContent=nameHelp;
   $('#username').removeAttribute('aria-invalid');
 }
 $('#username').oninput=preview;
 $('#avatars').onchange=preview;
 $('#shuffleName').onclick=shuffle;
 let profile,socket,turn=0,room=null,ticket,retry,heartbeat,lastSeen,deadline=0,started=false;
 const voice=createVoice(on=>send('mic',{on}),packet=>{
   if(socket?.readyState===1&&socket.bufferedAmount<4096)socket.send(packet);
 },settings);
 function remember(value){
   ticket=value;
   try{if(value)sessionStorage.setItem('rimshift.room',JSON.stringify(value));else sessionStorage.removeItem('rimshift.room')}catch{}
 }
 function edit(){
   $('#username').value=profile?.name||'';
   $('#avatars input[value="'+(profile?.avatar||0)+'"]').checked=true;
   $('#cancelProfile').hidden=!profile;
   $('#saveProfile').textContent=profile?'保存名片　↗':'进入球场　↗';
   if(profile)preview();else shuffle();
   $('#profile').showModal();$('#username').select();
 }
 function init(){
   started=true;
   avatars.forEach((title,i)=>{
     const label=document.createElement('label'),input=document.createElement('input');
     input.type='radio';input.name='avatar';input.value=i;input.setAttribute('aria-label',title);label.title=title;
     label.append(input,icon(i));$('#avatars').append(label);
   });
   try{profile=JSON.parse(localStorage.getItem('rimshift.player'))}catch{}
   try{ticket=JSON.parse(sessionStorage.getItem('rimshift.room'))}catch{}
   if(!profile||!avatars[profile.avatar]||!profile.name){profile=null;edit();return}
   displayProfile();
   if(ticket&&location.protocol!=='file:')reconnect();
 }
 function displayProfile(){
   $('#editProfile').replaceChildren(icon(profile.avatar),profile.name+'　✎');
 }
 $('#profile').oncancel=e=>{if(!profile)e.preventDefault()};
 $('#cancelProfile').onclick=()=>$('#profile').close();
 $('#editProfile').onclick=edit;
 $('#identity').onsubmit=e=>{
   e.preventDefault();
   const name=$('#username').value.normalize('NFKC').trim();
   if(!/^[\p{L}\p{N}_-]{1,12}$/u.test(name)){
     $('#username').setAttribute('aria-invalid','true');$('#username').focus();
     $('#nameHint').textContent='请输入 1–12 个文字、数字、下划线或短横线，不含空格。';return
   }
   profile={name,avatar:Number($('#avatars input:checked').value)};
   try{localStorage.setItem('rimshift.player',JSON.stringify(profile))}catch{}
   displayProfile();$('#profile').close();
 };
 function drawRanks(members){
   const byId=new Map(members.map(p=>[p.id,p]));
   const leader=byId.get(room.champion);
   const hero=$('.rankHero');
   hero.classList.toggle('hasKing',!!leader);
   $('#leaderName').textContent=leader?leader.name:'首胜加冕';
   $('#leaderWins').textContent=leader?leader.wins+' 胜':'';
   $('#rankLabel').textContent=leader?'本房冠军':'王冠虚位以待';
   $('#leaderIcon').replaceChildren(...(leader?[icon(leader.avatar)]:[]));
   const rowFor=(id,index)=>{
     const p=byId.get(id),row=document.createElement('div');
     row.className='rankGrid rankPlayer'+(leader===p?' champion':'');
     row.dataset.player=id;
     const stat=n=>{
       const cell=document.createElement('span');
       cell.textContent=n;row.append(cell);return cell
     };
     stat(String(index+1).padStart(2,'0'));
     const nick=stat(''),name=document.createElement('b');
     name.textContent=p.name;name.title=p.name;
     nick.append(icon(p.avatar),name);
     stat(p.wins);stat(p.total);stat(p.blocks);stat(p.steals);stat(p.plays);
     return row
   };
   $('#rankRows').replaceChildren(...(room.ranking||room.ids).map(rowFor))
 }
 function drawRoom(){
   const {ids,self,code,mics,members,phase,names}=room;
   const seat=ids.indexOf(self),me=members[seat],playing=seat<2;
   voice.peers(mics.filter(id=>id!==self));
   const badge=id=>names[id]+(mics.includes(id)?' ♪':'');
   const line='房间 '+code+'　·　'+ids.length+' 人';
   $('#roomInfo').textContent=line+'　·　'+names[self];
   $('#roomInfo').hidden=$('#roster').hidden=false;
   $('#roster').textContent=line+'　｜　场上 '+ids.slice(0,2).map(badge).join(' vs ')+
     (ids.length>2?'　｜　候场 '+ids.slice(2).map(badge).join(' → '):'');
   if(room.champion){
     const wins=new Map(members.map(p=>[p.id,p.wins]));
     $('#roster').textContent+='　｜　大比分　'+room.ranking.map(id=>names[id]+' '+wins.get(id)+'胜').join(' · ')
   }
   $('#watchQueue').textContent=playing?'':'候场第 '+(seat-1)+' 位　·　下一位 '+names[ids[2]];
   if(phase==='paused'&&playing){
     $('#resume').disabled=false;
     $('#resume').textContent=me.ready?'取消准备':'继续比赛';
     $('#roster').textContent+='　｜　等待 '+members.slice(0,2).filter(p=>!p.ready).map(p=>p.name).join('、')+' 确认继续';
   }
   if(phase!=='room')return;
   drawRanks(members);
   $('#invite').textContent=code;$('#count').textContent=members.filter(p=>p.online).length+' / '+members.length+' 人在线';
   $('#summary').textContent=room.notice+(room.continuing?'　比分 '+room.score.join(' : '):'');
   $('#members').replaceChildren(...members.map((p,i)=>{
     const row=document.createElement('div');
     if(p.id===room.champion)row.className='champion';
     const add=(tag,text)=>{const el=document.createElement(tag);el.textContent=text;row.append(el);return el};
     add('small',i<2?(room.continuing?(i===room.owner?'进攻':'防守'):'上场 '+(i+1)):'候场 '+(i-1));
     row.append(icon(p.avatar));add('strong',p.name+(p.id===self?'（你）':'')+(p.mic?' ♪':''));
     add('em',!p.online?'掉线 · 保留中':i>=2?'观战':p.ready?'已准备':'未准备').className=p.ready?'green':'';
     return row;
   }));
   const other=members[1-seat];
   $('#instruction').textContent=!playing?'你在候场第 '+(seat-1)+' 位。开赛后自动进入自由观战。':
     !other?'把上方房间码分享给好友。双方准备后掷币决定首攻。':
     !other.online?'等待 '+other.name+' 重新连接。超时后自动释放席位。':
     me.ready?'已准备，等待 '+other.name+' 准备。':room.continuing?'双方准备后继续上局，保留比分和球权。':
     (other.ready?other.name+' 已准备。':'')+'双方准备后掷币决定首攻'+(room.court==='baita'?'，再共同选择半场。':'。');
   $('#readyUp').hidden=!playing;$('#readyUp').textContent=me.ready?'取消准备':room.continuing?'准备续赛':'准备开赛';
   $('#yieldSeat').hidden=!playing||ids.length<3;
 }
 function ready(){
   if(!room||deadline)return;
   const me=room.members.find(p=>p.id===room.self);
   send('ready',{phase:room.phase,on:!me.ready});
 }
 $('#readyUp').onclick=()=>{effects.start();ready()};
 $('#yieldSeat').onclick=()=>send('yield');
 function leave(){
   $('#leaveNote').textContent=room?.phase!=='room'&&room?.ids.indexOf(room.self)<2?
     '退出会中断本场比赛并释放席位。继续比赛请留在房间。':'退出后将释放你的席位和排队位置。';
   $('#confirmLeave').showModal();
 }
 $('#stay').onclick=()=>$('#confirmLeave').close();
 $('#quit').onclick=()=>{close();onExit()};
 $('#quitRoom').onclick=leave;
 function close(){
   clearTimeout(retry);clearInterval(heartbeat);deadline=0;
   voice.stop();
   pingTime=rtt=0;delete $('#roomInfo').dataset.ping;
   if(ticket)send('leave');
   if(started)remember(null);
   room=null;$('#roomInfo').hidden=$('#roster').hidden=club.hidden=true;
   $('#confirmLeave').close();
   const old=socket;socket=null;turn=0;
   old?.close();lobby.hidden=true;$('#resume').disabled=false;
 }
 function show(message){
   close();onExit();
   lobby.hidden=false;$('#menu').hidden=true;
   const local=location.protocol==='file:';
   $('#voiceHelp').hidden=local||window.isSecureContext;
   $('#localHelp').hidden=!local;
   $('#rooms').hidden=local;
   $('#leave').textContent='返回主菜单';
   status.textContent=message||(local?'联机需要启动房间服务。':'前两位准备后开赛，其余玩家自由观战。全房可按 '+settings.label('KeyV')+' 开麦。');
 }
 function send(type,values={}){
   if(socket?.readyState!==1)return;
   // Back pressure applies only to superseded snapshots. Leave, ready,
   // pause, the first packet of an outcome and keepalives must still go out.
   if(type==='state'&&socket.bufferedAmount>4096&&(!values.data[19]||socket.bufferedAmount>16384))return;
   if(type==='ping')pingTime=performance.now();
   socket.send(JSON.stringify({type,turn,...values}));
 }
 function reconnect(){
   clearInterval(heartbeat);clearTimeout(retry);
   $('#confirmLeave').close();
   if(!deadline)deadline=Date.now()+ticket.grace;
   if(Date.now()>=deadline)return show('重连超时，请输入房间码重新加入。');
   voice.stop();room=null;turn=0;
   onMessage({type:'room'});club.hidden=true;lobby.hidden=false;
   $('#rooms').hidden=$('#localHelp').hidden=$('#voiceHelp').hidden=true;
   $('#leave').textContent='取消重连';
   status.textContent='正在重连房间 '+ticket.code+'，席位暂时保留。重连后请重新开麦。';
   retry=setTimeout(()=>connect('rejoin'),800);
 }
 function connect(type){
   $('#rooms').hidden=true;if(!deadline)status.textContent='正在连接球场…';
   const ws=socket=new WebSocket((location.protocol==='https:'?'wss://':'ws://')+location.host+'/match');
   ws.binaryType='arraybuffer';lastSeen=Date.now();
   heartbeat=setInterval(()=>{
     if(Date.now()-lastSeen>11000||(deadline&&Date.now()>deadline)){
       socket=null;ws.close();lost();return
     }
     if(room)send('ping');
   },3000);
   function lost(){
     clearInterval(heartbeat);
     if(ticket)reconnect();else show('连接中断，请检查房间服务并重新连接。');
   }
   ws.onopen=()=>{if(socket===ws)send(type,type==='rejoin'?ticket:{code:$('#code').value,...profile,court:courts.id,dusk:courts.dusk})};
   ws.onclose=()=>{if(socket===ws){socket=null;lost()}};
   ws.onmessage=e=>{
     if(socket!==ws)return;
     lastSeen=Date.now();
     if(e.data instanceof ArrayBuffer)return voice.receive(e.data);
     const m=JSON.parse(e.data);
     switch(m.type){
       case 'pong':{
         if(!pingTime)return;
         const ms=performance.now()-pingTime;pingTime=0;
         rtt=Math.round(rtt?.35*rtt+.65*ms:ms);
         $('#roomInfo').dataset.ping=Math.max(1,rtt)+' ms';
         return
       }
       case 'busy':
         socket=null;ws.close();reconnect();
         status.textContent='原连接仍在线，正在等待释放。若已在另一个标签页游戏，可取消重连。';
         return;
       case 'error':return show(m.message);
       case 'ticket':remember({code:m.code,token:m.token,grace:m.grace});return;
       case 'roster':{
         const previous=room?.phase;
         if(!room){courts.join(m.court,m.dusk);voice.start();send('ping')}
         if(m.court==='baita'&&Number.isInteger(m.spot))courts.setSpot(m.spot);
         deadline=0;lobby.hidden=true;turn=m.turn;
         room={...m,ids:m.members.map(p=>p.id),names:Object.fromEntries(m.members.map(p=>[p.id,p.name])),
           mics:m.members.filter(p=>p.mic).map(p=>p.id)};
         onMessage({type:'standings'});
         if(previous!==m.phase){
           $('#confirmLeave').close();
           club.hidden=m.phase!=='room';
           if(!club.hidden){
             onMessage({type:'room'});$('#clubAudio').append($('#voicePanel'));
           }else $('#settings').before($('#voicePanel'));
         }
         drawRoom();
         if(m.phase==='room')onMessage({type:'prepare'});
         else if(['coin','flip','pick'].includes(m.phase))onMessage({type:'opening'});
         return;
       }
       case 'mic':
         room.members.find(p=>p.id===m.id).mic=m.on;
         room.mics=room.mics.filter(id=>id!==m.id);
         if(m.on)room.mics.push(m.id);
         drawRoom();return;
       case 'watch':
       case 'round':turn=m.turn;break;
     }
     onMessage(m);
   };
 }
 addEventListener('pagehide',()=>{voice.stop();socket?.close()});
 addEventListener('pageshow',e=>{if(e.persisted&&ticket&&!deadline){socket?.close();socket=null;reconnect()}});
 $('#online').onclick=()=>show();
 $('#leave').onclick=()=>{close();onExit()};
 $('#create').onclick=()=>connect('create');
 $('#rooms').onsubmit=e=>{e.preventDefault();connect('join')};
 return {send,close,init,ready,leave,get name(){return profile?.name||"你"},get avatar(){return profile?.avatar??0},get room(){return room},get active(){return !!room}};
}
