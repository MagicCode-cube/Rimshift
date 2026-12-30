// One world render, then a depth-aware contact and diffuse return pass.
// The foreground hands, ball in hand and HUD are drawn afterwards.
window.baitaResponse=`
     vec3 printDaylight(vec3 rgb,float twilight){
       // A fixed photographic response. No exposure pumping when turning
       // from a billowy sky to the asphalt or staring at a white backboard.
       rgb=max(vec3(0.),rgb);
       float y=dot(rgb,vec3(.2126,.7152,.0722));
       rgb=mix(vec3(y),rgb,mix(.966,.935,twilight));
       rgb*=.898+.24*y/(y+.062);
       float peak=max(rgb.r,max(rgb.g,rgb.b));
       float excess=max(peak-.65,0.);
       float shoulder=excess/(1.+excess/.35);
       rgb*=1.-(excess-shoulder)/max(.001,peak);
       return mix(rgb,vec3(.65+shoulder),.74*(excess-shoulder)/(excess+.46));
     }
`;
window.baitaLight=function(T,renderer){
 const screen=new T.Scene(),eye=new T.OrthographicCamera(-1,1,1,-1,0,1);
 const size=new T.Vector2(),gl=renderer.getContext();
 const samples=gl.getInternalformatParameter(gl.RENDERBUFFER,gl.SRGB8_ALPHA8,gl.SAMPLES);
 const supported=samples.includes(4)&&gl.getInternalformatParameter(gl.RENDERBUFFER,gl.DEPTH_COMPONENT24,gl.SAMPLES).includes(4);
 // Retain highlights until after the multisample resolve when supported.
 // Limit bandwidth on large buffers and keep the original 8-bit path.
 const hdr=!!gl.getExtension('EXT_color_buffer_float')&&
   gl.getInternalformatParameter(gl.RENDERBUFFER,gl.RGBA16F,gl.SAMPLES).includes(4);
 const uniforms={
   toSun:{value:new T.Vector3()},twilight:{value:0},
   image:{value:null},depthImage:{value:null},pixel:{value:new T.Vector2()},
   lens:{value:new T.Vector4()}
 };
 let target,primed=0;
 const shader=new T.ShaderMaterial({
   uniforms,depthTest:false,depthWrite:false,toneMapped:false,
   vertexShader:`
     varying vec2 coord;
     void main(){coord=uv;gl_Position=vec4(position.xy,0.,1.);}
   `,
   fragmentShader:`
     varying vec2 coord;
     uniform sampler2D image,depthImage;
     uniform vec2 pixel;
     uniform vec4 lens;
     uniform vec3 toSun;
     uniform float twilight;
     ${window.baitaResponse}
     vec3 reconstruct(vec2 uv){
       float depth=texture2D(depthImage,uv).r;
       float range=lens.w/(depth*2.-1.+lens.z);
       return vec3((uv*2.-1.)*lens.xy,-1.)*range;
     }
     vec3 slope(vec2 axis,vec3 p){
       vec3 a=p-reconstruct(coord-axis),b=reconstruct(coord+axis)-p;
       return abs(a.z)<abs(b.z)?a:b;
     }
     void main(){
       vec3 color=texture2D(image,coord).rgb;
       vec3 p=reconstruct(coord);
       if(p.z > -78. && p.z < -.3){
         // Choose the shallower derivative at silhouette edges. A distant
         // facade must not darken the rim or the net in front of it.
         vec3 ax=slope(vec2(pixel.x,0.),p),ay=slope(vec2(0.,pixel.y),p);
         vec3 n=normalize(cross(ax,ay)+vec3(0.,0.,1.e-10));
         float radius=clamp(-p.z*.054,.31,1.36);
         vec2 stride=min(vec2(42.)*pixel,radius/(-2.*p.z*lens.xy));
         vec2 dir=vec2(.92388,.38268);
         float sum=0.;
         vec3 indirect=vec3(0.);
         for(int i=0;i<10;i++){
           vec2 tap=coord+dir*stride*(.094+float(i)*.094);
           vec3 offset=reconstruct(tap)-p;
           float len=length(offset);
           float incidence=max(0.,(dot(n,offset)-.009)/max(len,.001)-.115);
           float w=incidence*(1.-smoothstep(.1,1.,len/radius));
           sum+=w;
           if(i<5)indirect+=w*texture2D(image,tap).rgb;
           dir=mat2(-.73737,.67549,-.67549,-.73737)*dir;
         }
         float fade=1.-smoothstep(42.,78.,-p.z);
         color*=1.-min(.36,sum*.138)*fade;
         color+=indirect*min(color,vec3(.56))*.089*fade;
       }
       // Forward scattering depends on angle to the light and length of
       // the visible ray. The sky has its own atmospheric term.
       float west=clamp(dot(normalize(p),toSun),0.,1.);
       float path=smoothstep(3.,96.,length(p))*(1.-smoothstep(228.,350.,-p.z));
       float veil=path*pow(west,8.)*mix(.056,.093,twilight);
       color=mix(color,mix(vec3(.96,.935,.85),vec3(1.,.755,.462),twilight),veil);
       gl_FragColor=vec4(printDaylight(color,twilight),1.);
       #include <colorspace_fragment>
     }
   `
 });
 const quad=new T.Mesh(new T.PlaneGeometry(2,2),shader);
 quad.frustumCulled=false;screen.add(quad);
 function draw(scene,camera,enabled,sun,dusk){
   if(!enabled||!supported){
     if(target){
       target.dispose();target=null;
       uniforms.image.value=uniforms.depthImage.value=null
     }
     renderer.clear();renderer.render(scene,camera);return
   }
   renderer.getDrawingBufferSize(size);
   const w=Math.max(1,size.x),h=Math.max(1,size.y);
   const useHDR=hdr&&w*h<=2560*1440;
   if(!target||(target.texture.type===T.HalfFloatType)!==useHDR){
     target?.dispose();
     target=new T.WebGLRenderTarget(w,h,{
       type:useHDR?T.HalfFloatType:T.UnsignedByteType,
       colorSpace:useHDR?T.LinearSRGBColorSpace:T.SRGBColorSpace,
       samples:4,depthTexture:new T.DepthTexture(w,h,T.UnsignedIntType)
     });
     uniforms.image.value=target.texture;uniforms.depthImage.value=target.depthTexture
   }
   target.setSize(w,h);
   uniforms.pixel.value.set(1/w,1/h);
   uniforms.twilight.value=Number(dusk);
   // Derive the sun from the rotated district even during preview captures.
   uniforms.toSun.value.subVectors(sun.position,sun.target.position)
     .transformDirection(sun.parent.matrixWorld).transformDirection(camera.matrixWorldInverse);
   const proj=camera.projectionMatrix.elements;
   uniforms.lens.value.set(1/proj[0],1/proj[5],proj[10],proj[14]);
   renderer.setRenderTarget(target);renderer.clear();renderer.render(scene,camera);
   // Three uses a different shader variant for the offscreen world pass.
   // Compile out-of-view materials here, before the first turn or layup.
   const bit=renderer.shadowMap.enabled?1:2;
   if(!(primed&bit)){renderer.compile(scene,camera);primed|=bit}
   renderer.setRenderTarget(null);
   renderer.render(screen,eye)
 }
 draw.supported=supported;
 return draw
};
