const {chromium}=require(process.env.PW_PATH||'playwright'),path=require('path'),url=require('url');
(async()=>{
 const b=await chromium.launch({channel:'msedge',headless:true,args:['--enable-unsafe-swiftshader','--disable-background-networking']});
 try{
 const page=await b.newPage({viewport:{width:1600,height:900}});
 if(['vale','baita'].includes(process.argv[2]))await page.addInitScript(id=>localStorage.setItem('rimshift.court',id),process.argv[2]);
 page.on('pageerror',console.error);
 await page.goto(url.pathToFileURL(path.resolve('index.html')).href);
 await require('./room-ui.cjs').profile(page,'离线球员');
 await page.waitForFunction(()=>window.ready);
 await page.screenshot({path:'shots/menu.jpg',quality:94});
 await page.click('#menu .comfort');await page.click('#prefTab2');await page.click('#steady');
 await page.screenshot({path:'shots/settings.jpg',quality:94});await page.click('#apply');
 await page.reload();await page.waitForFunction(()=>window.ready);
 if(await page.inputValue('#pref-sway')!=='0'||await page.inputValue('#pref-fov')!=='75')throw Error('prefs not saved');
 await page.click('#menu .comfort');await page.click('#prefTab2');await page.click('#default');await page.click('#apply');
 await page.click('#help');await page.screenshot({path:'shots/help.jpg',quality:90});await page.click('#resume');
 await page.click('#practice');await page.waitForTimeout(500);
 const result=await page.evaluate(async()=>{
 let samples={},stage='run',last=performance.now(),time=0;
 function key(type,code){dispatchEvent(new KeyboardEvent(type,{code}))}
 key('keydown','KeyW');
 const sleep=n=>new Promise(r=>setTimeout(r,n));
 const draw=ts=>{(samples[stage]??=[]).push(ts-last);last=ts;if(stage!=='stop')requestAnimationFrame(draw)};
 requestAnimationFrame(draw);await sleep(330);key('keyup','KeyW');stage='dash';key('keydown','ShiftLeft');await sleep(500);
 stage='aim';key('keydown','Space');await sleep(683);key('keyup','Space');stage='flight';await sleep(1050);
 stage='splash';await sleep(1000);stage='idle';await sleep(1500);stage='dash2';key('keyup','ShiftLeft');key('keydown','ShiftRight');await sleep(550);stage='stop';
 for(let [k,d] of Object.entries(samples)){d=d.filter(v=>v>0).sort((a,b)=>a-b);samples[k]={frames:d.length,avg:Math.round(d.reduce((a,b)=>a+b)/d.length*10)/10,max:d.at(-1),p95:d[Math.floor(d.length*.95)]}}
 return [samples,document.querySelector('#you').textContent,document.querySelector('#cpu').textContent]
 });console.log(result);
 await page.keyboard.press('Escape');await page.waitForTimeout(140);console.log('pause',await page.locator('#heading').innerText());
 await page.click('#settings .comfort',{timeout:3000});await page.click('#prefTab2');await page.click('#steady');await page.click('#apply');await page.click('#resume');await page.waitForTimeout(300);
 console.log('resumed',await page.isVisible('#hud'));
 }finally{await b.close()}
})()
