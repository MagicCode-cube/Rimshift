const assert=require('node:assert/strict');
async function profile(p,name){
 await p.fill('#username',name);await p.click('#avatars label:nth-of-type(3)');
 await p.click('#saveProfile');await p.waitForSelector('#profile',{state:'hidden'});
}
async function half(p,n=-1){
 await p.click('[data-spot="'+n+'"]');await p.click('#courtConfirm')
}
async function start(a,b){
 await a.click('#readyUp');await a.waitForFunction(()=>document.querySelector('#readyUp').textContent==='取消准备');
 assert(await b.isVisible('#club'));await b.click('#readyUp');
 // Continuing a disconnected match skips the toss and venue vote.
 await a.waitForSelector('#hud:visible,#coinStage:visible');
 if(await a.isVisible('#coinStage')){
   await a.click('[data-face="0"]');await b.click('[data-face="1"]');
   await a.waitForSelector('#courtStage:visible,#hud:visible');
   if(await a.isVisible('#courtStage')){
     await Promise.all([a,b].map(p=>p.click('[data-spot="-1"]')));
     await Promise.all([a,b].map(p=>p.click('#courtConfirm')))
   }
 }
 await Promise.all([a,b].map(p=>p.waitForSelector('#hud:visible')));
}
async function solo(p,face=0){
 await p.click('[data-face="'+face+'"]');
 await p.waitForSelector('#hud:visible,#courtStage:visible')
}
module.exports={profile,start,half,solo};
