// Bake original alpha-cut branch sprays and repeatable field materials.
// Only WebP decoding is needed at runtime, including when opened from file://.
const {chromium}=require('playwright'),fs=require('node:fs'),path=require('node:path');
process.chdir(path.join(__dirname,'..'));
(async()=>{
 const browser=await chromium.launch({channel:'msedge',args:['--disable-background-networking']});
 try{
   const page=await browser.newPage();
   const assets=await page.evaluate(()=>{
     let seed=843;
     const rand=(a=0,b=1)=>a+(b-a)*((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
     const {sin,cos,PI:pi}=Math;
     const canvas=document.createElement('canvas'),c=canvas.getContext('2d',{willReadFrequently:true});
     canvas.width=canvas.height=2048;
     function line(x,y,u,v,col,w){
       c.beginPath();c.moveTo(x,y);c.lineTo(u,v);c.strokeStyle=col;c.lineWidth=w;c.stroke()
     }
     function oval(x,y,w,h,a,col){
       c.fillStyle=col;c.beginPath();c.ellipse(x,y,w,h,a,0,2*pi);c.fill()
     }
     function leaf(x,y,a,s,b){
       c.save();c.translate(x,y);c.rotate(a);c.scale(s,s*.91);
       c.fillStyle='hsl('+rand(66,92)+' 58% '+b+'%)';
       c.beginPath();c.moveTo(0,0);c.bezierCurveTo(.12,-.36,.63,-.27,1,0);
       c.bezierCurveTo(.59,.145,.2,.39,0,0);c.fill();
       c.fillStyle='#15371850';c.beginPath();c.moveTo(0,0);c.lineTo(1,0);
       c.bezierCurveTo(.59,.145,.2,.39,0,0);c.fill();
       line(0,0,.79,0,'#e1f99194',.021);c.restore()
     }
     // Tangential whorls on real secondary stems. Open space between
     // clusters gives the canopy a broken edge even at grazing angles.
     function branch(x,y,a,length,l,blossom){
       const u=x+cos(a)*length,v=y+sin(a)*length;
       line(x,y,u,v,'#655031',l*3.1+1.6);
       if(l>0){
         branch(u,v,a+rand(-.48,.28),length*.73,l-1,blossom);
         for(let s of [-1,1])branch(x+(u-x)*.67,y+(v-y)*.67,a+s*rand(.52,1.37),length*.72,l-1,blossom)
       }else{
         for(let i=0;i<18;i++){
           const t=rand(.05,1),k=rand(-1.86,1.86);
           leaf(x+(u-x)*t+rand(-15,15),y+(v-y)*t+rand(-17,17),a+k,rand(26,67),rand(32,64)+t*8)
         }
         if(blossom)for(let j=0;j<13;j++){
           const a=rand(-pi,pi),x=u+rand(-59,59),y=v+rand(-43,43);
           const b=rand(7.7,16);
           for(let k=0;k<5;k++)oval(x+b*.56*cos(a+k*1.257),y+b*.56*sin(a+k*1.257),b*.67,b*.46,a+k*1.257,'hsl(46 92% '+rand(82,100)+'%)');
           oval(x,y,b*.27,b*.27,0,'#ffc64b')
         }
       }
     }
     for(let i=0;i<2;i++){
       c.save();c.translate(1024*i,0);c.beginPath();c.rect(8,8,1008,1008);c.clip();
       for(let j=0;j<9;j++)branch(511,569,-pi*.5+j*2.399,rand(127,166),3,i===1);
       c.restore()
     }
     c.save();c.translate(0,1024);c.beginPath();c.rect(8,8,1008,1008);c.clip();
     line(512,47,512,1015,'#604435',17);
     for(let j=0;j<155;j++){
       const t=rand(.04,.97),s=j%2?1:-1,y=45+t*862,w=(47+t*443)*rand(.36,1),end=y+rand(.02,.24)*w;
       const col=rand(25,41)+(1-t)*9;
       line(512,y,512+w*s,end,'#224c36',6);
       for(let k=0;k<33;k++){
         const a=k/33,u=512+s*w*a,v=y+(end-y)*a+sin(a*pi)*w*.12,d=rand(13,50)*(1+t*.67);
         const b=rand(-.75,1.07);
         for(let i=0;i<15;i++){
           const m=i/15,n=(i%2?-1:1)*rand(.13,.5),q=m*d;
           line(u+s*q,v+q*b,u+s*q+d*.34*s,v+q*b+n*d,'hsl('+rand(102,140)+' 35% '+(col+m*10)+'%)',rand(2,6))
         }
       }
     }
     c.restore();c.save();c.translate(1024,1024);
     for(let j=0;j<980;j++){
       const x=rand(18,1006),y=rand(910,1016),w=rand(3,14),h=rand(210,925),l=x+rand(-111,129);
       c.beginPath();c.moveTo(x-w,y);c.quadraticCurveTo(x,y-h*.74,l,y-h);c.quadraticCurveTo(x+w*2.2,y-h*.67,x+w,y);
       const g=c.createLinearGradient(0,y-h,0,y);g.addColorStop(0,'hsl('+rand(61,90)+' 69% '+rand(41,76)+'%)');g.addColorStop(1,'#335418');
       c.fillStyle=g;c.fill()
     }
     c.restore();
     const leaves=canvas.toDataURL('image/webp',.94);
     // A 3 x 3 tiled material atlas. Brightness is multiplied with baked
     // illumination, preserving the direction of the morning sun.
     const dim=512;canvas.width=canvas.height=dim*3;
     for(let k=0;k<9;k++){
       c.save();c.translate(k%3*dim,Math.floor(k/3)*dim);c.beginPath();c.rect(0,0,dim,dim);c.clip();
       c.fillStyle='#ccc';c.fillRect(0,0,dim,dim);
       if(k===0){
         for(let i=0;i<2800;i++){
           const x=rand(-64,515),y=rand(0,512),r=rand(.5,3);
           c.beginPath();c.moveTo(x,y);c.bezierCurveTo(x+66,y+r*2,x+74,y-r*3,x+rand(89,244),y+r);
           c.strokeStyle=i%4?'#69331436':'#fffceda8';c.lineWidth=rand(.48,2.4);c.stroke()
         }
         for(let i=0;i<19;i++){
           const x=rand(0,512),y=rand(0,512);
           for(let j=4;j>0;j--)oval(x,y,j*6.2,j*1.53,.014,j%2?'#4925109a':'#feddbc55')
         }
       }else if(k===1||k===3){
         const stone=k===3;
         for(let j=-1;j<12;j++){
           const y=j*46,w=stone?88:69;
           for(let i=-1;i<9;i++){
             const x=i*w+(j%2)*w*.5;
             c.fillStyle=stone?'hsl(40 14% '+rand(58,85)+'%)':'#eee7c732';c.fillRect(x+2,y+2,w-4,42);
             if(stone){
               line(x,y,x+w,y,'#67584a',3);line(x,y,x,y+46,'#67584a',3);
               line(x+3,y+3,x+w-2,y+3,'#ffffffaa',3)
             }
           }
         }
         for(let j=0;j<9000;j++)oval(rand(0,512),rand(0,512),rand(.4,4.2),rand(.5,3),0,j%3?'#5e3d241c':'#fffffa33')
       }else if(k===2){
         for(let j=-1;j<9;j++)for(let i=-1;i<14;i++){
           const x=i*42.667+(j%2)*21.333,y=j*64;
           const g=c.createLinearGradient(x,0,x+43,0);
           g.addColorStop(0,'#885849');g.addColorStop(.2,'#efe5c7');g.addColorStop(.84,'#c9b8af');g.addColorStop(1,'#857265');
           c.fillStyle=g;c.strokeStyle='#79563d';c.lineWidth=2.4;
           c.beginPath();c.roundRect(x,y,43,78,[0,0,11,11]);c.fill();c.stroke();
           line(x+8,y+73,x+35,y+73,'#ffe6c3',2)
         }
       }else if(k===4){
         for(let i=0;i<185;i++){
           const x=rand(-80,528),y=rand(-85,528),w=rand(17,117),h=rand(37,189);
           c.fillStyle='hsl(211 8% '+rand(55,94)+'% / 49%)';
           c.beginPath();c.moveTo(x,y);c.lineTo(x+w,y-21);c.lineTo(x+w*.87,y+h*.68);c.lineTo(x+w*.6,y+h);c.lineTo(x,y+h+16);c.closePath();c.fill();
           line(x,y,x+w,y-21,'#eee8cd9e',2);line(x,y,x,y+h,'#28243352',1.8)
         }
       }else{
         for(let i=0;i<36000;i++){
           const x=rand(0,512),y=rand(0,512);
           line(x,y,x+rand(-2,3),y+rand(2,14),i%2?'#4341325a':'#ffffdd88',rand(.36,1.9))
         }
       }
       const img=c.getImageData(k%3*dim,Math.floor(k/3)*dim,dim,dim),d=img.data;
       for(let i=0;i<d.length;i+=4){
         const j=i>>2,u=j%dim,v=j>>9;
         const n=rand(-16,16)+sin(u*.064+sin(v*.073))*3.6+cos(v*.025+u*.012)*6+sin(u*.41+v*.39)*4;
         d[i]+=n;d[i+1]+=n;d[i+2]+=n
       }
       c.putImageData(img,k%3*dim,Math.floor(k/3)*dim);c.restore()
     }
     return {leaves,surface:canvas.toDataURL('image/webp',.93)}
   });
   fs.writeFileSync('src/vale-atlas.js','// Generated by node tools/bake-vale.cjs\nwindow.valeAtlas='+JSON.stringify(assets)+';\n');
   console.log('Leaf sprays',assets.leaves.length,'Surface atlas',assets.surface.length)
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
