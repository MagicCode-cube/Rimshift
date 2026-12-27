const assert=require('node:assert/strict');
async function profile(p,name){
 await p.fill('#username',name);await p.click('#avatars label:nth-of-type(3)');
 await p.click('#saveProfile');await p.waitForSelector('#profile',{state:'hidden'});
}
async function start(a,b){
 await a.click('#readyUp');await a.waitForFunction(()=>document.querySelector('#readyUp').textContent==='取消准备');
 assert(await b.isVisible('#club'));await b.click('#readyUp');
 await Promise.all([a,b].map(p=>p.waitForSelector('#hud:visible')));
}
module.exports={profile,start};
