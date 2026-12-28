// Deterministic transport jitter, bursts, sparse snapshots and clock wrap.
const assert=require('node:assert/strict'),vm=require('node:vm'),fs=require('node:fs');
for(const f of ['spectator','playback'])vm.runInThisContext(fs.readFileSync(require.resolve('../src/'+f+'.js'),'utf8'));
const timeline=createRemoteView(),packets=[];
let seed=632,raw=0,previous=0,view=0,received=0;
function packet(ms){
 const data=Array(31).fill(0);
 data[0]=ms*.006;data[1]=7;data[2]=6;data[11]=(ms*.0016)%1;data[12]=1;data[30]=Math.atan2(Math.sin(ms*.006),Math.cos(ms*.006));
 return {data,motion:[0,0,0,0,0],stamp:ms}
}
for(let t=0;t<3100;t+=20){
 seed=(Math.imul(seed,1664525)+1013904223)>>>0;
 const arrival=Math.max(previous,t+34+seed%26+(t%300===160?36:0));
 if(t%400!==200)packets.push({packet:packet(t),arrival});
 previous=arrival;
}
let rawSquared=0,viewSquared=0,steps=0,maxStep=0;
for(let t=0;t<3050;t+=1000/144){
 const old=raw,prior=view;
 while(received<packets.length&&packets[received].arrival<=t){
   const {packet,arrival}=packets[received++];timeline.push(packet,arrival);raw=packet.data[0]
 }
 const shown=timeline.sample(t);if(!shown)continue;
 view=shown[0];
 if(t<350)continue;
 assert(view>=prior-.0001&&view<=raw+.0001,'non-monotone replay');
 assert(Math.abs(shown[11])<=1);
 const step=1000/144*.006;
 rawSquared+=(raw-old-step)**2;viewSquared+=(view-prior-step)**2;steps++;
 maxStep=Math.max(maxStep,view-prior);
}
const rms=x=>Math.round(1000*Math.sqrt(x/steps)*10)/10;
console.log('144 Hz / 50 packets per second, RMS per-frame travel error in mm',{raw:rms(rawSquared),smoothed:rms(viewSquared),maxStep,delay:timeline.delay});
assert(viewSquared<rawSquared*.48);
for(let index of [13,19,23]){
 const p=packet(3050+index*2);p.data[index]=1;timeline.push(p,3100+index*2);
 assert.equal(timeline.sample(3100+index*2)[index],1,'event should not wait for interpolation');
}
timeline.clear();assert.equal(timeline.sample(9000),null);
timeline.push(packet(0),10000);assert.equal(timeline.sample(10000)[0],0);
console.log('Release / outcome / block, reset and recovery passed');
