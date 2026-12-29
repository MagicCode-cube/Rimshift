const {chromium}=require(process.env.PW_PATH||'playwright');
const {pathToFileURL}=require('url'),path=require('path');
(async()=>{
 const b=await chromium.launch({channel:'msedge',headless:true,args:['--enable-unsafe-swiftshader','--disable-background-networking']});
 try{
 const page=await b.newPage({viewport:{width:1366,height:768}});
 page.on('console',m=>console.log(m.text().slice(0,1000)));page.on('pageerror',console.error)
 console.log(await page.evaluate(()=>{let gl=document.createElement('canvas').getContext('webgl2');return gl?.getParameter(gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL)}));
 if(process.argv[2]==='gpu')return;
 await page.goto(pathToFileURL(path.resolve('index.html')).href);
 await require('./room-ui.cjs').profile(page,'离线球员');
 await page.waitForFunction(()=>window.ready,null,{timeout:30000});
 const shot=async n=>{await page.waitForTimeout(500);await page.screenshot({path:'shots/'+n+'.jpg',quality:92,timeout:30000})};
 await shot('menu');
 if(process.argv[2]==='menu')return;
 await page.click('#play');await require('./room-ui.cjs').solo(page);await shot('court');
 await page.mouse.down();await shot('shoot');await page.mouse.up();
 await page.waitForTimeout(1400);await shot('next')
 }finally{await b.close()}
})()
