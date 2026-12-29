const {chromium}=require(process.env.PW_PATH||'playwright'),fs=require('fs'),assert=require('node:assert/strict');
const path=require('path'),url=require('url');
process.chdir(path.join(__dirname,'..'));
fs.mkdirSync('shots',{recursive:true});
(async()=>{
 const b=await chromium.launch({channel:'msedge',headless:true,args:['--enable-unsafe-swiftshader','--disable-background-networking']});
 try{
 const page=await b.newPage({viewport:{width:1280,height:720}});
 const errors=[];page.on('pageerror',e=>{errors.push(String(e));console.log(e)});
 // Use the real scene and real steps. Only replace scheduling and supply deterministic input.
 await page.route('**/game.js',route=>route.fulfill({contentType:'text/javascript',body:fs.readFileSync('src/game.js','utf8').replaceAll('\r','').replace('requestAnimationFrame(frame);\n});\n})();',`window.qa={run(s){return eval(s)},advance(s){while(s>.000001){let n=Math.min(s,1/60);freeze=0;frame(last+n*1000);s-=n}frame(last)}};frame(0);});})();`).replaceAll('requestAnimationFrame(frame)','void 0')}));
 await page.goto(url.pathToFileURL(path.resolve('index.html')).href);
 await require('./room-ui.cjs').profile(page,'离线球员');
 const qa=s=>page.evaluate(s=>window.qa.run(s),s);
 const snap=async(name,n)=>{await qa('qa.advance('+n+')');await page.waitForTimeout(170);await page.screenshot({path:'shots/'+name+'.jpg',quality:94})};
 await page.click('#play');await require('./room-ui.cjs').solo(page);
 await qa("if(!attack)reset(true,true);qa.advance(.72);brake()");await snap('stepback',.29);
 await qa("primary();qa.advance(.09);lift()");await snap('fake',.221);
 await qa("keys.add('KeyW');skill();qa.advance(.07);primary();lift()");await snap('cut',.34);
 console.log('drive',await qa('[me,dist(),queued]'));
 await snap('glide',.41);await snap('flight',.25);await qa('qa.advance(.8)');
 assert(await qa('layup?.style==="glide"&&score[0]===2'), 'stepback, fake, forward dash and finish');
 for(let [name,a] of [['overhand',0],['finger',-.76],['low',1.18],['reverse',-1.25]]){
  await qa(`start(true);yaw=${a};pitch=.42;me.set(Math.sin(yaw)*2.8,0,Math.cos(yaw)*2.8);vel.copy(me).multiplyScalar(-2);primary();lift()`);
  await snap(name,name==='overhand'?.403:.455);
  await qa('qa.advance(.89)');console.log(name,await qa('[layup?.style,score[0],me.length()]'));
 }
 await qa('start(false);reset(false);aiMove="shot";aiShot=0;me.z=5.81;qa.advance(.33);primary()');
 await snap('challenge',.292);await snap('block',.177);await snap('slap',.136);
 assert(await qa('blocks===1&&swat?.hit'), 'block');
 await qa('reset(false);aiMove="approach";aiFake=false;aiWait=.95;qa.advance(1.32);skill()');
 await snap('strip',.165);await snap('snatch',.19);await snap('stolen',.24);
 assert(await qa('stops===1&&stealAnim?.grabbed'), 'steal');
 await qa('keys.clear();reset(true);aiWait=.85;alertTime=4;botRecovery=2.3;qa.advance(.75);primary();qa.advance(.68);lift()');
 await snap('denied',.247);
 assert(await qa('!!swat?.hit&&attack'), 'CPU swat');
 console.log('AI shots',await qa(`(()=>{
 start(false);let counts=[0,0,0],outside=0,streak=0,results=[];
 for(let i=0;i<80;i++){
 reset(false);if(i%2)me.z=3.1;
 for(let j=0;j<800&&!air&&mode==='live';j++){t+=.01;update(.01);if(j%3===0)renderPlayers(.03)}
 if(!air)throw Error('AI stuck');
 counts[points===3?0:ai.length()<3?2:1]++;
 if(i%2&&points===3)outside++;
 }return {counts,outside}})()`));
 assert(!errors.length)
 }finally{await b.close()}
})()
