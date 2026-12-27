// 16 kHz mono PCM, 320 samples (20 ms) per packet.
class CourtVoice extends AudioWorkletProcessor{
 constructor(){
   super();
   this.queue=[];this.offset=0;this.playing=false;
   this.input=new Int16Array(320);this.used=0;
   this.port.onmessage=({data})=>{
     if(data==='reset'){this.queue=[];this.offset=0;this.playing=false;return}
     if(data==='stop'){this.used=0;return}
     if(this.queue.length>=6){this.queue.shift();this.offset=0}
     this.queue.push(new Int16Array(data));
     if(this.queue.length>=2)this.playing=true;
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
     if(this.playing){
       out[i]=this.queue[0][this.offset++]/32768;
       if(this.offset===320){
         this.queue.shift();this.offset=0;this.playing=this.queue.length>0;
       }
     }
   }
   return true;
 }
}
registerProcessor('court-voice',CourtVoice);
