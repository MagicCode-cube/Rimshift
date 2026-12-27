function createOnline(onMessage,onExit){
 const $=s=>document.querySelector(s),lobby=$('#lobby'),status=$('#connection');
 let socket,turn=0;
 const voice=createVoice(on=>send('mic',{on}),packet=>{
   if(socket?.readyState===1&&socket.bufferedAmount<4096)socket.send(packet);
 });
 addEventListener('pagehide',()=>voice.stop());
 function close(){
   voice.stop();
   const old=socket;socket=null;turn=0;
   old?.close();lobby.hidden=true;
   $('#resume').disabled=false;
 }
 function show(message){
   close();onExit();
   lobby.hidden=false;$('#menu').hidden=true;
   const local=location.protocol==='file:';
   $('#voiceHelp').hidden=local||window.isSecureContext;
   $('#localHelp').hidden=!local;
   $('#rooms').hidden=local;
   $('#invite').textContent='';
   status.textContent=message||(local?'联机需要启动房间服务。':'双方打开同一台服务器的地址。房主先攻，加入后立即开赛。');
 }
 function send(type,values={}){
   if(socket?.readyState===1)socket.send(JSON.stringify({type,turn,...values}));
 }
 function connect(type){
   $('#rooms').hidden=true;status.textContent='正在连接球场…';
   const ws=socket=new WebSocket((location.protocol==='https:'?'wss://':'ws://')+location.host+'/match');
   ws.binaryType='arraybuffer';
   ws.onopen=()=>{if(socket===ws)send(type,{code:$('#code').value})};
   ws.onclose=()=>{if(socket===ws)show('连接中断，请检查房间服务并重新连接。')};
   ws.onmessage=e=>{
     if(socket!==ws)return;
     if(e.data instanceof ArrayBuffer)return voice.receive(e.data);
     const m=JSON.parse(e.data);
     switch(m.type){
       case 'error':return show(m.message);
       case 'left':return show('对手已离开，房间已关闭。');
       case 'waiting':
         status.textContent='把房间码告诉好友，等待对方加入…';
         $('#invite').textContent=m.code;return;
       case 'mic':return voice.peer(m.on);
       case 'round':if(!turn)voice.start();lobby.hidden=true;turn=m.turn;break;
     }
     onMessage(m);
   };
 }
 $('#online').onclick=()=>show();
 $('#leave').onclick=()=>{close();onExit()};
 $('#create').onclick=()=>connect('create');
 $('#rooms').onsubmit=e=>{e.preventDefault();connect('join')};
 return {send,close,get active(){return turn>0}};
}
