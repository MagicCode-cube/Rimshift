// 16 kHz mono PCM, 320 samples (20 ms) per packet.
class CourtVoice extends AudioWorkletProcessor{
 constructor(){
   super();
   this.streams=new Map();
   this.input=new Int16Array(320);this.used=0;
   this.port.onmessage=({data})=>{
     if(data==='reset'){this.streams.clear();return}
     if(data==='stop'){this.used=0;return}
     if(data.drop!==undefined){this.streams.delete(data.drop);return}
     let stream=this.streams.get(data.id);
     if(!stream){
       stream={queue:[],offset:0,playing:false};
       this.streams.set(data.id,stream);
     }
     if(stream.queue.length>=6){stream.queue.shift();stream.offset=0}
     stream.queue.push(new Int16Array(data.data,4));
     if(stream.queue.length>=2)stream.playing=true;
   };
 }
 process(inputs,outputs){
   const source=inputs[0][0],out=outputs[0][0];
   for(let i=0;i<out.length;i++){
     if(source){
       this.input[this.used++]=Math.max(-1,Math.min(1,source[i]))*32767;
       if(this.used===320){
         const data=this.input.buffer;
         this.port.postMessage(data,[data]);this.input=new Int16Array(320);this.used=0;
       }
     }
   }
   let active=0;
   for(const stream of this.streams.values()){
     if(!stream.playing)continue;
     active++;
     for(let i=0;i<out.length;i++){
       out[i]+=stream.queue[0][stream.offset++]/32768;
       if(stream.offset===320){
         stream.queue.shift();stream.offset=0;
         if(!stream.queue.length){stream.playing=false;break}
       }
     }
   }
   if(active>1){
     const gain=1/Math.sqrt(active);
     for(let i=0;i<out.length;i++)out[i]=Math.max(-1,Math.min(1,out[i]*gain));
   }
   return true;
 }
}
registerProcessor('court-voice',CourtVoice);
