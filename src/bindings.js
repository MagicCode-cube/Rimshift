// Common controls are active in every role. The three role maps never overlap.
function createBindings(onChange){
 const $=s=>document.querySelector(s);
 const groups={
   attack:{shoot:['投篮 / 上篮','Mouse0','Space'],brake:['后撤步','Mouse2'],dash:['突破','ShiftLeft'],hand:['换手','KeyQ']},
   defense:{block:['封盖','Mouse0'],poke:['抢断','Mouse2'],guard:['蓝防','ShiftLeft'],raise:['举手干扰','Space']},
   common:{KeyW:['前进','KeyW'],KeyS:['后退','KeyS'],KeyA:['左移','KeyA'],KeyD:['右移','KeyD'],
     KeyP:['暂停','KeyP'],KeyV:['麦克风','KeyV'],KeyM:['静音其他人','KeyM']},
   watch:{KeyF:['切换跟拍','KeyF'],KeyR:['镜头复位','KeyR'],KeyE:['上升','KeyE'],KeyQ:['下降','KeyQ'],ShiftLeft:['加速','ShiftLeft']}
 };
 const actions={},scope={},defaults={};
 for(const [role,items] of Object.entries(groups)){
   for(const [id,[name,primary,secondary='']] of Object.entries(items)){
     actions[id]=name;scope[id]=role;defaults[id]=[primary,secondary]
   }
 }
 const valid=/^(Key[A-Z]|Digit\d|Arrow(Up|Down|Left|Right)|Space|ShiftLeft|Mouse[0-4]|Numpad\d|Minus|Equal|BracketLeft|BracketRight|Comma|Period|Slash|Semicolon|Quote)$/;
 const display=k=>({Space:'空格',ShiftLeft:'Shift',ArrowUp:'↑',ArrowDown:'↓',ArrowLeft:'←',ArrowRight:'→',
   Mouse0:'左键',Mouse1:'中键',Mouse2:'右键',Mouse3:'侧键 1',Mouse4:'侧键 2',Minus:'-',Equal:'=',BracketLeft:'[',BracketRight:']',
   Comma:',',Period:'.',Slash:'/',Semicolon:';',Quote:"'"}[k]||k.replace(/^(Key|Digit)/,'')||'＋');
 const normalize=k=>k==='ShiftRight'?'ShiftLeft':k;
 const overlaps=(a,b)=>a===b||a==='common'||b==='common';
 function verify(map){
   const used=[];
   for(const id of Object.keys(actions)){
     const pair=map[id];
     if(!Array.isArray(pair)||pair.length!==2||!pair[0])return false;
     for(const k of pair){
       if(k==='')continue;
       if(typeof k!=='string'||!valid.test(k)||used.some(u=>u.k===k&&overlaps(scope[id],scope[u.id])))return false;
       used.push({id,k})
     }
   }
   return true
 }
 let keys=structuredClone(defaults);
 try{
   let saved=JSON.parse(localStorage.getItem('rimshift.keys.v2'));
   if(!saved){
     // Copy old shared keyboard bindings into each relevant role.
     const old=JSON.parse(localStorage.getItem('rimshift.keys.v1'));
     if(old)saved=Object.fromEntries(Object.entries(defaults).map(([id,pair])=>[id,pair.map(k=>old[k]||k)]))
   }
   if(saved&&verify(saved))for(const id of Object.keys(actions))keys[id]=saved[id]
 }catch{}
 function code(physical,role='common'){
   const k=normalize(physical);
   return Object.keys(actions).find(id=>(scope[id]==='common'||scope[id]===role)&&keys[id].includes(k))
 }
 const label=id=>display(keys[id][0]);
 function describe(text,role='attack'){
   const names=role==='defense'?{左键:'block',右键:'poke',Shift:'guard',空格:'raise'}:
     role==='watch'?{Shift:'ShiftLeft',Q:'KeyQ'}:{左键:'shoot',右键:'brake',Shift:'dash',空格:'shoot',Q:'hand'};
   return text.replace(/WASD|\b(?:Shift|SHIFT|[WASDQEFRVMP])\b|空格|左键|右键/g,k=>{
     if(k==='WASD')return [...k].map(c=>label('Key'+c)).join('');
     return label(names[k==='SHIFT'?'Shift':k]||'Key'+k)
   })
 }
 const roles=[...document.querySelectorAll('#bindModes button')],hint=$('#bindHint'),panel=$('#keysPanel');
 let current='attack',capture=null;
 function cancel(){
   capture=null;panel.classList.remove('capturing');
   hint.textContent='点击键位后按键或点击鼠标';
   for(const btn of panel.querySelectorAll('[data-action]')){
     const value=keys[btn.dataset.action][btn.dataset.slot];
     btn.textContent=display(value);btn.classList.toggle('empty',!value);btn.classList.remove('listening')
   }
 }
 function select(role){
   current=role;panel.dataset.mode=role;
   for(const btn of roles)btn.setAttribute('aria-pressed',btn.dataset.mode===role);
   const rows=$('#bindRows');rows.replaceChildren();
   for(const id of Object.keys(groups[role])){
     const row=document.createElement('div'),name=document.createElement('span');
     name.textContent=actions[id];row.append(name);
     for(let slot=0;slot<2;slot++){
       const btn=document.createElement('button');
       btn.dataset.action=id;btn.dataset.slot=slot;
       btn.setAttribute('aria-label',actions[id]+(slot?'副键':'主键'));
       btn.onclick=()=>{
         cancel();capture={id,slot};panel.classList.add('capturing');
         btn.classList.add('listening');btn.textContent='按新键';
         hint.textContent='按键或点击鼠标　·　Esc 取消'+(keys[id][1]?'　·　Delete 清除':'')
       };
       row.append(btn)
     }
     rows.append(row)
   }
   cancel()
 }
 function bind(input){
   const {id,slot}=capture,k=normalize(input);
   if(k==='Delete'||k==='Backspace'){
     if(!keys[id][1]){hint.textContent='至少保留一个键位　·　Esc 取消';return}
     keys[id]=[keys[id][1-slot],'']
   }else{
     if(capture.confirm!==k)capture.confirm=null;
   if(!valid.test(k)){hint.textContent='请按字母、数字、方向键、Shift、空格或鼠标键';return}
     const next=structuredClone(keys),old=keys[id][slot];
     const conflicts=Object.keys(actions).filter(a=>overlaps(current,scope[a])&&keys[a].includes(k));
     if(k===old){cancel();return}
     if(conflicts.length){
       const other=conflicts[0],index=keys[other].indexOf(k);
       const msg=display(k)+' 已用于「'+actions[other]+'」';
       next[other][index]=old;
       if(!next[other][0])next[other].reverse();
       next[id][slot]=k;
       if(conflicts.length>1||!verify(next)){hint.textContent=msg+'，请先更改原键位';return}
       if(capture.confirm!==k){capture.confirm=k;hint.textContent=msg+'，再按一次交换';return}
     }
     next[id][slot]=k;
     Object.assign(keys,next)
   }
   cancel();onChange()
 }
 for(const btn of roles)btn.onclick=()=>select(btn.dataset.mode);
 addEventListener('mousedown',e=>{
   if(!capture||$('#prefs').hidden)return;
   e.stopImmediatePropagation();e.preventDefault();bind('Mouse'+e.button)
 },true);
 // The click following a captured mouse-down must not activate the button beneath it.
 let swallow=false;
 addEventListener('pointerdown',e=>{swallow=!!capture&&!$('#prefs').hidden},true);
 for(const event of ['click','auxclick'])addEventListener(event,e=>{
   if(swallow&&e.detail){swallow=false;e.stopImmediatePropagation();e.preventDefault()}
 },true);
 addEventListener('blur',cancel);
 select(current);
 return {keys,code,label,describe,select,cancel,bind,get capturing(){return !!capture},
   reset(){Object.assign(keys,structuredClone(defaults));cancel()}}
}
