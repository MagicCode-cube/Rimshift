// Contact shadows belong to the players and ball, not the environment.
window.courtShadow=function(scene){
 const T=THREE,canvas=document.createElement('canvas');canvas.width=canvas.height=128;
 const c=canvas.getContext('2d'),g=c.createRadialGradient(64,64,1,64,64,64);
 g.addColorStop(0,'#120d21bf');g.addColorStop(.48,'#150c1e85');g.addColorStop(1,'#11091e00');
 c.fillStyle=g;c.fillRect(0,0,128,128);
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
 const o=new T.Mesh(new T.PlaneGeometry(1,1),new T.MeshBasicMaterial({map,transparent:true,depthWrite:false}));
 o.position.y=.008;o.rotation.x=-Math.PI/2;scene.add(o);return o
};
// Rooms own their map. Visiting one must not overwrite an offline choice.
window.createCourts=function(scene,onChange){
 const T=THREE,$=s=>document.querySelector(s),dialog=$('#mapSelect');
 const entries={
   bay:{name:'落日海湾',time:'02   /   18:36',build:buildCoast},
   vale:{name:'风车谷',time:'03   /   10:24',build:buildVale},
   baita:{name:'白塔中学',time:'04   /   16:40',build:buildBaita}
 };
 const key='rimshift.court',timeKey='rimshift.baita.dusk';
 let saved='bay',preferredDusk=false,dusk=false,id,active,loading=false,localSpot=-1,lastSpot=-1;
 const valid=id=>Object.hasOwn(entries,id)?id:'bay';
 try{saved=valid(localStorage.getItem(key));preferredDusk=localStorage.getItem(timeKey)==='1'}catch{}
 const buttons=[...dialog.querySelectorAll('[data-court]')];
 const times=[...$('#campusTime').querySelectorAll('[data-light]')];
 function lighting(night){
   // Room light is temporary. Never save a host's choice to a visitor's device.
   const campus=id==='baita',entry=entries[id],clock=night?'18:40':'16:40';
   dusk=campus&&night;
   if(campus){
     active.setDusk(dusk);
     scene.fog=entries.baita.root.fog
   }
   dialog.dataset.light=night?'dusk':'day';
   for(const b of times)b.setAttribute('aria-pressed',String(b.dataset.light===dialog.dataset.light));
   $('#mapSelect [data-court=baita] small').textContent='04　 /　 '+clock;
   $('#courtTime').textContent=campus?'04   /   '+clock:entry.time;
   $('#clubMap').textContent=entry.name+(campus?' · '+clock:'');
   $('#lobbyCourt').textContent=entry.name+(campus?' '+clock:'')+'　⇄'
 }
 function drawSpot(){
   lastSpot=lastSpot<0?Math.floor(Math.random()*28):(lastSpot+1+Math.floor(Math.random()*27))%28;
   return lastSpot
 }
 function setSpot(index){
   if(id!=='baita'||!Number.isInteger(index)||index< -1||index>27||active.spot===index)return;
   active.setSpot(index);
   onChange(id,index%2===1?-1:1,active.board)
 }
 function beginMatch(selection=-1){
   localSpot=id!=='baita'?-1:selection<0?drawSpot():selection;
   if(localSpot>=0)lastSpot=localSpot;
   setSpot(localSpot)
 }
 function use(value,index=-1,night=preferredDusk){
   const next=valid(value);
   if(next===id){setSpot(index);if(next==='baita'&&dusk!==night)lighting(night);return}
   const entry=entries[next];
   if(!entry.root){
     const root=new T.Group();root.name='Court / '+next;
     entry.map=entry.build(root);entry.root=root;
     entry.map.ready.then(()=>{entry.loaded=true;if(id===next)loading=false});
   }
   if(id)scene.remove(entries[id].root);
   scene.add(entry.root);scene.fog=entry.root.fog;
   active=entry.map;id=next;loading=!entry.loaded;
   document.body.dataset.court=id;
   $('#courtName').textContent=entry.name;
   for(const b of buttons)b.setAttribute('aria-pressed',String(b.dataset.court===id));
   if(id==='baita')active.setSpot(index);
   lighting(night);
   onChange(id,active.spot%2===1?-1:1,active.board)
 }
 for(const s of ['#chooseMap','#swapCourt','#lobbyCourt'])$(s).onclick=()=>{
   dialog.dataset.inMatch=String(s==='#swapCourt');
   dialog.showModal();dialog.querySelector('[data-court][aria-pressed=true]').focus({preventScroll:true})
 };
 $('#mapCancel').onclick=()=>dialog.close();
 for(const button of [...buttons,...times])button.onclick=async()=>{
   if(dialog.hasAttribute('aria-busy'))return;
   dialog.setAttribute('aria-busy','true');
   const {court,light}=button.dataset;
   if(light){
     preferredDusk=light==='dusk';
     try{localStorage.setItem(timeKey,preferredDusk?'1':'0')}catch{}
   }
   const next=court||'baita';
   if(next===id){
     // Keep the current rim, camera and ball when changing only the time.
     if(light&&preferredDusk!==dusk)lighting(preferredDusk)
   }else{
     const campusInPlay=next==='baita'&&dialog.dataset.inMatch==='true';
     if(campusInPlay&&localSpot<0)localSpot=drawSpot();
     use(next,campusInPlay?localSpot:-1)
   }
   saved=id;
   try{localStorage.setItem(key,id)}catch{}
   await active.ready;
   dialog.removeAttribute('aria-busy');
   dialog.close()
 };
 use(saved);
 return {beginMatch,setSpot,get spot(){return active.spot??-1},get dusk(){return dusk},get practice(){return active.practice},
   get id(){return id},get ready(){return active.ready},get loading(){return loading},get sky(){return active.sky},get sun(){return active.sun},
   get bounce(){return active.bounce},get hemi(){return active.hemi},
   update(t,quality,camera,renderer){
     if(loading)return;
     if(renderer&&active.prime)active.prime(scene,renderer,quality);
     active.update(t,quality,camera)
   },join(value,night){dialog.close();use(value,-1,night===true)},restore(){use(saved)}}
};
