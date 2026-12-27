const ui=require('./room-ui.cjs');
const {chromium}=require('playwright');
const assert=require('node:assert/strict'),server=require('../server.cjs');
const {spawn}=require('node:child_process');
const {once}=require('node:events');
(async()=>{
 server.listen(0,'127.0.0.1');await once(server,'listening');
 const url='http://127.0.0.1:'+server.address().port;
 const guest=spawn(process.execPath,['server.cjs','--guest'],{windowsHide:true});
 let browser;
 try{
 const address=new Promise(resolve=>guest.stdout.on('data',buf=>{
   const match=String(buf).match(/Guest\s+(http:\/\/127.0.0.1:\d+)/);
   if(match)resolve(match[1]);
 }));
 guest.stdin.end(url+'\n');
 browser=await chromium.launch({channel:'msedge',args:['--enable-unsafe-swiftshader','--use-fake-device-for-media-stream','--use-fake-ui-for-media-stream','--disable-renderer-backgrounding']});
 const errors=[];
 const pages=await Promise.all([url,await address].map(async(host,index)=>{
   const p=await browser.newPage({viewport:{width:800,height:540}});
   p.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
   await p.addInitScript(()=>{
     const connect=AudioNode.prototype.connect;
     AudioNode.prototype.connect=function(...args){
       if(this instanceof AudioWorkletNode){
         window.meter=this.context.createAnalyser();
         connect.call(this,meter);
       }
       if(this instanceof MediaStreamAudioSourceNode)window.micTrack=this.mediaStream.getAudioTracks()[0];
       return connect.apply(this,args);
     };
     window.level=()=>{
       const samples=new Float32Array(meter.fftSize);
       meter.getFloatTimeDomainData(samples);
       return Math.max(...samples.map(Math.abs));
     };
   });
   await p.goto(host);await p.waitForFunction(()=>window.ready);await ui.profile(p,'球员'+index);await p.click('#online');return p;
 }));
 const [a,b]=pages;
 await a.click('#create');await a.waitForSelector('#invite:visible');
 await b.fill('#code',await a.textContent('#invite'));await b.click('#join');await b.waitForSelector('#club:visible');await ui.start(a,b);
 await Promise.all(pages.map(p=>p.waitForFunction(()=>window.meter&&meter.context.state==='running')));
 for(const p of pages)assert.equal(await p.evaluate(()=>!!window.micTrack),false);
 await a.keyboard.press('v');await b.keyboard.press('v');
 await Promise.all(pages.map(p=>p.waitForFunction(()=>level()>.001)));
 console.log('Both audio outputs received signal via guest relay');
 await a.keyboard.press('Escape');await b.waitForSelector('#voicePanel:visible');
 await b.keyboard.press('m');await b.waitForTimeout(500);
 assert.equal(await b.evaluate(()=>level()),0);
 await b.click('#ear');await b.waitForFunction(()=>level()>.001);
 await a.click('#mic');await b.waitForFunction(()=>document.querySelector('#ear').textContent.includes('关麦'));
 assert.equal(await a.evaluate(()=>micTrack.readyState),'ended');
 await a.click('#back');await a.click('#quit');await b.waitForSelector('#club:visible');
 await b.click('#quitRoom');await b.click('#quit');
 await b.waitForFunction(()=>micTrack.readyState==='ended'&&meter.context.state==='closed');
 assert.deepEqual(errors,[]);console.log('Mute, unmute, mic stop, disconnect OK');
 }finally{await browser?.close();guest.kill();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

