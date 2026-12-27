function createVoice(signal,transmit){
 const $=s=>document.querySelector(s);
 let session;
 function draw(){
   const s=session;
   $('#voiceHud').hidden=$('#voicePanel').hidden=!s;
   if(!s)return;
   const mic=s.error||(!s.node?'语音准备中':s.pending?'等待授权':s.track?'麦克风开':'麦克风关');
   const ear=s.muted?'已静音对手':s.peer?'对手开麦':'对手关麦';
   $('#micState').textContent=$('#mic').textContent='V　'+mic;
   $('#earState').textContent=$('#ear').textContent='M　'+ear;
   $('#micState').classList.toggle('green',!!s.track);
   $('#earState').classList.toggle('blue',s.peer&&!s.muted);
   $('#mic').disabled=$('#ear').disabled=!s.node||!!s.failed;
   $('#earState').hidden=$('#ear').hidden=!!s.failed;
 }
 function start(){
   const s=session={muted:false,peer:false};
   (async()=>{
     try{
       if(!isSecureContext)throw Error();
       const ctx=s.ctx=new AudioContext({sampleRate:16000});
       await ctx.audioWorklet.addModule('src/voice-worklet.js');
       if(session!==s)return;
       const node=s.node=new AudioWorkletNode(ctx,'court-voice',{outputChannelCount:[1]});
       node.port.onmessage=e=>{if(session===s&&s.track)transmit(e.data)};
       node.connect(ctx.destination);
       ctx.resume().catch(()=>{});
     }catch{
       s.failed=true;s.error=isSecureContext?'语音不可用':'语音需本机入口或 HTTPS';
     }
     draw();
   })();
   draw();
 }
 function off(s){
   s.pending=false;s.request=null;
   s.source?.disconnect();s.source=null;
   s.track?.stop();s.track=null;
   s.node?.port.postMessage('stop');
   signal(false);draw();
 }
 async function toggle(){
   const s=session;
   if(!s||s.failed||!s.node)return;
   if(s.track||s.pending)return off(s);
   const request=s.request={};
   s.error='';s.pending=true;draw();
   let stream;
   try{
     stream=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true,channelCount:1}});
     if(session!==s||s.request!==request){
       stream.getTracks().forEach(t=>t.stop());

       return;
     }
     s.track=stream.getAudioTracks()[0];
     s.source=s.ctx.createMediaStreamSource(stream);
     s.source.connect(s.node);
     s.track.onended=()=>{if(session===s&&s.request===request){s.error='设备断开，重试';off(s)}};
     s.pending=false;signal(true);draw();
   }catch(e){
     stream?.getTracks().forEach(t=>t.stop());
     if(session!==s||s.request!==request)return;
     s.error=e.name==='NotAllowedError'?'请允许麦克风':e.name==='NotFoundError'?'未找到麦克风':'开麦失败，重试';
     off(s);
   }
 }
 function mute(){
   const s=session;if(!s||s.failed)return;
   s.muted=!s.muted;s.node?.port.postMessage('reset');draw();
 }
 function stop(){
   const s=session;if(!s)return;
   session=null;off(s);s.node?.disconnect();s.node?.port.close();s.ctx?.close().catch(()=>{});
 }
 $('#mic').onclick=toggle;$('#ear').onclick=mute;
 function unlock(){
   if(session?.ctx?.state==='suspended')session.ctx.resume().catch(()=>{});
 }
 addEventListener('pointerdown',unlock);
 addEventListener('keydown',e=>{
   unlock();
   if(e.repeat||e.altKey||e.ctrlKey||e.metaKey||!session||!$('#prefs').hidden)return;
   if(e.code==='KeyV')toggle();
   if(e.code==='KeyM')mute();
 });
 return {start,stop,peer(on){
   if(!session)return;
   session.peer=on;if(!on)session.node?.port.postMessage('reset');draw();
 },receive(data){
   if(session?.peer&&!session.muted&&data.byteLength===640)session.node?.port.postMessage(data,[data]);
 }};
}
