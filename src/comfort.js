window.createComfort=function(){
 const $=s=>document.querySelector(s),box=$('#prefs'),tabs=[...box.querySelectorAll('[role=tab]')];
 const defaults={
   camera:{fov:72,sensitivity:100,sway:50,zoom:65,jump:85,follow:85,flight:75,splash:100,flash:65},
   mix:{master:100,court:100,voice:100,ui:100},
   graphics:{quality:'high',scale:100,shadows:true}
 };
 const storage=group=>'rimshift.'+group+(group==='keys'?'.v2':'.v1');
 const bindings=createBindings(()=>changed('keys'));
 const values={keys:bindings.keys};
 for(const [group,base] of Object.entries(defaults)){
   const data=values[group]={...base};
   try{
     const saved=JSON.parse(localStorage.getItem(storage(group)));
     if(!saved)continue;
     for(const k of Object.keys(data))if(typeof saved[k]===typeof base[k])data[k]=saved[k];
   }catch{}
 }
 const {mix,graphics,camera}=values;
 if(graphics.quality!=='low')graphics.quality='high';
 const {code,label,describe}=bindings;
 const listeners=new Set(),rows=[];
 const settings={camera,mix,graphics,code,label,describe,selectRole:bindings.select,listen(fn){listeners.add(fn)}};
 function changed(group){
   try{localStorage.setItem(storage(group),JSON.stringify(values[group]));$('#saveHint').textContent='✓　已自动保存'}
   catch{$('#saveHint').textContent='仅本次生效'}
   for(const fn of listeners)fn(group)
 }
 function slider(group,id,title,min,max,step){
   const row=document.createElement('label');
   row.className='prefRange';
   row.innerHTML='<span>'+title+'</span><input type="range" id="pref-'+id+'" min="'+min+'" max="'+max+'" step="'+step+'"><output></output>';
   const input=row.querySelector('input'),out=row.querySelector('output');
   const data=values[group];
   function sync(){
     input.value=data[id];data[id]=Number(input.value);
     input.style.setProperty('--pos',100*(data[id]-min)/(max-min)+'%');
     out.textContent=data[id]===0?'关':data[id]+(id==='fov'?'°':'%');
     input.setAttribute('aria-valuetext',out.textContent)
   }
   input.oninput=()=>{data[id]=Number(input.value);sync();changed(group)};
   $(group==='camera'?'#sliders':'#'+group+'Rows').append(row);rows.push(sync);sync()
 }
 slider('mix','master','总音量',0,100,1);
 slider('mix','court','球场音效',0,100,1);
 slider('mix','voice','语音聊天',0,100,1);
 slider('mix','ui','界面音效',0,100,1);
 slider('graphics','scale','渲染比例',50,100,5);
 slider('camera','fov','垂直视野',55,95,1);
 slider('camera','sensitivity','鼠标灵敏度',20,220,5);
 for(const [key,title] of Object.entries({sway:'运球晃动',zoom:'动作变焦',jump:'起跳升降',follow:'自动转向',flight:'出手后追球',splash:'边缘特效',flash:'技能闪光'}))slider('camera',key,title,0,100,5);
 $('#steady').onclick=()=>{
   Object.assign(camera,{fov:75,sensitivity:75,sway:0,zoom:0,jump:0,follow:0,flight:0,splash:0,flash:0});
   refresh();changed('camera')
 };
 const presets=box.querySelectorAll('[data-quality]');
 for(const btn of presets)btn.onclick=()=>{
   graphics.quality=btn.dataset.quality;graphics.shadows=graphics.quality==='high';
   refresh();changed('graphics')
 };
 $('#shadows').onclick=()=>{graphics.shadows=!graphics.shadows;refresh();changed('graphics')};
 function fullscreen(){
   $('#displayMode').textContent=document.fullscreenElement?'退出全屏':'全屏显示'
 }
 document.addEventListener('fullscreenchange',fullscreen);
 $('#displayMode').onclick=()=>$('#full').click();
 let opener,group;
 const cancel=bindings.cancel;
 function refresh(){
   cancel();fullscreen();rows.forEach(fn=>fn());
   for(const btn of presets)btn.setAttribute('aria-pressed',btn.dataset.quality===graphics.quality);
   $('#shadows').setAttribute('aria-checked',graphics.shadows);
   $('#shadows').textContent=graphics.shadows?'开':'关'
 }
 function select(tab){
   cancel();
   for(const btn of tabs){
     const panel=document.getElementById(btn.getAttribute('aria-controls'));
     panel.hidden=tab!==btn;btn.tabIndex=panel.hidden?-1:0;
     btn.setAttribute('aria-selected',!panel.hidden);
     if(!panel.hidden)group=panel.id.replace('Panel','')
   }
   $('.prefPages').scrollTop=0
 }
 tabs.forEach((btn,i)=>{
   btn.id='prefTab'+i;document.getElementById(btn.getAttribute('aria-controls')).setAttribute('aria-labelledby',btn.id);
   btn.onclick=()=>select(btn)
 });
 $('#default').onclick=()=>{if(group==='keys')bindings.reset();else Object.assign(values[group],defaults[group]);refresh();changed(group)};
 function close(){cancel();box.hidden=true;opener?.focus({preventScroll:true})}
 $('#apply').onclick=$('#closePrefs').onclick=close;
 for(const btn of document.querySelectorAll('.comfort'))btn.onclick=()=>{
   opener=btn;box.hidden=false;
   if(btn.closest('#clubAudio'))select(tabs[0]);
   refresh();tabs.find(tab=>!tab.tabIndex).focus();
   $('#saveHint').textContent='调整即时生效';effects.start()
 };
 addEventListener('keydown',e=>{
   if(box.hidden)return;
   e.stopImmediatePropagation();
   if(e.code==='Escape'){e.preventDefault();if(!e.repeat)bindings.capturing?cancel():close();return}
   if(bindings.capturing){
     e.preventDefault();
     if(!e.repeat&&!e.ctrlKey&&!e.altKey&&!e.metaKey)bindings.bind(e.code);
     return
   }
   const i=tabs.indexOf(e.target);
   if(i>=0&&e.code.startsWith('Arrow')){
     e.preventDefault();
     const tab=tabs[(i+(/Up|Left/.test(e.code)?-1:1)+tabs.length)%tabs.length];
     select(tab);tab.focus()
   }
   if(e.code==='Tab'){
     const items=[...box.querySelectorAll('button,input')].filter(el=>el.tabIndex>=0&&el.getClientRects().length);
     if(e.shiftKey&&e.target===items[0]){e.preventDefault();items.at(-1).focus()}
     else if(!e.shiftKey&&e.target===items.at(-1)){e.preventDefault();items[0].focus()}
   }
 },true);
 const compact=matchMedia('(max-width:720px)');
 function orientation(){$('#prefTabs').setAttribute('aria-orientation',compact.matches?'horizontal':'vertical')}
 compact.addEventListener('change',orientation);orientation();
 select(tabs[0]);refresh();return settings
}
