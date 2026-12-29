// One world render, then a depth-aware contact and diffuse return pass.
// The foreground hands, ball in hand and HUD are drawn afterwards.
window.baitaLight=function(T,renderer){
 const screen=new T.Scene(),eye=new T.OrthographicCamera(-1,1,1,-1,0,1);
 const size=new T.Vector2(),gl=renderer.getContext();
 const samples=gl.getInternalformatParameter(gl.RENDERBUFFER,gl.SRGB8_ALPHA8,gl.SAMPLES);
 const supported=samples.includes(4)&&gl.getInternalformatParameter(gl.RENDERBUFFER,gl.DEPTH_COMPONENT24,gl.SAMPLES).includes(4);
 const uniforms={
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
       gl_FragColor=vec4(color,1.);
       #include <colorspace_fragment>
     }
   `
 });
 const quad=new T.Mesh(new T.PlaneGeometry(2,2),shader);
 quad.frustumCulled=false;screen.add(quad);
 return function draw(scene,camera,enabled){
   if(!enabled||!supported){
     if(target){
       target.dispose();target=null;
       uniforms.image.value=uniforms.depthImage.value=null
     }
     renderer.clear();renderer.render(scene,camera);return
   }
   renderer.getDrawingBufferSize(size);
   const w=Math.max(1,size.x),h=Math.max(1,size.y);
   if(!target){
     target=new T.WebGLRenderTarget(w,h,{
       colorSpace:T.SRGBColorSpace,samples:4,depthTexture:new T.DepthTexture(w,h,T.UnsignedIntType)
     });
     uniforms.image.value=target.texture;uniforms.depthImage.value=target.depthTexture
   }
   target.setSize(w,h);
   uniforms.pixel.value.set(1/w,1/h);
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
};
