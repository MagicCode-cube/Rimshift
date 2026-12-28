// Bake a sunlit cumulus layer from a 3D density field. Mount from file://
// with a data URL so the game never needs a local asset server.
// Usage: node tools/bake-sky.cjs [width, default 6144] [seed, default 559].
const {chromium}=require('playwright'),fs=require('node:fs'),path=require('node:path');
process.chdir(path.join(__dirname,'..'));
const width=+(process.argv[2]||6144),height=Math.round(width/4),seed=+(process.argv[3]||559);
// Append "day" for Clover Vale. Both skies use the same volume integrator.
const day=process.argv[4]==='day';
const shader=`#version 300 es
${day?'#define DAYLIGHT':''}
precision highp float;
precision highp sampler3D;
uniform sampler3D field;
uniform vec2 size;
uniform float edge;
out vec4 outColor;
const float pi=3.14159265;
#ifdef DAYLIGHT
const vec3 light=normalize(vec3(-.72,.87,.38));
#else
const vec3 light=vec3(.29156,.18305,-.93883);
#endif
float noise(vec3 p){return textureLod(field,p/128.,0.).r;}
float soft(float x){return smoothstep(0.,1.,x);}
float mist(vec3 p){
 float s=0.,w=.52;
 for(int k=0;k<6;k++){s+=w*noise(p);p*=2.1;p+=vec3(.24,7.3,1.51);w*=.492;}
 return s;
}
float puff(vec3 p,bool cheap){
#ifdef DAYLIGHT
 p.y=1.1+(p.y-1.1)*.70;
 p.xz*=.87;
#endif
 // Sparse sheets and taller banks. Open a sight line immediately over the rim.
 float height=p.y-1.10;
 vec3 q=p*vec3(.62,1.25,.79);
 float cloud=noise(q*vec3(.69,.2,.79)+vec3(3.21,6.12,4.21));
 float bank=noise(q*vec3(1.37,.38,1.74)+vec3(11.3,.14,.42));
 float top=.6*cloud+.51*bank;
 float base=smoothstep(-.115,.08,height+.16*(cloud-.5));
 float room=.81*(top-.429)-max(0.,height)*.265;
 if(base==0.||room<-.16)return 0.;
 vec3 k=p*vec3(1.95,2.02,2.05)+vec3(1.2,0.,.71);
 float g=.58*noise(k)+.3*noise(k*2.39+41.3)+.12*noise(k*5.81+1.);
 float d=room+(g-.59)*.675;
 if(d<-.095)return 0.;
 if(!cheap){
   float erosion=abs(.54-noise(k*8.02+11.2))+.47*abs(.57-noise(k*20.8+17.))+.23*noise(k*47.7);
   d-=.13*erosion;
 }else d-=.055;
 return base*smoothstep(-.018,.183,d);
}
vec3 sky(vec3 r,float sep){
 float h=max(0.,r.y);
#ifdef DAYLIGHT
 vec3 c=mix(vec3(.94,.988,.951),vec3(.50,.848,.977),smoothstep(.0,.30,h));
 c=mix(c,vec3(.108,.613,.929),smoothstep(.16,.59,h));
 c=mix(c,vec3(.038,.328,.766),smoothstep(.44,1.,h));
 return c+vec3(.64,.46,.21)*exp(-sep*3.1);
#else
 float west=clamp(.5-.5*r.z,0.,1.);
 vec3 c=mix(vec3(.99,.74,.57),vec3(1.,.51,.445),smoothstep(.0,.215,h));
 c=mix(c,vec3(.54,.476,.75),smoothstep(.14,.465,h));
 c=mix(c,vec3(.25,.414,.744),smoothstep(.38,.78,h));
 c=mix(c,vec3(.058,.209,.536),smoothstep(.71,1.,h));
 c=mix(c,vec3(.246,.415,.726),.24*(1.-west));
 vec3 p=r*3.86/(.16+h);
 p.y*=5.;p.xz*=vec2(1.,2.8);
 p.y+=1.75*noise(.54*p);
 float veil=mist(p);
 c=mix(c,vec3(1.,.697,.595),smoothstep(.55,.87,veil)*smoothstep(.02,.24,h)*.48);
 c+=vec3(.21,.173,.082)*exp(-sep*2.95)+vec3(.32,.33,.13)*exp(-sep*6.);
 return c;
#endif
}
void main(){
 vec2 uv=vec2(gl_FragCoord.x,edge-gl_FragCoord.y)/size;
 float a=(uv.x-.5)*2.*pi,b=(1.-uv.y)*.5*pi;
 vec3 rd=vec3(sin(a)*cos(b),sin(b),-cos(a)*cos(b));
 float sep=distance(rd,light);
 vec3 air=sky(rd,sep);
 // Integrate opacity and sunlight along a view ray. Shorter secondary
 // rays measure self-shadowing and warm silver linings inside the layer.
 float y=max(.001,rd.y);
 float start=.945/y,stop=min(21.,3.23/y);
 float stride=max(.017,(stop-start)/112.);
 float jitter=.36+.27*fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
 float t=start+jitter*stride;
 vec4 layer=vec4(0.);
 float glow=exp(-sep*2.7);
 for(int j=0;j<112;j++){
   if(t>stop||layer.a>.996)break;
   vec3 p=t*rd;
   float d=puff(p,false);
   if(d>.001){
     float shade=0.,k=.058;
     for(int i=0;i<8;i++){
       shade+=puff(p+light*k,true)*k*.62;k*=1.68;
     }
     float scatter=exp(-shade*2.65);
     float sun=exp(-shade*8.15);
     float up=smoothstep(1.06,2.24,p.y);
     float occlusion=clamp(.5+d*.58-.6*up,0.,1.);
     // Art-directed warm/cool cel ramps keep the backboard legible.
#ifdef DAYLIGHT
     vec3 shadow=mix(vec3(.70,.837,.95),vec3(.405,.654,.892),smoothstep(.17,.8,y));
     vec3 col=mix(shadow,vec3(1.,.992,.92),.66*scatter+.24*up+.15*(1.-occlusion));
     col=mix(col,vec3(1.05,1.04,.996),smoothstep(.12,.98,sun)*.81);
#else
     vec3 shadow=mix(vec3(.68,.48,.626),vec3(.28,.296,.57),smoothstep(.14,.79,y));
     shadow+=vec3(.21,.12,.158)*(1.-occlusion);
     vec3 col=mix(shadow,vec3(1.,.586,.471),.62*scatter+.2*up);
     col=mix(col,vec3(1.05,.806,.564),smoothstep(.14,.935,sun)*.97);
#endif
     col+=vec3(.26,.26,.168)*glow*(.21+scatter);
     col+=vec3(.12,.085,.075)*sun*(1.-d)*(.8+glow*1.1);
     float haze=1.-exp(-.022*t);
     col=mix(col,air,haze);
     float opacity=(1.-layer.a)*(1.-exp(-d*stride*18.6));
     layer+=vec4(col,1.)*opacity;
   }
   t+=stride;
 }
 vec3 rgb=air*(1.-layer.a)+layer.rgb;
 float window=smoothstep(.086,.202,sep);
 rgb=mix(air,rgb,window*smoothstep(.026,.111,y));
 outColor=vec4(rgb,1.);
}`;
(async()=>{
 const b=await chromium.launch({channel:process.env.PW_CHANNEL||'msedge',args:['--enable-unsafe-swiftshader','--disable-background-networking']});
 try{
   const page=await b.newPage();
   const data=await page.evaluate(({shader,width,height,seed})=>{
     const image=document.createElement('canvas'),canvas=document.createElement('canvas');
     image.width=width;image.height=height;
     const dst=image.getContext('2d',{alpha:false});
     const rows=canvas.height=48;canvas.width=width;
     const gl=canvas.getContext('webgl2',{alpha:false,antialias:false,preserveDrawingBuffer:true});
     const pass=gl.createProgram();
     function attach(type,source){
       const s=gl.createShader(type);
       gl.shaderSource(s,source);gl.compileShader(s);
       if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw Error(gl.getShaderInfoLog(s));
       gl.attachShader(pass,s);
     }
     attach(gl.VERTEX_SHADER,'#version 300 es\nvoid main(){gl_Position=vec4((gl_VertexID==1?3.:-1.),(gl_VertexID==2?3.:-1.),0.,1.);}');
     attach(gl.FRAGMENT_SHADER,shader);
     gl.linkProgram(pass);gl.useProgram(pass);
     if(!gl.getProgramParameter(pass,gl.LINK_STATUS))throw Error(gl.getProgramInfoLog(pass));
     const values=new Uint8Array(128**3);
     for(let i=0;i<values.length;i++)values[i]=(seed=Math.imul(seed,1664525)+1013904223>>>0)>>>24;
     const tex=gl.createTexture(),D=gl.TEXTURE_3D;
     gl.bindTexture(D,tex);gl.texParameteri(D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
     gl.texImage3D(D,0,gl.R8,128,128,128,0,gl.RED,gl.UNSIGNED_BYTE,values);
     gl.uniform2f(gl.getUniformLocation(pass,'size'),width,height);
     const edge=gl.getUniformLocation(pass,'edge');
     for(let y=0;y<height;y+=rows){
       gl.uniform1f(edge,y+rows);
       gl.drawArrays(gl.TRIANGLES,0,3);
       dst.drawImage(canvas,0,y);
       if(gl.getError()||gl.isContextLost())throw Error('GPU bake interrupted at row '+y);
     }
     return {preview:image.toDataURL('image/jpeg',.965),url:image.toDataURL('image/webp',.966)};
   },{shader,width,height,seed});
   fs.mkdirSync('shots',{recursive:true});
   fs.writeFileSync('shots/'+(day?'day-':'sky-')+width+'.jpg',Buffer.from(data.preview.split(',')[1],'base64'));
   if(width>=4096)fs.writeFileSync(day?'src/day-bank.js':'src/cloud-bank.js','// Generated by node tools/bake-sky.cjs '+width+' '+seed+(day?' day\nwindow.valeClouds=':'\nwindow.coastClouds=')+JSON.stringify(data.url)+';\n');
   console.log(width,height,'seed',seed,data.url.length,'bytes');
 }finally{await b.close()}
})().catch(err=>{console.error(err);process.exitCode=1});
