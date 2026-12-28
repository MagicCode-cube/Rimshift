function createVoice(signal,transmit,settings){
 const $=s=>document.querySelector(s);
 let session;
 function volume(){
   const {master,voice}=settings.mix;
   return master*voice/10000
 }
 settings.listen(group=>{
   if(group==='mix'&&session?.output)session.output.gain.setTargetAtTime(volume(),session.ctx.currentTime,.012);
   if(group==='keys')draw()
 });
 function draw(){
   const s=session;
   $('#voiceHud').hidden=$('#voicePanel').hidden=!s;
   if(!s)return;
   const mic=s.error||(!s.node?'语音准备中':s.pending?'等待授权':s.track?'麦克风开':'麦克风关');
   const ear=s.muted?'已静音其他人':s.peers.size?s.peers.size+' 人开麦':'其他人关麦';
   $('#micState').textContent=$('#mic').textContent=settings.label('KeyV')+'　'+mic;
   $('#earState').textContent=$('#ear').textContent=settings.label('KeyM')+'　'+ear;
   $('#micState').classList.toggle('green',!!s.track);
   $('#earState').classList.toggle('blue',s.peers.size>0&&!s.muted);
   $('#mic').disabled=$('#ear').disabled=!s.node||!!s.failed;
   $('#earState').hidden=$('#ear').hidden=!!s.failed;
 }
 function start(){
   const s=session={muted:false,peers:new Set()};
   (async()=>{
     try{
       if(!isSecureContext)throw Error();
       const ctx=s.ctx=new AudioContext({sampleRate:16000});
       await ctx.audioWorklet.addModule('src/voice-worklet.js');
       if(session!==s)return;
       const node=s.node=new AudioWorkletNode(ctx,'court-voice',{outputChannelCount:[1]});
       node.port.onmessage=e=>{if(session===s&&s.track)transmit(e.data)};
       s.output=ctx.createGain();s.output.gain.value=volume();
       node.connect(s.output);s.output.connect(ctx.destination);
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
 $('#view').addEventListener('mousedown',e=>{
   if(!session||!$('#prefs').hidden)return;
   const id=settings.code('Mouse'+e.button);
   if(id==='KeyV')toggle();
   if(id==='KeyM')mute()
 });
 addEventListener('keydown',e=>{
   unlock();
   if(e.repeat||e.altKey||e.ctrlKey||e.metaKey||!session||!$('#prefs').hidden)return;
   if(settings.code(e.code)==='KeyV')toggle();
   if(settings.code(e.code)==='KeyM')mute();
 });
 function peers(ids){
   const s=session;if(!s)return;
   const next=new Set(ids);
   for(const id of s.peers)if(!next.has(id))s.node?.port.postMessage({drop:id});
   s.peers=next;draw()
 }
 return {start,stop,peers,receive(data){
   if(!session||session.muted||data.byteLength!==644)return;
   const id=new DataView(data).getUint32(0,true);
   if(session.peers.has(id))session.node?.port.postMessage({id,data},[data]);
 }};
}
