// An optional turntable shared by the opponent picker and player card.
// Its WebGL context is allocated on first use and draws only while open.
window.createLocker=function(onChange){
 const $=s=>document.querySelector(s),T=THREE;
 const dialog=$('#locker'),view=$('#turntable'),list=$('#lineup');
 let actor,scene,camera,renderer,current=6,chosen=6,own=false;
 let target=0,yaw=0,grab=null,last=0;
 try{
   const value=localStorage.getItem('rimshift.cpu');
   if(/^[0-6]$/.test(value))current=Number(value)
 }catch{}
 const colors=['#ff803d','#38eedf','#be7aff','#ff4989','#bcff1c','#549eff','#d7fe42'];
 const photo=(id)=>id===6?'<span class="kaiLogo">07</span>':'<span class="portrait" style="--x:'+id%3*50+'%;--y:'+Math.floor(id/3)*100+'%"></span>';
 function label(){
   $('#opName').textContent=coastRoster[current].name;
   $('.cpuEmblem').innerHTML=photo(current);
   $('#swapOpponent').textContent='换对手 · '+coastRoster[current].name
 }
 function init(){
   actor=createAthlete();scene=new T.Scene();scene.add(actor.root);
   camera=new T.OrthographicCamera(-1,1,1.15,-1.15,.1,9);
   camera.position.set(0,1.18,4);camera.lookAt(0,1,0);
   renderer=new T.WebGLRenderer({canvas:view,alpha:true,antialias:true});
   const key=new T.DirectionalLight(0xffedda,1.9),rim=new T.DirectionalLight(0xffc18c,2.85);
   key.position.set(4,5,4);rim.position.set(-2,3,-4);
   scene.add(new T.HemisphereLight(0xe4f4ff,0xffdbcf,1.65),key,rim)
 }
 function pick(id){
   chosen=id;target=yaw=-.24;
   const player=coastRoster[id];
   dialog.style.setProperty('--swatch',colors[id]);
   $('.studioType').textContent=player.number;
   for(const b of list.children)b.setAttribute('aria-pressed',String(+b.dataset.player===id));
   actor.setSkin(id);draw(performance.now(),true)
 }
 function draw(now,force=false){
   if(!dialog.open)return;
   if(!force&&now-last<1000/(grab||Math.abs(yaw-target)>.01?70:30))return;
   const dt=Math.min(.05,(now-last)/1000);last=now;
   const w=view.clientWidth,h=view.clientHeight;
   if(!w||!h)return;
   const scale=Math.min(2,1152/h);
   if(view.width!==Math.round(w*scale)||view.height!==Math.round(h*scale)){
     renderer.setSize(Math.round(w*scale),Math.round(h*scale),false);
     camera.left=-1.15*w/h;camera.right=-camera.left;camera.updateProjectionMatrix()
   }
   yaw+=(target-yaw)*(grab?1:1-Math.exp(-dt*17));
   actor.root.rotation.y=yaw;
   actor.pose({showcase:true,t:now*.001,dt});
   renderer.render(scene,camera)
 }
 function open(profile){
   own=profile;
   if(!renderer)init();
   $('#lockerTitle').textContent=own?'试穿球衣':'选择对手';
   $('#kitNote').textContent=own?'确认后回到名片，保存即可穿上这套球衣。':'只更换外观，比分、球权和难度保持不变。';
   list.replaceChildren();
   for(const id of own?[0,1,2,3,4,5]:[6,0,1,2,3,4,5]){
     const p=coastRoster[id],b=document.createElement('button');
     b.type='button';b.dataset.player=id;
     b.innerHTML=photo(id)+'<strong>'+p.name+'</strong><span>'+p.title+'</span><i>'+p.number+'</i>';
     b.onclick=()=>pick(id);list.append(b)
   }
   dialog.showModal();
   pick(own?Number($('#avatars input:checked').value):current);
   list.querySelector('[aria-pressed=true]').focus({preventScroll:true})
 }
 $('#chooseOpponent').onclick=$('#swapOpponent').onclick=()=>open(false);
 $('#showKit').onclick=()=>open(true);
 $('#cancelKit').onclick=()=>dialog.close();
 $('#applyKit').onclick=()=>{
   if(own)$('#avatars input[value="'+chosen+'"]').click();
   else{
     current=chosen;
     try{localStorage.setItem('rimshift.cpu',String(current))}catch{}
     label();onChange(current)
   }
   dialog.close()
 };
 dialog.onclose=()=>{grab=null};
 $('#spinLeft').onclick=()=>target-=Math.PI/2;
 $('#spinRight').onclick=()=>target+=Math.PI/2;
 $('#recenter').onclick=()=>{yaw=Math.atan2(Math.sin(yaw),Math.cos(yaw));target=0};
 view.onpointerdown=e=>{view.setPointerCapture(e.pointerId);grab={x:e.clientX,from:yaw};target=yaw};
 view.onpointermove=e=>{if(grab)target=grab.from+(e.clientX-grab.x)*.014};
 view.onlostpointercapture=()=>{grab=null};
 dialog.onkeydown=e=>{
   if(e.key==='ArrowLeft'||e.key==='ArrowRight'){target+=e.key==='ArrowLeft'?-Math.PI/2:Math.PI/2;e.preventDefault()}
 };
 label();return {get id(){return current},get active(){return dialog.open},draw}
};
