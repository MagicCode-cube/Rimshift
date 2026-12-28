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
         window.playbackGain=args[0];
         window.meter=this.context.createAnalyser();
         connect.call(playbackGain,meter);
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
 await b.click('#settings .comfort');
 const volume=(id,value)=>b.locator('#pref-'+id).evaluate((input,v)=>{input.value=v;input.dispatchEvent(new Event('input'))},value);
 await volume('voice',0);
 await b.waitForFunction(()=>level()<.00001);
 await a.waitForFunction(()=>level()>.001);
 assert.equal(await b.evaluate(()=>micTrack.readyState),'live');
 await volume('master',50);await volume('voice',40);
 await b.waitForFunction(()=>Math.abs(playbackGain.gain.value-.2)<.001&&level()>.0001);
 await b.click('#default');await b.click('#prefTab3');
 await b.click('#bindModes [data-mode=common]');await b.getByRole('button',{name:'静音其他人主键'}).click();await b.keyboard.press('n');
 await b.click('#apply');
 await b.keyboard.press('n');await b.waitForTimeout(500);
 console.log('Voice mix, independent microphone and remapped mute OK');
 assert.equal(await b.evaluate(()=>level()),0);
 await b.click('#ear');await b.waitForFunction(()=>level()>.001);
 await a.click('#mic');await b.waitForFunction(()=>document.querySelector('#ear').textContent.includes('关麦'));
 assert.equal(await a.evaluate(()=>micTrack.readyState),'ended');
 await a.click('#back');await a.click('#quit');await b.waitForSelector('#club:visible');
 await b.click('#clubAudio .comfort');await b.waitForSelector('#mixPanel:visible');await b.click('#apply');
 await b.click('#quitRoom');await b.click('#quit');
 await b.waitForFunction(()=>micTrack.readyState==='ended'&&meter.context.state==='closed');
 assert.deepEqual(errors,[]);console.log('Mute, unmute, mic stop, disconnect OK');
 }finally{await browser?.close();guest.kill();server.close()}
})().catch(e=>{console.error(e);process.exitCode=1});

