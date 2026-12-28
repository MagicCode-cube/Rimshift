// Depth-tested atmosphere. No full-screen compositing or light shafts
// between the camera and other players. All shafts start beyond the fence.
window.buildValeAir=function({T,tau,cos,sin,rnd,clock,mesh,turf,world}){
 // A fixed-density world grid follows the camera. Every seed is derived
 // from its world cell, so plants never slide along the turf on a dash.
 const grass=new T.InstancedBufferGeometry();
 grass.setAttribute('position',new T.Float32BufferAttribute([-1,0,0,1,0,0,0,1,0],3));
 grass.instanceCount=296*296;
 const lawn=mesh(grass,new T.ShaderMaterial({
   side:T.DoubleSide,uniforms:{turf:{value:turf},clock},
   vertexShader:`
    uniform sampler2D turf;uniform float clock;
    varying vec3 col;
    vec3 hash(vec2 p){
      vec3 u=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));
      u+=dot(u,u.yxz+33.33);
      return fract((u.xxy+u.yzz)*u.zyx);
    }
    void main(){
      vec2 cell=vec2(gl_InstanceID%296,gl_InstanceID/296)-148.+floor(cameraPosition.xz*50.);
      vec3 a=hash(cell);
      vec2 p=(cell+a.xy)*.02;
      vec2 uv=vec2(.5+p.x/24.,(14.2-p.y)/18.);
      float range=length(vec3(p.x-cameraPosition.x,cameraPosition.y,p.y-cameraPosition.z));
      float size=1.-smoothstep(1.46,2.95,range);
      if(size<=0.||min(min(uv.x,uv.y),min(1.-uv.x,1.-uv.y))<.001){
        gl_Position=vec4(2.,2.,2.,1.);return;
      }
      vec3 c=textureLod(turf,uv,1.4).rgb;
      float tip=position.y,h=.007+.015*a.z;
      float wind=sin(p.x*3.+p.y*2.+clock*2.7)*.003;
      vec2 dir=normalize(vec2(cos(6.28*a.y),sin(6.28*a.y)));
      p+=size*(position.x*.0022*dir+tip*vec2(.004+wind+.014*(a.x-.5),.016*(a.y-.5)));
      col=c*mix(.61,1.21+a.x*.30,tip)*(.88+.21*a.z);
      gl_Position=projectionMatrix*viewMatrix*vec4(p.x,h*size*tip,p.y,1.);
    }`,
   fragmentShader:`varying vec3 col;void main(){
     gl_FragColor=vec4(col,1.);
     #include <colorspace_fragment>
   }`
 }),'close-cut blades');
 lawn.frustumCulled=false;

 // Strands of morning light through the western canopy, and
 // small drifting banks of cool mist between the mountain layers.
 const positions=[],params=[],indices=[];
 function sheet(a,b,c,d,mode,intensity){
   const n=positions.length/3;
   positions.push(...a,...b,...c,...d);
   params.push(0,0,mode,intensity,1,0,mode,intensity,1,1,mode,intensity,0,1,mode,intensity);
   indices.push(n,n+1,n+2,n,n+2,n+3)
 }
 for(let i=0;i<34;i++){
   const a=tau*i/34,r=rnd(39,60),h=rnd(4,11),y=rnd(3,10);
   const p=(s,v)=>[r*sin(a+s),y+v*h,-r*cos(a+s)];
   sheet(p(-.34,-.5),p(.34,-.5),p(.34,.5),p(-.34,.5),0,rnd(.19,.39))
 }
 for(const [x,z,height,dir] of [[-8.5,-6,16,1],[-4.8,-11.2,17,1],[-12.7,4,12,1],
   [14.9,-11.2,15,1],[16.4,6,14,.32],[7,19,14,1],[-7,18,14,1]]){
   for(let j=0;j<4;j++){
     const w=j===0?2.36:rnd(.11,.74),offset=j===0?0:rnd(-2,2);
     const p=(s,v)=>[x+offset+s*w*(1-.63*v)-height*.64*v,-.35+height*v,z+s*w*(1-dir)+height*.19*v];
     sheet(p(-1,0),p(1,0),p(1,1),p(-1,1),1,j===0?.231:rnd(.106,.204))
   }
 }
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
 geo.setAttribute('params',new T.Float32BufferAttribute(params,4));geo.setIndex(indices);
 const air=mesh(geo,new T.ShaderMaterial({
   side:T.DoubleSide,transparent:true,depthWrite:false,forceSinglePass:true,
   uniforms:{clock},
   vertexShader:`attribute vec4 params;varying vec4 v;varying vec3 p;
    void main(){v=params;p=position;gl_Position=projectionMatrix*viewMatrix*vec4(position,1.);}`,
   fragmentShader:`varying vec4 v;varying vec3 p;uniform float clock;
    void main(){
      float d=distance(p,cameraPosition);
      vec2 q=v.xy*2.-1.;
      if(v.z<.5){
        q.y+=.19*sin(p.x*.44+p.z*.29+clock*.18)+.099*cos(p.x*.97-p.z*.7+clock*.29);
        float cloud=pow(max(0.,1.-dot(q,q)),2.);
        gl_FragColor=vec4(.91,.97,1.,cloud*v.w);
      }else{
        float ray=pow(max(0.,1.-q.x*q.x),2.)*(1.-q.y*q.y);
        float mask=smoothstep(3.,10.,d)*smoothstep(0.,1.4,max(abs(p.x)-10.8,abs(p.z-5.2)-8.8));
        float scatter=.87+.13*sin(clock*.41+p.z*.62+p.x*.18);
        gl_FragColor=vec4(1.,.959,.701,v.w*ray*mask*scatter);
      }
    }`
 }),'morning mist and light shafts');
 air.renderOrder=4;
 return high=>{lawn.visible=high!==false}
};
