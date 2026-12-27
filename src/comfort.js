window.createComfort=function(){
 const $=s=>document.querySelector(s),box=$('#prefs');
 const options=[
 ['fov','垂直视野','°',55,95,1,72],
 ['sensitivity','鼠标灵敏度','%',20,220,5,100],
 ['sway','运球晃动与侧倾','%',0,100,5,50],
 ['zoom','加速与投篮变焦','%',0,100,5,65],
 ['jump','起跳镜头升降','%',0,100,5,85],
 ['follow','自动转向强度','%',0,100,5,85],
 ['flight','出手后追球','%',0,100,5,75],
 ['splash','边缘泼墨与速度线','%',0,100,5,100],
 ['flash','技能闪光','%',0,100,5,65]
 ];
 let saved={};try{saved=JSON.parse(localStorage.getItem('rimshift.camera.v1'))||{}}catch{}
 const prefs={},rows=[];
 function refresh(){
 for(const {input,readout,id,unit} of rows){
 input.value=String(prefs[id]);prefs[id]=Number(input.value);
 input.style.setProperty('--pos',(input.value-input.min)/(input.max-input.min)*100+'%');
 readout.textContent=prefs[id]===0?'关':prefs[id]+unit}
 try{localStorage.setItem('rimshift.camera.v1',JSON.stringify(prefs))}catch{}
 }
 for(const [id,title,unit,min,max,step,def] of options){
 prefs[id]=Number.isFinite(saved[id])?saved[id]:def;
 const row=document.createElement('label');
 row.innerHTML='<span>'+title+'</span><input id="pref-'+id+'" type="range" min="'+min+'" max="'+max+'" step="'+step+'"><output></output>';
 const input=row.querySelector('input'),readout=row.querySelector('output');
 rows.push({input,readout,id,unit});
 input.oninput=()=>{prefs[id]=Number(input.value);refresh()};$('#sliders').append(row)
 }
 $('#steady').onclick=()=>{Object.assign(prefs,{fov:75,sensitivity:75,sway:0,zoom:0,jump:0,follow:0,flight:0,splash:0,flash:0});refresh()};
 $('#default').onclick=()=>{for(const [id,,,,,,def] of options)prefs[id]=def;refresh()};
 box.querySelector('#apply').onclick=()=>{box.hidden=true};
 for(const btn of document.querySelectorAll('.comfort'))btn.onclick=()=>{box.hidden=false;$('#apply').focus()};
 box.addEventListener('keydown',e=>{if(e.key==='Escape'){box.hidden=true;e.stopPropagation()}if(e.key==='Tab'){
 const items=box.querySelectorAll('button,input');
 if(e.shiftKey&&e.target===items[0]){e.preventDefault();items[items.length-1].focus()}
 if(!e.shiftKey&&e.target===items[items.length-1]){e.preventDefault();items[0].focus()}
 }});
 refresh();return prefs
}
