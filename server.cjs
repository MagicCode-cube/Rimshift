'use strict';
const http=require('node:http'),fs=require('node:fs'),os=require('node:os');
const {randomInt}=require('node:crypto');
const {WebSocket,WebSocketServer}=require('ws');
const rooms=new Map();
let upstream;
// Guests can serve their own trusted local game files and forward only
// match traffic to the host. The destination is fixed by the launcher.
function bridge(client){
 const peer=new WebSocket(upstream,{maxPayload:1048576,handshakeTimeout:6000});
 const pending=[];
 peer.on('open',()=>{for(const [data,binary] of pending)peer.send(data,{binary});pending.length=0});
 client.on('message',(data,binary)=>{
   if(peer.readyState===0&&pending.length<4)pending.push([data,binary]);
   else if(peer.readyState===1)peer.send(data,{binary});
 });
 peer.on('message',(data,binary)=>{
   if(client.readyState===1)client.send(data,{binary});
 });
 peer.on('error',()=>client.close());
 peer.on('close',()=>client.close());
 client.on('close',()=>peer.close());
}
const server=http.createServer((req,res)=>{
 const file=req.url.split('?')[0].replace(/^\/$/,'/index.html');
 if(!/^\/(index\.html|(style|opening|open-coin|open-court)\.css|src\/[\w-]+\.js|vendor\/three\.min\.js|vendor\/players\.png|art\/(sunset-bay|clover-vale|baita|baita-dusk|baita-overview)\.jpg)$/.test(file)){
   res.writeHead(404).end();return;
 }
 fs.readFile(__dirname+file,(err,data)=>{
   if(err)return res.writeHead(404).end();
   const type=file.endsWith('.jpg')?'image/jpeg':file.endsWith('.png')?'image/png':file.endsWith('.js')?'text/javascript':file.endsWith('.css')?'text/css':'text/html';
   res.writeHead(200,{'Content-Type':type+'; charset=utf-8','Cache-Control':'no-cache'}).end(data);
 });
});
const wss=new WebSocketServer({server,path:'/match',maxPayload:2048});
function send(ws,msg){if(ws?.readyState===1)ws.send(JSON.stringify(msg))}
function broadcast(r,msg){for(const p of r.players)send(p.ws,msg)}
// Seats outlive sockets. Only the first two seats can control a match.
const grace=Number(process.env.RIMSHIFT_GRACE_MS)||30000;
// Keep the playing queue and the standings independent. The last tie breaker
// retains the belt on a dead tie, even after the queue rotates.
function standings(r){
 const order=r.players.slice().sort((a,b)=>b.wins-a.wins||b.total-a.total||
   (b.blocks+b.steals)-(a.blocks+a.steals)||b.plays-a.plays||
   Number(b.id===r.champion)-Number(a.id===r.champion)||a.id-b.id);
 r.champion=order[0]?.wins?order[0].id:null;
 return order.map(p=>p.id)
}
function roster(r){
 const ranking=standings(r);
 const remaining=Math.max(0,(r.openingEnd||0)-Date.now());
 const members=r.players.map(({id,name,avatar,ready,mic,ws,wins,total,blocks,steals,plays})=>
   ({id,name,avatar,ready,mic,online:!!ws,wins,total,blocks,steals,plays}));
 for(const p of r.players)send(p.ws,{type:'roster',code:r.code,self:p.id,members,turn:r.turn,
   ranking,champion:r.champion,spot:r.spot,dusk:r.dusk,faces:r.faces,landed:r.landed,picks:r.picks,remaining,
   court:r.court,phase:r.phase,notice:r.notice,continuing:r.continuing,score:r.score,owner:r.owner});
}
function watch(r,p){
 send(p.ws,{type:'watch',turn:r.turn,score:r.score,owner:r.owner,paused:r.phase==='paused',states:r.states,motion:r.motion});
}
function round(r,fresh=false){
 r.turn++;r.states=[null,null];r.motion=[null,null];
 r.action={};
 r.players.forEach((p,i)=>{
   if(i>=2)return watch(r,p);
   send(p.ws,{type:'round',turn:r.turn,fresh,attack:i===r.owner,score:[r.score[i],r.score[1-i]]});
 });
}
function roomScreen(r,notice,continuing=false){
 clearOpeningClock(r);
 r.faces=r.picks=r.landed=undefined;
 r.turn++;r.phase='room';r.notice=notice;r.continuing=continuing;
 if(!continuing){r.score=[0,0];r.owner=0}
 r.players.forEach(p=>p.ready=false);
 roster(r);
}
function begin(r,paused=false){
 r.phase='live';r.notice='';r.continuing=false;
 r.players.forEach(s=>s.ready=false);
 roster(r);
 if(paused)broadcast(r,{type:'resume'});
 else round(r,true);
}
function opening(r){return ['coin','flip','pick'].includes(r.phase)}
function connected(r){return r.players.length>=2&&r.players[0].ws&&r.players[1].ws}
function clearOpeningClock(r){
 clearTimeout(r.openingTimer);
 r.openingTimer=undefined;r.openingEnd=0
}
function openingClock(r,ms){
 clearOpeningClock(r);
 r.openingEnd=Date.now()+ms;
 r.openingTimer=setTimeout(()=>advanceOpening(r),ms);
 r.openingTimer.unref()
}
function advanceOpening(r){
 // Keep an expired deadline while disconnected. Rejoin advances once
 // without extending the choice window or rerolling a settled result.
 if(!connected(r)){r.openingTimer=undefined;return roster(r)}
 clearOpeningClock(r);
 if(r.phase==='flip'){
   if(r.court!=='baita')return begin(r);
   r.phase='pick';r.pickStart=++r.turn;return roster(r);
 }
 if(r.phase!=='coin')return;
 if(r.faces[0]===null)r.faces[0]=r.faces[1]===null?randomInt(2):1-r.faces[1];
 if(r.faces[1]===null)r.faces[1]=1-r.faces[0];
 r.phase='flip';r.turn++;r.landed=randomInt(2);
 r.owner=r.faces[0]===r.faces[1]?randomInt(2):r.faces.indexOf(r.landed);
 openingClock(r,4000);
 roster(r)
}
function coin(r,i,face){
 if(r.phase!=='coin'||(face!==0&&face!==1)||r.faces[i]===face)return;
 if(Date.now()>=r.openingEnd)return;
 r.faces[i]=face;
 if(r.faces[1-i]===null||!connected(r))return roster(r);
 advanceOpening(r)
}
function pick(r,i,spot){
 if(r.phase!=='pick'||!Number.isInteger(spot)||spot< -1||spot>27||r.picks[i]===spot)return;
 r.picks[i]=spot;
 // A confirmation applies only to the selection that was seen.
 r.turn++;r.players.forEach(p=>p.ready=false);
 roster(r);
}
function ready(r,p,m){
 if(!['room','paused','pick'].includes(r.phase)||m.phase!==r.phase||typeof m.on!=='boolean')return;
 if(r.phase==='pick'){
   const [a,b]=r.picks;
   if(a===null||b===null||(a!==b&&a!==-1&&b!==-1))return;
 }
 p.ready=m.on;
 if(!connected(r)||!r.players.slice(0,2).every(s=>s.ready))return roster(r);
 if(r.phase==='paused'||r.continuing)return begin(r,r.phase==='paused');
 if(r.phase==='pick'){
   const selected=Math.max(...r.picks);
   r.spot=selected!==-1?selected:r.spot==null?randomInt(28):(r.spot+1+randomInt(27))%28;
   return begin(r)
 }
 r.turn++;r.phase='coin';r.notice='';r.landed=null;
 r.picks=[null,null];r.faces=[null,null];
 openingClock(r,10000);
 r.box=[0,1].map(()=>({blocks:0,steals:0,plays:0}));
 r.players.forEach(s=>s.ready=false);
 roster(r)
}
function finish(r){
 const [a,b]=r.players,winner=r.players[r.owner];
 // Only completed matches count. A disconnect cannot bank partial stats.
 winner.wins++;
 for(const [i,p] of [a,b].entries()){
   p.total+=r.score[i];
   for(const key of ['blocks','steals','plays'])p[key]+=r.box[i][key]
 }
 const summary=a.name+'  '+r.score.join(' : ')+'  '+b.name+'　·　'+winner.name+' 留场';
 const [loser]=r.players.splice(1-r.owner,1);
 r.players.push(loser);
 roomScreen(r,summary);
}
function remove(r,p){
 const i=r.players.indexOf(p);
 if(i<0)return;
 clearTimeout(p.timer);
 r.players.splice(i,1);
 if(!r.players.length){clearOpeningClock(r);return rooms.delete(r.code)}
 if(i>=2)return roster(r);
 roomScreen(r,p.name+' 已离开'+(r.players.length>1?'，场上席位已更新':'，可继续邀请好友'));
}
function interrupt(r,p){
 if(r.players.indexOf(p)>=2)return roster(r);
 if(opening(r)||(r.phase==='room'&&!r.continuing)){p.ready=false;return roster(r)}
 // The client owns the flight simulation. Never award an uncommitted shot.
 roomScreen(r,'连接中断，保留已结算比分。双方准备后从本次球权重新开球。',true);
}
function enter(ws,m){
 let r=rooms.get(m.code),p;
 const error=message=>send(ws,{type:'error',message});
 if(m.type==='rejoin'){
   p=r?.players.find(s=>s.token===m.token);
   if(!p)return error('席位已过期，请重新输入房间码加入。');
   // A duplicated tab may inherit sessionStorage. Never displace a live player.
   if(p.ws)return send(ws,{type:'busy'});
   clearTimeout(p.timer);
   p.mic=false;p.ready=false;
 }else{
   const name=typeof m.name==='string'?m.name.normalize('NFKC').trim():'';
   if(!/^[\p{L}\p{N}_-]{1,12}$/u.test(name))return error('用户名需为 1–12 个文字、数字、下划线或短横线。');
   if(m.type==='create'){
     let code;
     do{code=String(randomInt(100000,1000000))}while(rooms.has(code));
     r={code,court:['vale','baita'].includes(m.court)?m.court:'bay',dusk:m.court==='baita'&&m.dusk===true,
       players:[],turn:0,serial:0,phase:'room',notice:'',score:[0,0],owner:0};
     rooms.set(code,r);
   }else if(m.type!=='join'||!r)return error('房间不存在，请核对房间码');
   if(r.players.some(s=>s.name.toLowerCase()===name.toLowerCase()))return error('房内已有同名玩家，请返回菜单修改用户名。');
   const avatar=Number.isInteger(m.avatar)&&m.avatar>=0&&m.avatar<6?m.avatar:0;
   p={id:++r.serial,name,avatar,ready:false,mic:false,wins:0,total:0,blocks:0,steals:0,plays:0,token:require('node:crypto').randomUUID()};
   r.players.push(p);
 }
 ws.room=r;ws.seat=p;p.ws=ws;
 send(ws,{type:'ticket',code:r.code,token:p.token,grace});
 if(r.openingEnd&&connected(r)&&(Date.now()>=r.openingEnd||
   (r.phase==='coin'&&r.faces.every(face=>face!==null)))){
   return advanceOpening(r)
 }
 roster(r);
 if(r.phase==='live'||r.phase==='paused')watch(r,p);
}
wss.on('connection',(ws,req)=>{
 if(req.headers.origin&&!['http://','https://'].some(s=>req.headers.origin===s+req.headers.host))return ws.close();
 ws.on('error',()=>ws.terminate());
 ws.misses=0;
 ws.on('pong',()=>ws.misses=0);
 if(upstream)return bridge(ws);
 ws.on('message',(raw,binary)=>{
   const r=ws.room,p=ws.seat;
   if(r&&(!p||p.ws!==ws))return;
   if(binary){
     if(!p?.mic||raw.length!==640)return;
     const frame=Buffer.allocUnsafe(644);
     frame.writeUInt32LE(p.id);raw.copy(frame,4);
     for(const peer of r.players){
       if(peer!==p&&peer.ws?.readyState===1&&peer.ws.bufferedAmount<16384)peer.ws.send(frame);
     }
     return;
   }
   let m;
   try{m=JSON.parse(raw)}catch{return}
   if(!m||typeof m.type!=='string')return;
   if(!r)return enter(ws,m);
   if(m.type==='ping')return send(ws,{type:'pong'});
   if(m.type==='leave'){ws.seat=null;remove(r,p);ws.close();return}
   if(m.type==='mic'&&typeof m.on==='boolean'){
     p.mic=m.on;broadcast(r,{type:'mic',id:p.id,on:m.on});return;
   }
   const i=r.players.indexOf(p);
   if(i<0||i>=2)return;
   if(m.type==='pause'&&r.phase==='live'&&(m.turn===r.turn||m.turn===r.turn-1)){
     r.phase='paused';broadcast(r,{type:'pause'});roster(r);return;
   }
   // Simultaneous choices commute. Confirmations must match the latest
   // revision so neither player can approve an unseen change.
   if(m.type==='pick'&&Number.isInteger(m.turn)&&m.turn>=r.pickStart&&m.turn<=r.turn)return pick(r,i,m.spot);
   if(m.turn!==r.turn)return;
   if(m.type==='ready')return ready(r,p,m);
   if(m.type==='coin')return coin(r,i,m.face);
   if(m.type==='cancel'&&opening(r))return roomScreen(r,p.name+' 已取消开局');
   if(m.type==='yield'&&r.phase==='room'&&r.players.length>2){
     r.players.push(...r.players.splice(i,1));return roomScreen(r,p.name+' 已让位，排到队尾');
   }
   if(r.phase!=='live')return;
   if(m.type==='next'&&i===r.owner&&[0,2,3].includes(m.points)){
     const result=r.states[i]?.[19];
     if(m.points){
       if(r.action.highlight)r.box[i].plays++
     }else if(result===5)r.box[1-i].blocks++;
     else if(result===6||result===7)r.box[1-i].steals++;
     r.score[i]+=m.points;
     if(r.score[i]>=11)finish(r);
     else{r.owner=1-i;round(r)}
   }else if(m.type==='state'&&Array.isArray(m.data)&&m.data.length===31&&
     m.data.every(n=>Number.isFinite(n)&&Math.abs(n)<10000)){
     r.states[i]=m.data;
     // Optional spectator cues. Keep the 31-field player snapshot compatible.
     const motion=r.motion[i]=Array.isArray(m.motion)&&m.motion.length===5&&
       m.motion.every(n=>Number.isFinite(n)&&Math.abs(n)<10000)?m.motion:null;
     // Observe actions only until release. A step-back must lead into the
     // shot, a fake must lead into a drive. No points for spamming inputs.
     if(i===r.owner&&!r.action.released){
       const a=r.action,d=m.data;
       if(motion?.[1]>0)a.fake=d[7];
       if(motion?.[2]>0)a.back=d[7];
       if(d[10]>0&&a.fake>=d[7]&&a.fake-d[7]<1.1)a.cut=d[7];
       if(d[13]){
         a.released=true;
         a.highlight=motion?.[0]===4||(a.back>=d[7]&&a.back-d[7]<1.5)||
           (a.cut>=d[7]&&a.cut-d[7]<2)
       }
     }
     const stamp=Number.isSafeInteger(m.stamp)&&m.stamp>=0?m.stamp:undefined;
     const state=JSON.stringify({type:'state',seat:i,data:m.data,motion,stamp});
     for(const peer of r.players){
       if(peer!==p&&peer.ws?.readyState===1&&peer.ws.bufferedAmount<(m.data[19]?16384:6144))peer.ws.send(state);
     }
   }
 });
 ws.on('close',()=>{
   const r=ws.room,p=ws.seat;
   if(!p||p.ws!==ws)return;
   p.ws=null;p.mic=p.ready=false;
   p.timer=setTimeout(()=>remove(r,p),grace);
   p.timer.unref();
   interrupt(r,p);
 });
});
// Check every three seconds. A dead socket is removed in 9–12 seconds,
// well inside the reconnect reservation on a client that lost transport.
setInterval(()=>{
 for(const ws of wss.clients){
   if(ws.misses>=3)ws.terminate();
   else if(ws.readyState===1){ws.misses++;ws.ping()}
 }
},3000).unref();
if(require.main===module&&process.argv[2]==='--guest'){
 const prompt=require('node:readline').createInterface({input:process.stdin,output:process.stdout});
 prompt.question('Host LAN address (http://192.168.1.20:8080): ',input=>{
   prompt.close();
   try{
     const url=new URL(/^https?:\/\//i.test(input)?input.trim():'http://'+input.trim());
     if(!['http:','https:'].includes(url.protocol)||url.username||url.password)throw Error();
     upstream=(url.protocol==='https:'?'wss://':'ws://')+url.host+'/match';
   }catch{console.error('Invalid host address');process.exitCode=1;return}
   server.listen(0,'127.0.0.1',()=>console.log('Guest   http://127.0.0.1:'+server.address().port));
 });
}else if(require.main===module)server.listen(Number(process.env.PORT||8080),'0.0.0.0',()=>{
 const port=server.address().port;
 console.log('RIMSHIFT   http://localhost:'+port);
 for(const list of Object.values(os.networkInterfaces()))for(const ip of list)
   if(ip.family==='IPv4'&&!ip.internal)console.log('LAN        http://'+ip.address+':'+port);
});
module.exports=server;

