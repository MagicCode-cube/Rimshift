// The recipient reads contact windows immediately. Only the displayed body,
// dribble and airborne ball consume this short, bounded history. A sender's
// monotonic time spaces out bursts that arrive together over WebSocket.
function createRemoteView(){
 let track=null,lastArrival=0,lastSent=0,base=0,playhead=0,interval=18,jitter=0,delay=26,latest=null;
 function clear(){track=latest=null;interval=18;jitter=0;delay=26;playhead=0}
 function push(packet,now){
   const {data,motion}=packet;
   const stamp=Number.isFinite(packet.stamp)?packet.stamp:now;
   const gap=now-lastArrival,step=stamp-lastSent;
   if(!track||step>250||gap>250||step<0||Math.hypot(data[0]-latest[0],data[1]-latest[1])>2.65){
     clear();base=now-stamp;
     track=watchTrack(data,motion,now,0);
     playhead=now-delay
   }else{
     interval+=.1*(Math.min(50,step)-interval);
     jitter+=.12*(Math.min(70,Math.abs(gap-step))-jitter);
     // A bounded lower envelope estimates the two origins without a
     // synchronized clock. Allow slow recovery after a network change.
     base=Math.min(base+gap*.012,now-stamp);
     const target=Math.min(68,Math.max(20,interval*1.14+2.35*jitter));
     delay+=(target-delay)*(target>delay?.36:.064);
     track.push(data,motion,stamp+base)
   }
   latest=data;lastSent=stamp;lastArrival=now
 }
 function sample(now){
   if(!track)return null;
   playhead=Math.max(playhead,now-delay);
   const v=track.sample(playhead).data;
   // Do not run stale animation through a release, block or possession change.
   if(latest[19]||latest[23]||v[13]!==latest[13])return latest;
   return v
 }
 return {clear,push,sample,get delay(){return delay}}
}
function remoteElevation(data,style){
 const ease=n=>{const x=Math.max(0,Math.min(1,n));return x*x*(3-2*x)};
 const shot=data[8],age=data[17],glide=style===4;
 if(!style)return .31*ease((shot-.29)/.37)*(1-ease((shot-.79)/.37+age*2.7));
 const u=shot/([0,.425,.47,.48,.59][style]||1);
 return (glide?.69:style===3?.32:.51)*ease(u/(glide?.68:.88))*(1-ease(age/(glide?.53:.4)))
}
