// The photograph is the release camera in tools/bay.cjs, "overview".
// Each pair shares a court number. Even sockets point north, odd south.
window.createOpenCourt=function(parent,choose,confirm){
 const root=document.createElement('section');
 root.className='ocourt';root.hidden=true;
 root.setAttribute('aria-label','白塔中学选场');
 const number=i=>String(i+1).padStart(2,'0');
 const label=i=>i===-1?'随机半场':number(i>>1)+' 号场 · '+(i%2?'南篮':'北篮');
 const crown='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 20V4m1 1h14l-3 5 3 5H5"/></svg>';
 const mix='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3"><path d="M2 6h3c6 0 8 12 13 12h3m-4-4 4 4-4 4M2 18h3q2 0 4-3m4-6q2-3 5-3h3m-4-4 4 4-4 4"/></svg>';
 const check='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3"><path d="m3 12 6 6L21 6"/></svg>';
 const player=(type,title)=>`<div class="ct-player ${type}">
   <span class="ct-face"></span><div class="ct-id">
     <span class="ct-role">${title}<b></b></span><strong></strong><div class="ct-pick"></div>
   </div><span class="ct-ready">${check}</span>
 </div>`;
 root.innerHTML=`
 <div class="ct-stage">
   <div class="ct-head">
     <div><div class="ct-brand"><i></i> RIMSHIFT &nbsp; / &nbsp; COURTS</div><h2>选择半场</h2></div>
     <div class="ct-meta">${crown}<b>白塔中学</b><span></span></div>
   </div>
   <div class="ct-main">
     <div class="ct-left">
       <div class="ct-map" role="group" aria-label="14 个球场，每场上方为北篮，下方为南篮">
         <div class="ct-image"></div>
         <div class="ct-north">北篮 &nbsp; / &nbsp; 方正楼 · 图书馆</div>
         <div class="ct-south">南篮 &nbsp; / &nbsp; 鹤鸣楼</div>
         <div class="ct-compass"><b>N</b><svg viewBox="0 0 30 33"><path fill="currentColor" d="M15 0 1 32l14-7Z"/><path fill="#ffffff85" d="M15 0 29 32l-14-7Z"/></svg></div>
       </div>
       <div class="ct-guide"><span></span><span class="ct-hint"></span></div>
     </div>
     <div class="ct-side">
       <div class="ct-versus">${player('ct-attack','进攻方')}${player('ct-defense','防守方')}</div>
       <div class="ct-state" role="status"></div>
       <div class="ct-actions">
         <button type="button" class="ct-random" data-spot="-1">${mix}随机半场</button>
         <button type="button" id="courtConfirm"><span>开始比赛</span><i>»</i></button>
       </div>
     </div>
   </div>
 </div>`;
 parent.appendChild(root);
 const one=s=>root.querySelector(s),map=one('.ct-map'),random=one('.ct-random'),start=one('#courtConfirm');
 const hint=one('.ct-hint'),players=[one('.ct-attack'),one('.ct-defense')];
 const halves=[];
 let last,current,hover=-1;
 // Projected corners in the 1280 × 720 aerial still. The centre aisle has
 // extra width. Trapezoids follow the perspective of each marked sideline.
 const edges=[
   [[181,298],[315,434],[455,573],[612,730],[738,856],[864,982],[990,1108]],
   [[172,292],[309,430],[451,571],[611,732],[740,860],[868,989],[995,1116]],
   [[170,291],[308,429],[451,571],[611,732],[741,861],[868,990],[996,1117]],
   [[161,284],[302,426],[446,570],[611,735],[743,866],[873,997],[1004,1126]]
 ];
 function area(node,x,y,w,h){
   Object.assign(node.style,{left:(x-80)/11.2+'%',top:(y-102)/6.18+'%',width:w/11.2+'%',height:h/6.18+'%'})
 }
 function setHint(i){
   hover=i;hint.textContent=i>=0?label(i):'14 场  /  28 半场'
 }
 for(let c=0;c<14;c++){
   const col=c%7,row=c>=7?1:0,[a,b]=edges[row*2][col],[d,e]=edges[row*2+1][col];
   const top=row?427:175,bottom=row?658:395,middle=row?541:284;
   const badge=document.createElement('span');
   badge.className='ct-number';badge.textContent=number(c);
   area(badge,(a+b+d+e)/4-19,middle-13,38,26);map.append(badge);
   for(let j=0;j<2;j++){
     const i=c*2+j,button=document.createElement('button');
     button.type='button';button.dataset.spot=i;button.setAttribute('aria-label',label(i));
     button.className='ct-half';button.dataset.end=j?'s':'n';
     const x=j?(a+d)/2:a,right=j?(b+e)/2:b,y=j?middle:top,h=j?bottom-middle:middle-top;
     area(button,x-2,y,right-x+4,h);
     button.style.transform='skewX('+Math.atan((d-a+e-b)/4/h)+'rad)';
     button.innerHTML='<span class="ct-marker"></span>';
     button.onpointerenter=button.onfocus=()=>setHint(i);
     button.onpointerleave=button.onblur=()=>{if(hover===i)setHint(-1)};
     halves.push(button);map.append(button)
   }
 }
 setHint(-1);
 const options=[...halves,random];
 for(const b of options)b.onclick=()=>{if(!root.hidden&&current.seat>=0)choose(+b.dataset.spot)};
 start.onclick=()=>{if(!root.hidden&&!start.disabled)confirm()};
 map.onkeydown=e=>{
   const dir={ArrowUp:-7,ArrowDown:7,ArrowLeft:-1,ArrowRight:1}[e.key];
   if(!dir||!e.target.matches('.ct-half'))return;
   e.preventDefault();e.stopPropagation();
   const id=+e.target.dataset.spot;
   const toGrid=i=>Math.floor(i/14)*14+i%2*7+Math.floor(i%14/2);
   const from=toGrid(id),to=from+dir;
   if(to<0||to>=28||(Math.abs(dir)===1&&Math.floor(from/7)!==Math.floor(to/7)))return;
   halves[Math.floor(to/14)*14+to%7*2+Math.floor(to%14/7)].focus()
 };
 function show(state){
   if(!state)return;
   const {seat,winner,picks,solo,ready,dusk}=state;
   current=state;
   const key=JSON.stringify([seat,winner,picks,solo,ready,dusk,state.players.map(p=>[p.name,p.avatar])]);
   if(key===last&&!root.hidden)return;
   last=key;
   const watch=seat<0;
   const compatible=picks.every(i=>i!=null)&&(picks.includes(-1)||picks[0]===picks[1]);
   const common=compatible?Math.max(...picks):null;
   root.dataset.role=watch?'watch':seat===winner?'attack':'defense';
   root.classList.toggle('ct-dusk',!!dusk);
   root.classList.toggle('ct-agreed',compatible);
   one('.ct-meta span').textContent=dusk?'黄昏傍晚　18:40':'晴天下午　16:40';
   one('.ct-guide span').textContent=watch?'观战中，等待双方选场':'点击上半场选北篮，下半场选南篮';
   for(const option of options){
     const n=+option.dataset.spot;
     const status=common===n?'both':picks[winner]===n?'attack':picks[1-winner]===n?'defense':'';
     option.dataset.mark=status;option.disabled=watch;
     option.setAttribute('aria-pressed',String(seat>=0&&picks[seat]===n));
     const marker=option.querySelector('.ct-marker');
     if(marker)marker.textContent=({both:'✓',attack:'攻',defense:'守'})[status]||''
   }
   players.forEach((card,k)=>{
     const i=k?1-winner:winner,{avatar:id,name}=state.players[i];
     const photo=card.querySelector('.ct-face');
     photo.className='ct-face '+(id===6?'kaiLogo':'portrait');
     photo.style.setProperty('--x',id%3*50+'%');
     photo.style.setProperty('--y',Math.floor(id/3)*100+'%');
     photo.textContent=id===6?'07':'';
     card.querySelector('strong').textContent=name;
     card.querySelector('b').textContent=i===seat?'你':solo?'电脑':'';
     card.querySelector('.ct-pick').textContent=picks[i]==null?(solo&&i!==seat?'跟随选择':'未选场地'):label(picks[i]);
     card.querySelector('.ct-ready').hidden=!ready[i];
   });
   const mine=picks[seat],both=compatible&&common===-1;
   one('.ct-state').textContent=watch?(compatible?(both?'双方选择随机半场':label(common)):'等待双方选择同一半场'):
     compatible?(ready[seat]?'已确认，等待对方开始':both?'开赛时随机抽取一个半场':label(common)+'　已选定'):
     solo?'选择一个半场，或直接随机':mine==null?'与对手选同一半场，随机可跟随对手':
     picks[1-seat]==null?'等待对方选择半场':'双方选择不同，请改选或选随机';
   one('.ct-actions').hidden=watch;
   start.disabled=!compatible||watch;
   start.querySelector('span').textContent=ready[seat]?'取消确认':'开始比赛';
   root.hidden=false
 }
 function hide(){
   root.hidden=true;last=current=null;setHint(-1)
 }
 return {show,hide}
};
