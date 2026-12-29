// Local SVG play diagrams keep the handbook usable in offline matches.
function createGuide(root,exit,format){
 const green='#d3fc40',blue='#57dfff',orange='#ff9851',white='#fff8e9',muted='#a9c1d8',navy='#0b1830';
 const text=(x,y,value,color=white,size=17)=>`<text x="${x}" y="${y}" text-anchor="middle" fill="${color}" font-size="${size}" font-weight="800">${value}</text>`;
 const line=(d,color=muted,width=2,dash='')=>`<path d="${d}" fill="none" stroke="${color}" stroke-width="${width}" stroke-dasharray="${dash||'none'}" stroke-linecap="round" stroke-linejoin="round"/>`;
 const circle=(x,y,r,color,fill='none',width=2)=>`<circle cx="${x}" cy="${y}" r="${r}" stroke="${color}" fill="${fill}" stroke-width="${width}"/>`;
 const arrow=(x,y,u,v,color=green)=>`<g transform="translate(${x} ${y}) rotate(${Math.atan2(v-y,u-x)*180/Math.PI})"><path fill="${color}" d="M0 -3H${Math.hypot(v-y,u-x)-18}v-8l21 11 -21 11v-8H0Z"/></g>`;
 const ball=(x,y,r=16)=>`<g transform="translate(${x} ${y}) scale(${r/20}) rotate(-28)">${circle(0,0,20,navy,orange)}${line('M-20 0H20M0 -20V20M-14 -14Q-1 0 -14 14M14 -14Q1 0 14 14',navy,2)}</g>`;
 const player=(x,y,color=green)=>circle(x,y,24,color,navy,3)+text(x,y+7,color===green?'攻':'防',color,20);
 const court=`<g opacity=".5">${line('M26 316V26H414V316M157 26V141H283V26M42 26V76A178 165 0 0 0 398 76V26')}${circle(220,141,41,muted)}</g>`+
 line('M183 47H257M220 47V55',white,5)+circle(220,67,11,orange,navy,4);
 const hoop=line('M314 103H397M326 103L339 148H373L388 103M330 110L362 148M348 103L377 139M378 103L343 147M359 103L334 132',muted,3)+line('M402 25V107',white,7)+line('M315 103H402',orange,7);
 const key=(x,y,k)=>`<rect x="${x-24}" y="${y-22}" width="48" height="44" rx="5" fill="${white}"/>${text(x,y+8,k,navy,23)}`;
 const meter=(n,color)=>[0,1,2].map(i=>`<rect x="${128+i*64}" y="299" width="56" height="15" fill="${i<n?color:'#334461'}"/>`).join('');
 const pages=[
  ['基础','移动与瞄准','跟着视角移动，让准星对准篮筐。',
   court+circle(220,67,25,green)+line('M185 67H201M239 67H255M220 31V45M220 88V102',green,3)+
   arrow(220,211,220,118)+arrow(182,243,87,243)+arrow(258,243,353,243)+
   key(220,243,'W')+key(161,296,'A')+key(220,296,'S')+key(279,296,'D')+text(311,73,'准星',green),
   [['W A S D','W 前进，S 后退。A 和 D 向左右移动。'],['鼠标','鼠标转向。进攻瞄准篮筐，防守面向对手。'],['Esc / P','暂停比赛，可在设置的视角页中调整灵敏度和自动转向。']],
   '自由练习时左右移动，让准星始终对着篮筐。'],
  ['基础','得分与球权','按出手位置计分。弧内 2 分，弧外 3 分。',
   court+text(220,154,'2 分',green,33)+text(220,292,'3 分',orange,33)+line('M42 26V76A178 165 0 0 0 398 76V26',white,4)+ball(115,271,20),
   [['11 分','半场单挑，先达到 11 分获胜。'],['12 秒','每回合从弧顶开始，倒计时结束前要出手。自由练习不限时。'],['换球权','出手后无论进没进都换攻。出界、超时、被抢断或被盖也换球。']],
   '想拿三分，先退到弧外，再找出手机会。'],
  ['进攻','瞄准与跳投','白色指针进入绿区时，松开投篮键。',
   line('M59 260A161 161 0 0 1 381 260','#40526d',22)+line('M249 102A161 161 0 0 1 328 141',green,22)+
   line('M275 145L310 72',white,6)+ball(220,260,35)+text(220,55,'松手',green,23)+text(70,306,'偏早',muted)+text(370,306,'偏晚',muted),
   [['按住左键','瞄准篮筐，按住左键举球。'],['松开左键','看白色指针，在绿色弧段内松手。偏早、偏晚或瞄偏都会影响准度。'],['找空位','对手越近，绿区越窄。被贴防时先后撤，或用假动作骗跳。']],
   '在弧顶连续投三次，先练准星，再练松手时机。'],
  ['进攻','踩拍绿闪','向左、向右或直冲。准星变绿时最省能量。',
   court+player(220,247)+player(220,155,blue)+arrow(194,219,90,123)+arrow(246,219,350,123)+arrow(220,216,220,185,orange)+
   text(86,103,'A',green,25)+text(354,103,'D',green,25)+text(188,197,'W',orange,18)+meter(3,green),
   [['Shift','配合 A 或 D 斜向突破，按住 W 直冲。正面撞上站稳的对手会失衡。'],['看准星','球落地时准星变绿，此时突破耗 1 格，平时耗 2 格。踩准节拍还能短暂扩大投篮绿区。'],['看能量','每回合有 3 格，能量会逐渐恢复。压迫超过 80% 时突破多耗 1 格。']],
   '球落地时按 D + Shift 斜切，避开正面卡位。'],
  ['进攻','换手与假动作','对手起跳就切入，扑得太近就后撤。',
   court+player(220,206)+player(220,121,blue)+ball(173,207)+line('M174 180Q220 132 266 180',orange,3,'5 7')+ball(267,207)+arrow(171,171,101,95)+arrow(220,241,220,306)+text(88,75,'切入',green)+text(278,296,'后撤',green),
   [['Q','换到远离防守者的一侧运球。换手经过身前时，小心被切球。'],['轻点左键','外线轻点假投，诱骗对方起跳。立刻接 Shift 强化突破，基础消耗 1 格。'],['右键','花 1 格急停后撤，可取消突破或举球前半段，短时间内投篮绿区变宽。']],
   '试试轻点左键拜佛，再按 A + Shift 从左侧切入。'],
  ['进攻','上篮与滑翔','保持跑动，面向篮筐点按左键。',
   hoop+line('M76 273Q231 -46 353 95',green,4,'8 9')+ball(76,273,20)+ball(180,112,17)+ball(295,57,14)+
   arrow(112,285,334,285)+text(223,264,'跑动方向',green)+text(302,204,'篮下 3 米内',white,21),
   [['普通上篮','面向篮筐跑进约 3 米内，点左键。游戏会根据切入角度选择终结动作。'],['滑翔上篮','绿闪切近篮筐，在约 4.75 米内接左键，可触发凌空换手。'],['选路线','上篮自动出手，起跳后无法取消。正面举手会干扰落点，侧面也可能被追帽。']],
   '先跑动上篮，再试一次侧向绿闪接左键。'],
  ['防守','站位与举手','站在持球人和篮筐之间，面向持球人。',
   court+player(220,242)+player(220,146,blue)+line('M156 174Q220 196 284 174',blue,5)+arrow(220,210,220,188,orange)+text(328,153,'正面卡位',blue)+
   line('M126 298H314','#40526d',12)+line('M126 298H282',orange,12)+text(220,333,'压迫值',orange),
   [['W A S D','提前站稳，挡住正面直冲。对方被撞停会失衡 0.35 秒，可趁机切球。'],['按住空格','举手干扰跳投和上篮，移动变慢。对方假投时可以保持举手。'],['橙色条','持续贴防会积累压迫，让对手更难投准和踩拍。拉开距离后压迫消退。']],
   '先跟住对方，看准投篮时机再跳。'],
  ['防守','蓝闪与拦截','横移封路。对手绿闪冲来时，正面拦截。',
   court+player(95,248)+arrow(119,223,197,153)+player(319,134,blue)+arrow(286,134,238,134,blue)+circle(215,134,23,blue,navy,3)+
   line('M211 115L203 135H216L211 153L230 128H218L225 115Z',blue,3)+text(308,203,'拦截点',blue)+meter(2,blue),
   [['方向 + Shift','用 WASD 选方向，花 1 格蓝闪。可横移封路、向前贴防或向后回撤。'],['单按 Shift','面对绿闪冲来的对手，近身时原地拦截。前 0.29 秒内截中可直接夺球。'],['收招','按早会暂时难以移动。蓝闪期间停止回能，平时正面跟紧对手回能更快。']],
   '对手还在普通运球时先跟防，看到绿闪再反制。'],
  ['防守','抓时机切球','盯住运球侧，球落地前就要准备伸手。',
   line('M48 244H392',muted,3)+line('M62 62Q131 76 220 224Q309 76 378 62',muted,3,'6 8')+
   circle(220,224,41,blue,'#57dfff18',3)+ball(62,62,18)+ball(145,123,18)+ball(220,224,19)+ball(378,62,18)+
   arrow(315,184,262,212,blue)+text(337,165,'切球',blue,21)+text(220,307,'落球窗口',blue,22),
   [['右键','面向持球人，靠近运球侧，花 1 格主动抢断。成功直接换球权。'],['看球','抓落球、换手、刚举球或撞停失衡的瞬间。对手绿闪时改用 Shift。'],['别连按','按下约 0.07 秒后生效，窗口约 0.17 秒。动作共 0.58 秒，期间不能立即封盖。']],
   '球在远侧就先跟防，等对手把球换到你面前。'],
  ['防守','封盖与追帽','蓝闪接左键，沿位移方向飞身扑盖。',
   hoop+line('M57 239Q217 -38 353 97',green,4,'6 8')+ball(57,239,18)+ball(173,96,19)+
   player(309,260,blue)+arrow(286,232,191,120,blue)+circle(173,96,33,blue,'none',3)+text(124,46,'封盖点',blue,20)+text(193,300,'飞扑路线',blue,19),
   [['左键','贴近对手，看到真实出手再起跳。原地封盖免费，跳空后约 0.72 秒行动受限。'],['Shift → 左键','蓝闪后约 0.21 秒内点左键，转为飞扑，共耗 1 格。可从侧面追帽。'],['球已离手','刚离手时还有机会。对准上升中的篮球，封盖成功就能夺回球权。']],
   '对手运球按右键，绿闪按 Shift，投篮按左键。'],
  ['联机','自由观战与车轮战','10 秒内选正反面，同面随机先攻。白塔需双方确认半场。',
   court+player(145,152)+player(253,109,blue)+ball(181,140)+
   arrow(323,280,279,212,blue)+circle(337,297,26,blue,navy,3)+text(337,303,'你',blue)+text(158,306,'自由镜头',white,21),
   [['车轮战','第三人起自动观战。先得 11 分者留场，败者排到队尾，赛后回房，双方点准备开赛。'],['观战镜头','F 切换跟拍和自由镜头。WASD 移动，鼠标转向，Q 降 E 升，Shift 加速，R 复位。'],['房间语音','V 开关自己的麦克风，M 静音或恢复其他人。观战和上场都能通话。']],
   '观战时按 Esc 查看队列，不会暂停比赛。']
 ];
 const find=id=>root.querySelector('#'+id);
 const prev=find('guidePrev'),next=find('guideNext'),lesson=find('lesson');
 let current=0;
 const pad=value=>String(value).padStart(2,'0');
 const tabs=pages.map((page,i)=>{
   const button=document.createElement('button');
   button.textContent=pad(i+1);
   button.title=page[1];button.setAttribute('aria-label',`第 ${i+1} 页，${page[1]}`);
   button.onclick=()=>show(i);
   find('chapters').append(button);
   return button
 });
 function show(index){
   current=index;
   const [section,title,caption,diagram,rows,tip]=pages[index];
   const describe=text=>format(text,section==='防守'?'defense':section==='联机'?'watch':'attack');
   root.parentElement.style.setProperty('--accent',section==='防守'?blue:green);
   lesson.innerHTML=`<figure><svg viewBox="0 0 440 350" aria-hidden="true">
     <defs><pattern id="playGrid" width="22" height="22" patternUnits="userSpaceOnUse"><path d="M22 0H0V22" fill="none" stroke="#92c5ff" opacity=".11"/></pattern></defs>
     <rect width="440" height="350" fill="url(#playGrid)"/>${diagram}</svg><figcaption>${describe(caption)}</figcaption></figure>
     <article><small>${section}　 /　 ${pad(index+1)} OF ${pad(pages.length)}</small><h3>${title}</h3>
     ${rows.map(([key,desc])=>`<p><kbd>${describe(key)}</kbd><span>${describe(desc)}</span></p>`).join('')}
     <aside><b>试一试</b>${describe(tip)}</aside></article>`;
   tabs.forEach((tab,i)=>tab.setAttribute('aria-current',i===index?'step':'false'));
   prev.disabled=index===0;
   next.textContent=index===pages.length-1?'完成　✓':'下一页　→';
   root.parentElement.scrollTop=0
 }
 prev.onclick=()=>show(Math.max(0,current-1));
 next.onclick=()=>current===pages.length-1?exit():show(current+1);
 return {
   open(){show(0);next.focus({preventScroll:true})},
   key(e){
     if(e.key!=='ArrowLeft'&&e.key!=='ArrowRight')return;
     e.preventDefault();
     show(Math.max(0,Math.min(pages.length-1,current+(e.key==='ArrowLeft'?-1:1))))
   }
 }
}
