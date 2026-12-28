// Short synthesized percussion, friction and air transients, triggered by contact.
window.effects=(()=>{
 let ac,out,buffer,mix={master:100,court:100,ui:100},court,ui;
 function setMix(value){
   mix=value;
   if(!ac)return;
   for(const [node,level] of [[court,mix.court],[ui,mix.ui]]){
     node.gain.setTargetAtTime(.5*mix.master*level/10000,ac.currentTime,.012)
   }
 }
 function start(){
 if(!ac){ac=new AudioContext();court=ac.createGain();ui=ac.createGain();
 for(const node of [court,ui]){node.gain.value=0;node.connect(ac.destination)}
 setMix(mix);
 buffer=ac.createBuffer(1,ac.sampleRate,ac.sampleRate);let data=buffer.getChannelData(0);for(let n=0;n<data.length;n++)data[n]=Math.random()*2-1}
 if(ac.state==='suspended')ac.resume()}
 function hit(f,to,d,amp,delay=0,noise=false,attack=.004){
 const t=ac.currentTime+delay,env=ac.createGain(),osc=noise?ac.createBufferSource():ac.createOscillator();
 let src=osc;if(noise){osc.buffer=buffer;src=ac.createBiquadFilter();src.type='bandpass';src.Q.value=1.5;osc.connect(src)}
 src.frequency.setValueAtTime(f,t);src.frequency.exponentialRampToValueAtTime(to,t+d);
 env.gain.setValueAtTime(.0001,t);env.gain.exponentialRampToValueAtTime(amp,t+attack);env.gain.exponentialRampToValueAtTime(.0001,t+d);
 src.connect(env);env.connect(out);osc.start(t);osc.stop(t+d+.02);osc.onended=()=>{src.disconnect();env.disconnect()}}
 function play(k,v=1){
 if(!ac)return;
 out=k==='ui'?ui:court;
 let q=.92+Math.random()*.16;
 if(k==='bounce'){hit(169*q,68,.19,.64*v);hit(330*q,230,.12,.19*v);hit(1250,520,.125,.31*v,0,true);hit(183,109,.15,.08*v,.065)}
 if(k==='shoe'){hit(890*q,1630,.12,.085*v,0,false,.024);hit(1020,1240,.091,.07*v,.07);hit(2200,500,.18,.16*v,0,true)}
 if(k==='goal'){for(let i=0;i<5;i++)hit(5300-i*370,740,.22,.38,i*.032,true,.025);hit(490,130,.18,.23,.056)}
 if(k==='rim'||k==='board'){hit(238,122,.24,.46);hit(542,510,.36,.19);hit(967,950,.2,.08);hit(2200,460,.12,.4,0,true)}
 if(k==='dash'||k==='shot'){hit(290,2700,.35,k==='shot'?.16:.58,0,true,.08);hit(184,52,.24,k==='shot'?.09:.47,.04)}
 if(k==='parry'){hit(120,49,.33,.8);hit(3700,1340,.32,.5,0,true);for(let f of [920,1670,2550])hit(f,f*1.1,.42,.13,.04)}
 if(k==='snatch'){hit(242,43,.27,.87);hit(3100,380,.21,.76,.01,true);hit(150,90,.18,.27,.086);hit(1280,3800,.27,.24,.055,true)}
 if(k==='swat'){
   // Leather snap, floor thump and a short air crack.
   hit(330,45,.28,.96);hit(140,32,.39,.66,.025);
   hit(4500,510,.16,.98,0,true);hit(1100,165,.32,.72,.035,true);
   hit(3000,350,.16,.26,.115,true);hit(720,72,.25,.13,.06)
 }
 if(k==='break'){hit(1580,580,.17,.19);hit(160,44,.34,.68,.065);hit(640,3700,.24,.46,0,true,.05)}
 if(k==='float'){hit(385,2100,.45,.37,0,true,.14);hit(126,66,.26,.32)}
 if(k==='click'||k==='ui')hit(630,210,.085,.23);
 if(k==='whistle'){hit(1550,1790,.24,.14);hit(1730,1820,.23,.09)}
 }
 return {start,play,setMix}
})();
