const {chromium}=require(process.env.PW_PATH||'playwright'),fs=require('fs'),assert=require('node:assert/strict');
const path=require('path'),url=require('url');
process.chdir(path.join(__dirname,'..'));
(async()=>{
 const b=await chromium.launch({channel:'msedge',headless:true,args:['--enable-unsafe-swiftshader','--disable-background-networking']});
 try{
 const page=await b.newPage({viewport:{width:1440,height:900}});
 if(process.argv[2]==='baita')await page.addInitScript(()=>localStorage.setItem('rimshift.court','baita'));
 const errors=[];page.on('pageerror',e=>errors.push(String(e)));
 await page.route('**/game.js',route=>route.fulfill({contentType:'text/javascript',body:fs.readFileSync('src/game.js','utf8').replaceAll('\r','').replace('requestAnimationFrame(frame);\n});\n})();',`window.qa={run(s){return eval(s)},advance(s){while(s>.000001){let n=Math.min(s,.016);t+=n;update(n/2);update(n/2);renderPlayers(n);trail?.update({dt:n,t,me,ai,ball:ball.position,air,attack,training,dash,aiDash,speed:vel.length(),goal});ink.draw(n,projected.copy(hoop).project(camera),vel.length());s-=n}frame(last)}};frame(0);});})();`).replaceAll('requestAnimationFrame(frame)','void 0')}));
 await page.goto(url.pathToFileURL(path.resolve('index.html')).href);
 await require('./room-ui.cjs').profile(page,'离线球员');
 const qa=s=>page.evaluate(s=>window.qa.run(s),s);
 const snap=async(name,n)=>{await qa('qa.advance('+n+')');if(!process.env.NO_SHOTS)await page.screenshot({path:'shots/'+(process.argv[2]==='baita'?'baita-':'')+name+'.jpg',quality:94})};
 if(process.argv[2]==='baita'){
   assert.deepEqual(await qa('[coast.id,out(V(7.49,0,12.42)),out(V(-7.51,0,2)),out(V(7.51,0,2)),out(V(0,0,-1.58)),out(V(0,0,12.43))]'),['baita',false,true,true,true,true]);
   assert.deepEqual(await qa(`[[0,3.35,0,0,-6,0],[.236,3.24,0,0,-5,0],[.64,3.3,-.13,0,0,-8],[0,.15,0,0,-4,0]].map(([x,y,z,u,v,w])=>gear.step(V(x,y,z),V(u,v,w),.066))`),['goal','rim','board','floor']);
 }
 await page.click('#play');await require('./room-ui.cjs').solo(page);if(process.argv[2]==='baita')await require('./room-ui.cjs').half(page,15);await qa('if(!attack)reset(true,true)');await snap('start',.6);
 await page.mouse.down();await snap('aim',.68);await page.mouse.up();await snap('follow',.19);await snap('basket',1.18);
 console.log('shot',await qa('[mode,attack,score,shotQuality]'));
 await qa('reset(false);aiFake=false;aiWait=1.61');await snap('defense',1.96);
 await page.keyboard.press('Shift');await snap('parry',.06);console.log('parry',await qa('[mode,stops,dist()]'));
 await qa('reset(true);beat=0;skill()');await snap('rush',.21);
 await qa("start(true);keys.add('KeyW');qa.advance(.8);primary();keys.clear();lift()");await snap('layup',.4);
 await snap('finish',.8);console.log('layup',await qa('[mode,score,shotQuality,me.length()]'));
 await qa('start(true);qa.advance(.4);primary();qa.advance(.68);lift()');await snap('perfect',1.52);
 const clearance=await qa(`(()=>{
 let worst={gap:1};const v=V();for(const fov of [55,72,95])
 for(const range of [1.32,2.1,4,7.11,9])for(const duration of [.36,.68,1]){
 pref.fov=fov;start(true);me.z=range;pitch=Math.atan2(1.33,range);primary();qa.advance(duration);lift();
 for(let k=0;k<14;k++){
 update(1/240);renderPlayers(1/240);hands.root.updateMatrixWorld();
 const center=camera.worldToLocal(ball.position.clone());
 for(const mesh of hands.root.children){
 for(let i=0;i<mesh.geometry.attributes.position.count;i+=2){
 mesh.getVertexPosition(i,v);v.applyMatrix4(mesh.matrixWorld);const gap=v.distanceTo(center)-.12;
 if(gap<worst.gap)worst={gap,k,range,duration,fov,part:hands.root.children.indexOf(mesh)}
 }
 }
 }
 }pref.fov=72;return worst})()`);console.log('release clearance',clearance);assert(clearance.gap>=0);
 const results=await qa(`(()=>{
 let stats=[],min=99;
 for(let i=0;i<4;i++){
 start(false,[0,9,16,27][i]);
 for(let f=0;f<3500&&screen==='game';f++){
 if(mode==='live'&&attack){if(charge<0&&clock<11.45){if(alertTime>0&&clock>11.32&&!cool&&!back)brake();if(!back)primary()}if(charge>=.67)lift()}
 if(mode==='live'&&!attack&&aiDash>.05&&dist()<2.3&&i!==1)skill();
 for(let j=0;j<6;j++){t+=1/120;update(1/120);min=Math.min(min,dist())}
 renderPlayers(.05)
 }
 stats.push([screen,score,made,attempts,stops])}
 return {stats,min}})()`);
 console.log(JSON.stringify(results),errors);assert(!errors.length);assert(results.stats.every(s=>s[0]==='done'));assert(results.min>1.17);
 }finally{await b.close()}
})()
