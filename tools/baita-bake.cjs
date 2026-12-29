// Bake skylight visibility on the actual courtyard-facing surfaces. The sun
// and players still move independently. Re-run after editing the elevations.
const {chromium}=require('playwright'),fs=require('node:fs'),path=require('node:path');
process.chdir(path.join(__dirname,'..'));
(async()=>{
 const browser=await chromium.launch({channel:process.env.PW_CHANNEL||'msedge'});
 try{
   const p=await browser.newPage();
   for(const file of ['vendor/three.min','src/baita-batch','src/baita-academic','src/baita-north','src/baita-housing','src/baita-blocks']){
     await p.addScriptTag({path:file+'.js'})
   }
   p.on('console',m=>console.log(m.text()));
   const data=await p.evaluate(()=>{
     const T=THREE,root=new T.Group(),B=baitaBatches(T,root);
     window.fangzhengRelief=()=>{}; // Separate stone relief below the terrace.
     buildBaitaNorth(B,T,root);buildBaitaAcademic(B);buildBaitaHousing(T,B);buildBaitaBlocks(B);
     B.finish();
     const plots=new Map(),items=[],ranges={};
     for(const g of root.children){
       if(!/^(鹤鸣楼|家炳楼|方正楼|图书馆 ·|图书馆东 · 粉|住宅 ·|后排 ·|街巷 ·|北侧远楼)/.test(g.name))continue;
       const key=g.position.toArray().join(',');
       if(!plots.has(key))plots.set(key,[]);
       for(const o of g.children){
         if(!o.isInstancedMesh||o.geometry.type!=='BoxGeometry')continue;
         const id=g.name+'@'+key+'#'+o.count;
         const rects=ranges[id]=[];
         for(let i=0;i<o.count;i++){
           const m=new T.Matrix4();o.getMatrixAt(i,m);
           const e=m.elements,sx=Math.hypot(...e.slice(0,3)),sy=Math.hypot(...e.slice(4,7));
           const density=/^(街巷|北侧远楼)/.test(g.name)?8:19;
           const part={e,i,rects};
           // Keep even the thin metalwork as occluders.
           plots.get(key).push(part);
           if(sx*sy<.14||Math.min(sx,sy)<.066||e[14]+.5*e[10]<-6||e[10]<.01||o.material.map)continue;
           part.w=Math.max(2,Math.ceil(sx*density));part.h=Math.max(2,Math.ceil(sy*density));
           items.push(part)
         }
       }
     }
     const width=4096,pad=2;
     let x=0,y=0,line=0;
     for(const it of items.sort((a,b)=>b.h-a.h)){
       if(x+it.w+2*pad>width){y+=line;x=line=0}
       it.u=x+pad;it.v=y+pad;
       it.rects.push(it.i,it.u,it.v,it.w,it.h);
       line=Math.max(line,it.h+2*pad);x+=it.w+2*pad
     }
     const height=y+line;
     if(!items.length||height>4096)throw Error('Invalid atlas height '+height);
     console.log(items.length+' surfaces, '+width+' x '+height);
     const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;
     const ctx=canvas.getContext('2d',{alpha:false}),out=ctx.createImageData(width,height);
     out.data.fill(255);
     // Orthographic shear leaves Z in metres. Rasterize the six parallelograms
     // of each box into a directional depth buffer, then integrate sky access.
     const samples=56,scale=26;
     for(const [key,boxes] of plots){
       const faces=boxes.filter(b=>b.w);
       if(!faces.length)continue;
       const left=Math.floor(Math.min(...faces.map(f=>f.e[12]-f.w/8))-15);
       const right=Math.ceil(Math.max(...faces.map(f=>f.e[12]+f.w/8))+15);
       const W=(right-left)*scale,H=62*scale,Z=new Float32Array(W*H);
       const X=new Float64Array(8),Y=new Float64Array(8),D=new Float64Array(8);
       function face(a,b,c){
         const dx=X[b]-X[a],dy=Y[b]-Y[a],ex=X[c]-X[a],ey=Y[c]-Y[a];
         const det=dx*ey-dy*ex;
         if(det<.001)return;
         const x0=Math.max(0,Math.ceil(X[a]+Math.min(0,dx)+Math.min(0,ex)));
         const x1=Math.min(W-1,Math.floor(X[a]+Math.max(0,dx)+Math.max(0,ex)));
         const y0=Math.max(0,Math.ceil(Y[a]+Math.min(0,dy)+Math.min(0,ey)));
         const y1=Math.min(H-1,Math.floor(Y[a]+Math.max(0,dy)+Math.max(0,ey)));
         const dz=D[b]-D[a],ez=D[c]-D[a];
         for(let j=y0;j<=y1;j++){
           let s=((x0-X[a])*ey-(j-Y[a])*ex)/det,t=((j-Y[a])*dx-(x0-X[a])*dy)/det;
           for(let i=x0;i<=x1;i++,s+=ey/det,t-=dy/det){
             if(s>=0&&s<=1&&t>=0&&t<=1){
               const q=j*W+i,z=D[a]+s*dz+t*ez;
               if(z>Z[q])Z[q]=z
             }
           }
         }
       }
       for(const f of faces)f.sum=new Float32Array(f.w*f.h);
       let weight=0;
       for(let n=0;n<samples;n++){
         const a=n*2.39996323,r=Math.sqrt((n+.5)/(samples+2)),k=r/Math.sqrt(1-r*r);
         const u=k*Math.cos(a),v=k*Math.sin(a),w=.72+.48*r*Math.sin(a);
         Z.fill(-99);weight+=w;
         for(const {e} of boxes){
           for(let i=0;i<8;i++){
             const x=(i&1)-.5,y=((i>>1)&1)-.5,z=(i>>2)-.5;
             D[i]=e[14]+e[2]*x+e[6]*y+e[10]*z;
             X[i]=(e[12]-left+e[0]*x+e[4]*y+e[8]*z-D[i]*u)*scale;
             Y[i]=(e[13]+16+e[1]*x+e[5]*y+e[9]*z-D[i]*v)*scale
           }
           face(4,5,6);face(0,2,1);face(1,3,5);face(0,4,2);face(2,6,3);face(0,1,4)
         }
         for(const f of faces){
           const e=f.e;
           for(let j=0;j<f.h;j++){
             const t=(j+.5)/f.h-.5;
             let z=e[14]+.5*(e[10]-e[2])+e[6]*t;
             let sx=e[12]-left+.5*(e[8]-e[0])+e[4]*t,sy=e[13]+16+.5*(e[9]-e[1])+e[5]*t;
             const dz=e[2]/f.w,dx=e[0]/f.w,dy=e[1]/f.w;
             for(let i=0;i<f.w;i++,sx+=dx,sy+=dy,z+=dz){
               const h=z+.5*dz;
               const ix=Math.round((sx+.5*dx-u*h)*scale),iy=Math.round((sy+.5*dy-v*h)*scale);
               if(ix<0||ix>=W||iy<0||iy>=H||Z[iy*W+ix]<h+.027)f.sum[j*f.w+i]+=w
             }
           }
         }
       }
       for(const f of faces)for(let j=-pad;j<f.h+pad;j++)for(let i=-pad;i<f.w+pad;i++){
         const off=((f.v+j)*width+f.u+i)*4;
         const idx=Math.max(0,Math.min(f.h-1,j))*f.w+Math.max(0,Math.min(f.w-1,i));
         out.data[off]=out.data[off+1]=out.data[off+2]=Math.round(255*f.sum[idx]/weight)
       }
     }
     ctx.putImageData(out,0,0);
     return {width,height,ranges,url:canvas.toDataURL('image/webp',.925)}
   });
   const js='// Generated by node tools/baita-bake.cjs\nwindow.baitaSkylight='+JSON.stringify(data)+';\n';
   fs.writeFileSync('src/baita-skylight.js',js);
   console.log(Math.round(js.length/1024)+' KiB of offline lighting')
 }finally{await browser.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
