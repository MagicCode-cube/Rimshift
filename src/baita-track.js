// The athletics ground is turned about six degrees relative to the courts.
// Source views: school film 02:07 and 02:16, AV4I4763 and gallery image 11.
// Coordinates fit the z18 imagery, not a survey of the track or its lane count.
window.buildBaitaTrack = function(T,district,B) {
  const turn=Math.PI/30, ox=-49.6, oz=174.2
  const projected=(x,z)=>[ox+x*Math.cos(turn)+z*Math.sin(turn),oz-x*Math.sin(turn)+z*Math.cos(turn)]
  const a=B.batch('田径场 · 台阶与西看台',ox,0,oz,turn)
  const stone=0xbeb4a3, white=0xece7dd
  const link=B.batch('南侧林荫道')
  link.box(-5,-2.62,62.51,220,5.12,11.06,0x928e84,'stone')
  link.box(-122.3,-2.62,54.1,17,5.1,28,0x928e84,'stone')
  link.box(58.5,-2.59,117,107,5.04,99,0x99978c,'stone')
  a.box(-.5,-5.7,20,169,1,234,0x657051,'dark')
  // Level of the football field is below the courts. All paint is one decal.
  const canvas=document.createElement('canvas')
  canvas.width=1536;canvas.height=2304
  const g=canvas.getContext('2d')
  g.scale(canvas.width/144,canvas.height/216);g.translate(72,88)
  g.fillStyle='#77918a';g.fillRect(-72,-88,144,216)
  // Soft occlusion along the side of the grandstand outside the sun shadow map.
  const shade=g.createLinearGradient(-51,0,-43,0)
  shade.addColorStop(0,'#1c273868');shade.addColorStop(1,'#27314400')
  g.fillStyle=shade;g.fillRect(-51,-43,8,88)
  g.strokeStyle='#a65348';g.lineWidth=9.35
  g.beginPath();g.arc(0,-39.4,44,Math.PI,2*Math.PI);g.arc(0,39.4,44,0,Math.PI);g.closePath();g.stroke()
  g.lineWidth=.14;g.strokeStyle='#eedac2'
  for(const r of [39.4,49.05]){
    g.beginPath();g.arc(0,-39.4,r,Math.PI,2*Math.PI);g.arc(0,39.4,r,0,Math.PI);g.closePath();g.stroke()
  }
  for(let i=0;i<12;i++){
    g.fillStyle=i%2?'#53734a':'#496c40';g.fillRect(-35,-52+i*104/12,70,8.7)
  }
  let seed=36501
  // Grass blade glints stay within the surveyed extent of the pitch.
  for(let i=0;i<28000;i++){
    seed=Math.imul(seed,16807)>>>0
    const u=-35+(seed&65535)*70/65536,v=-52+(seed>>>16)*104/65536
    g.fillStyle=i%2?'#b7b76b37':'#122e2042'
    g.fillRect(u,v,.09,.11+(seed&7)*.026)
  }
  g.strokeStyle='#c1be9d';g.lineWidth=.18
  g.strokeRect(-34,-51,68,102)
  g.beginPath();g.arc(0,0,9.3,0,Math.PI*2);g.stroke()
  g.fillStyle='#cccbb4';g.fillRect(-34,-.1,68,.2)
  for(const s of [-1,1]){
    g.strokeRect(-20,s*51,40,-s*16.5);g.strokeRect(-9.1,s*51,18.2,-s*5.5)
    for(const k of [-1,1])a.box(k*3.65,-3.8,s*51,.12,2.4,.12,white)
    a.box(0,-2.57,s*51,7.44,.14,.12,white)
  }
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=8
  const track=new T.Mesh(new T.PlaneGeometry(144,216).rotateX(-Math.PI/2),new T.MeshStandardMaterial({map,roughness:.91}))
  const [tx,tz]=projected(0,20)
  track.receiveShadow=true;track.position.set(tx,-5,tz);track.rotation.y=turn;track.name='田径场 · 跑道与草坪';district.add(track)

  // This field lies behind the basketball court's dynamic shadow box.
  // Cache a separate projection in track space; no players are captured.
  const distant={trackSun:{value:null},toSun:{value:new T.Matrix4()},lit:{value:0},grit:{value:B.detail}}
  track.material.onBeforeCompile=s=>{
    Object.assign(s.uniforms,distant)
    s.vertexShader='varying vec3 ground;\n'+s.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      ground=position;
    `)
    s.fragmentShader='varying vec3 ground;uniform mat4 toSun;uniform sampler2D trackSun,grit;uniform float lit;\n'+s.fragmentShader
      .replace('#include <color_fragment>',`
        #include <color_fragment>
        vec4 granules=texture2D(grit,ground.xz*.58)-.5;
        vec4 weather=texture2D(grit,ground.xz*.023)-.5;
        float turf=smoothstep(.011,.09,diffuseColor.g-diffuseColor.b);
        float trackPaint=smoothstep(.03,.13,diffuseColor.r-diffuseColor.g);
        float paved=1.-max(turf,trackPaint);
        vec2 st=(ground.xz+vec2(.5,.2))/vec2(1.13,.73);
        vec2 dist=abs(fract(st-.5)-.5);
        vec2 edge=1.-smoothstep(vec2(.003),.011+fwidth(st),dist);
        float grout=max(edge.x,edge.y)*(1.-smoothstep(.081,.37,length(fwidth(st))));
        diffuseColor.rgb*=1.+.21*weather.r+.107*weather.g+.23*granules.b+.14*granules.g-.26*grout*paved;
      `).replace('#include <roughnessmap_fragment>',`
        float roughnessFactor=.89-.154*trackPaint-.077*paved+.096*granules.r;
      `).replace('#include <normal_fragment_maps>',`
        normal=normalize(normal+vec3(granules.ba*.103,0.));
      `).replace('#include <aomap_fragment>',`
        if(lit>.5){
          vec3 q=(toSun*vec4(ground,1.)).xyz*.5+.5;
          float blocked=0.;
          for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){
            float z=texture2D(trackSun,q.xy+vec2(float(i),float(j))/1536.).r;
            blocked+=step(z+.00017,q.z);
          }
          reflectedLight.directDiffuse*=1.-blocked*.101;
          reflectedLight.directSpecular*=1.-blocked*.109;
        }
      `)
  }
  // Two flights in parallel with a broad planted divider and intermediate landings.
  const top=-105.1, run=17.7
  a.box(0,-2.59,-114.4,144,5.05,18.68,0x9e9689,'paving')
  for(let i=0;i<28;i++){
    const len=i%14===13?1.7:.55
    const front=top+i*.55+Math.floor(i/14)*1.15
    a.box(0,-2.56-i*.09,front+len*.5,33,5-i*.18,len+.03,stone,'stone')
  }
  const angle=Math.atan(4.66/run),slope=Math.hypot(run,4.66)
  for(const x of [-36.5,0,36.5]){
    const width=x===0?4.7:41
    a.box(x,-2.76,top+run/2,width,1.44,slope,0x486136,'dark',angle)
    a.box(x,-4.43,top+run/2,width,1.36,run,0x8a8775,'stone')
    for(const s of [-1,1])a.box(x+s*width/2,-2.91,top+run/2,.27,1.7,slope,stone,'stone',angle)
    if(!x)continue
    for(let i=0;i<5;i++){
      const radius=4.57, cx=x+(i-2)*6.43,cz=(i%2?2.45:-2.45)
      for(let j=0;j<20;j++){
        const theta=Math.PI*j/10
        const local=cz+radius*Math.cos(theta)
        a.box(cx+radius*Math.sin(theta),-1.78-local*.264,top+run/2+local,1.64,.67,1.13,
          i%2?0x354024:0x91a341,'dark',angle,theta)
      }
    }
  }
  a.box(-61.48,-2.66,-96.18,8.96,5.07,18.43,0x44583b,'dark')
  a.box(60,-2.56,0,17,5.01,187,0x8f8e84,'stone')
  for(let i=0;i<9;i++){
    const h=.68*(i+1)
    a.box(-49-i*1.52,-5+h/2,1,1.53,h,88,0xb87c6c,'brick')
    a.box(-49-i*1.52,-5+h,1,1.53,.1,88,0xd7b5a3)
  }
  for(const z of [-14,-4,6,16])a.box(-61,2,z,.33,7,.33,white)
  for(let i=0;i<9;i++)a.box(-54.5+(i-4)*1.99,5.98-(i-4)**2*.069,1,2.07,.22,31,0x6ab5d3,'metal',0,0,-.069*(i-4))

  // 凌云楼. Recessed six-bay front, curved end walls and lower return galleries.
  const [bx,bz]=projected(62,-42)
  const b=B.batch('凌云楼',bx,0,bz,turn-Math.PI/2)
  const wall=0x8b4c42, ink=0x415055
  b.box(0,10.8,-19.05,89,21.6,11.8,white)
  b.box(0,9.25,-8.1,34,18.5,10.6,wall,'brick')
  b.box(0,1.79,-2.68,25,3.55,.47,0x443c39,'dark')
  b.box(0,21.91,-8.9,34.8,6.84,18.14,white)
  b.text(0,22.72,.247,13.7,3.03,'凌云楼',0x4487ae)
  b.text(0,27.88,-.2,32,4.52,'南充市白塔中学',0xb06854)
  for(let i=0;i<6;i++)b.box(0,25.89+i*.75,-.53,32.2,.06,.09,ink,'metal')
  for(let i=-6;i<=6;i++)b.box(i*2.65,27.6,-.52,.083,5.25,.1,ink,'metal')
  for(let i=0;i<7;i++){
    const x=(i-3)*3.95
    b.box(x,9.25,-.97,.51,18.5,.57,i===0||i===6?wall:white)
    if(i===6)continue
    for(let j=1;j<=4;j++){
      b.box(x+1.975,j*3.71+2.05,-2.72,2.1,1.92,.17,ink,'glass')
      b.box(x+1.975,j*3.71+2.05,-2.57,.087,1.92,.15,white)
      b.box(x+1.975,j*3.71+2.54,-2.54,2.1,.076,.156,white,'metal')
      b.box(x+1.975,j*3.71+1.01,-2.46,2.29,.116,.61,stone,'stone')
    }
  }
  for(let j=1;j<=5;j++)b.box(0,j*3.7,-1.7,34.6,.34,3.8,white)
  for(const s of [-1,1]){
    for(let j=0;j<4;j++)b.box(s*(9.3+2.12*j),22.61,.189,.77,3.13,.14,ink,'glass')
    b.cyl(s*15.05,9.23,-2.17,2.33,18.5,wall,'brick')
    b.box(s*37.18,10.91,-6.51,14.4,21.82,13.5,wall,'brick')
    b.box(s*37.18,21.72,-6.5,14.74,1.27,13.94,white)
    b.box(s*37.18,24.7,-6.5,14.74,.35,13.93,white)
    for(const k of [-1,0,1]){
      b.box(s*37.18+k*7.08,12.42,.37,.45,24.84,.46,white)
      b.box(s*37.18+k*7.08,22.9,-12,.45,3.5,.46,white)
    }
    for(let j=0;j<6;j++){
      const y=j*3.54
      b.box(s*37.18,y+.1,-6.45,14.7,.32,13.83,white)
      for(const k of [-1,1])b.box(s*39.54+k*1.95,y+2,.28,1.73,1.59,.18,ink,'glass')
      b.box(s*32.35,y+2,.26,3.81,2.55,.16,0x504743,'dark')
      b.box(s*32.35,y+.68,.38,4,1.01,.22,wall,'brick')
      b.box(s*23.69,y+2.05,-13.02,13.6,2.56,.36,0x524944,'dark')
      b.box(s*23.69,y+.76,-11.43,13.6,1.15,.42,wall,'brick')
      b.box(s*23.69,y+.22,-12.1,13.6,.44,2.42,white)
    }
    for(let i=0;i<4;i++)b.box(s*(17.53+4.03*i),10.85,-11.36,.41,21.7,.49,white)
  }
  let cache,time=-1
  return (renderer,quality,world,solar,twilight)=>{
    distant.lit.value=Number(quality&&renderer.shadowMap.enabled)
    if(!distant.lit.value||time===twilight)return
    if(!cache)cache=new T.WebGLRenderTarget(1536,1536,{depthTexture:new T.DepthTexture(1536,1536)})
    const eye=new T.OrthographicCamera(-145,145,145,-145,2,520)
    const at=new T.Vector3(tx,-5,tz).applyMatrix4(district.matrixWorld)
    eye.position.copy(solar).transformDirection(district.matrixWorld).multiplyScalar(260).add(at)
    eye.lookAt(at);eye.updateMatrixWorld()
    const previous=renderer.getRenderTarget()
    const auto=renderer.shadowMap.autoUpdate,pending=renderer.shadowMap.needsUpdate
    track.visible=false
    renderer.shadowMap.autoUpdate=renderer.shadowMap.needsUpdate=false
    try{
      renderer.setRenderTarget(cache);renderer.clear();renderer.render(world,eye)
      distant.toSun.value.multiplyMatrices(eye.projectionMatrix,eye.matrixWorldInverse).multiply(track.matrixWorld)
      distant.trackSun.value=cache.depthTexture;time=twilight
    }finally{
      renderer.setRenderTarget(previous);track.visible=true
      renderer.shadowMap.autoUpdate=auto;renderer.shadowMap.needsUpdate=pending
    }
  }
}
