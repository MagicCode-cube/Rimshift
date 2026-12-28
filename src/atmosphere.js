// The cloud atlas contains only the upper hemisphere. Fixed sunset, no clock.
// Stored as display RGB since the atmosphere and sea both use a painted ramp.
window.buildAtmosphere=function(scene,mesh){
 const T=THREE;
 const clouds=new T.Texture(),image=new Image(),time={value:0},wind={value:0};
 clouds.wrapS=T.RepeatWrapping;
 image.src=window.coastClouds;
 const ready=image.decode().then(()=>{clouds.image=image;clouds.needsUpdate=true});
 const sampleSky=`
   uniform sampler2D clouds;
   uniform float wind;
   const vec3 sun=vec3(.29156,.18305,-.93883);
   vec3 hemisphere(vec3 ray){
     float az=atan(ray.x,-ray.z)*.15915494+.5;
     float el=asin(clamp(ray.y,0.,1.))*.63661977;
     // Keep the solar halo registered to the directional light.
     az+=wind*el*(1.-el);
     // Avoid sampling the coarsest mip where atan wraps behind the court.
     vec2 st=vec2(az,max(.0002,el)),dx=dFdx(st),dy=dFdy(st);
     dx.x-=floor(dx.x+.5);dy.x-=floor(dy.x+.5);
     return textureGrad(clouds,st,dx,dy).rgb;
   }`;
 const sky=mesh(new T.SphereGeometry(195,64,32),new T.ShaderMaterial({
   side:T.BackSide,depthWrite:false,uniforms:{clouds:{value:clouds},wind},
   vertexShader:`varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
   fragmentShader:`varying vec3 v;
   `+sampleSky+`
   void main(){
     vec3 r=normalize(v);
     float sep=distance(r,sun);
     vec3 c=hemisphere(r);
     c+=vec3(.23,.18,.091)*exp(-sep*10.)+vec3(.24,.17,.073)*exp(-sep*22.);
     // Glaze very thin sunbeams into the air, not the HUD or actors.
     float a=atan(r.x-sun.x,r.y-sun.y);
     float beam=pow(.5+.5*sin(a*22.+sin(a*5.)*3.),4.)+pow(.5+.5*cos(a*8.+.7),8.);
     c+=vec3(1.,.75,.41)*.036*beam*exp(-sep*2.9)*smoothstep(.06,.19,sep);
     float edge=max(.0012,fwidth(sep));
     c=mix(c,vec3(1.,.997,.855),1.-smoothstep(.062-edge,.062+edge,sep));
     gl_FragColor=vec4(c,1.);
   }`
 }),0,0,0,scene);
 sky.name='Sunset Bay / sky';sky.renderOrder=3;
 // Tileable capillary waves. Pack two slopes and crest height once, then
 // sample with mip filtering so distant highlights stay steady on a dash.
 const dim=256,data=new Uint8Array(dim*dim*4);
 const waves=[[1,4,1],[4,3,.7],[-2,7,.6],[5,11,.48],[-4,13,.4],[9,17,.35],
  [-11,21,.29],[7,32,.21],[21,47,.15],[-25,39,.14],[12,64,.125],[-38,73,.09]];
 const table=Float32Array.from({length:dim},(_,i)=>Math.sin(i*2*Math.PI/dim));
 for(let y=0;y<dim;y++)for(let x=0;x<dim;x++){
   let u=0,v=0,h=0;
   for(let j=0;j<waves.length;j++){
     const [a,b,w]=waves[j],i=(x*a+y*b+j*57)&255;
     u+=table[i]*w*a/b;v+=table[i]*w;h+=table[(i+64)&255]*w;
   }
   const i=(y*dim+x)*4;
   data[i]=128+u*44;data[i+1]=Math.min(255,Math.max(0,128+v*34));
   data[i+2]=Math.min(255,Math.max(0,128+h*34));data[i+3]=255;
 }
 const swell=new T.DataTexture(data,dim,dim);
 swell.wrapT=swell.wrapS=T.RepeatWrapping;swell.generateMipmaps=true;
 swell.minFilter=T.LinearMipmapLinearFilter;swell.magFilter=T.LinearFilter;swell.anisotropy=4;swell.needsUpdate=true;
 const sea=mesh(new T.PlaneGeometry(305,305,96,96),new T.ShaderMaterial({
   uniforms:{time,wind,clouds:{value:clouds},swell:{value:swell}},
   vertexShader:`
    varying vec3 v;uniform float time;
    void main(){
      v=(modelMatrix*vec4(position,1.)).xyz;
      v.y+=.043*sin(v.z*.72+v.x*.39+time*.93)+.021*cos(v.x*1.35-v.z*.57+time*1.2);
      gl_Position=projectionMatrix*viewMatrix*vec4(v,1.);
    }`,
   fragmentShader:`
    varying vec3 v;uniform float time;uniform sampler2D swell;
    `+sampleSky+`
    void main(){
      vec3 V=normalize(cameraPosition-v);
      vec2 q=v.xz;
      vec3 a=texture2D(swell,q/vec2(16.1,14.4)+vec2(.007,-.022)*time).rgb-.5;
      vec3 b=texture2D(swell,(q+vec2(a.z,a.x)*.46)/vec2(7.5,6.45)+vec2(-.008,.036)*time).rgb-.5;
      vec3 c=texture2D(swell,q/vec2(3.1,3.8)-vec2(.025,.056)*time).rgb-.5;
      vec2 tilt=a.xy*.57+b.xy*.46+c.xy*.32;
      vec3 n=normalize(vec3(tilt.x,1.,tilt.y));
      vec3 R=reflect(-V,n);
      vec3 W=normalize(vec3(R.x,max(.028,abs(R.y)),R.z));
      vec3 ref=hemisphere(W);
      float fresnel=pow(1.-clamp(dot(n,V),0.,1.),4.);
      float west=clamp(dot(normalize(R.xz),normalize(sun.xz)),0.,1.);
      float shade=smoothstep(.15,.83,V.y);
      vec3 body=mix(vec3(.113,.397,.607),vec3(.039,.33,.447),shade);
      body+=vec3(.064,.151,.148)*(a.z+b.z*.7);
      float reflection=.165+.33*fresnel+.13*pow(west,8.);
      vec3 water=mix(body,ref,reflection);
      float path=pow(west,65.);
      float spec=pow(max(0.,dot(R,sun)),260.);
      water+=vec3(.95,.46,.165)*(.31*path+spec*.56);
      // Broken bands of gold, broadening towards the camera.
      float sparkle=smoothstep(.38,.67,spec);
      water=mix(water,vec3(1.,.992,.831),sparkle*.98);
      water+=vec3(.39,.46,.46)*smoothstep(.31,.43,a.z*.7+b.z*.35+c.z*.2);
      water=mix(water,vec3(.86,.64,.687),.50*smoothstep(33.,132.,distance(cameraPosition,v)));
      gl_FragColor=vec4(water,1.);
    }`
 }),0,-1.9,0,scene);
 sea.name='Sunset Bay / swell';sea.rotation.x=-Math.PI*.5;sea.renderOrder=2;
 return {sky,ready,update(t){time.value=t;wind.value=Math.sin(t*.026)*.067}};
};
