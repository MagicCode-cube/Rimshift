'use strict';
const http=require('node:http'),fs=require('node:fs'),os=require('node:os');
const {randomInt}=require('node:crypto');
const {WebSocket,WebSocketServer}=require('ws');
const rooms=new Map();
let upstream;
// Guests can serve their own trusted local game files and forward only
// match traffic to the host. The destination is fixed by the launcher.
function bridge(client){
 const peer=new WebSocket(upstream,{maxPayload:4096,handshakeTimeout:6000});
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
 if(!/^\/(index\.html|style\.css|src\/[\w-]+\.js|vendor\/three\.min\.js)$/.test(file)){
   res.writeHead(404).end();return;
 }
 fs.readFile(__dirname+file,(err,data)=>{
   if(err)return res.writeHead(404).end();
   const type=file.endsWith('.js')?'text/javascript':file.endsWith('.css')?'text/css':'text/html';
   res.writeHead(200,{'Content-Type':type+'; charset=utf-8','Cache-Control':'no-cache'}).end(data);
 });
});
const wss=new WebSocketServer({server,path:'/match',maxPayload:2048});
function send(ws,msg){if(ws.readyState===1)ws.send(JSON.stringify(msg))}
function broadcast(room,msg){for(const p of room.players)send(p,msg)}
function round(room){
 room.turn++;
 room.players.forEach((p,i)=>send(p,{type:'round',turn:room.turn,attack:i===room.owner,score:[room.score[i],room.score[1-i]]}));
}
function start(room){
 Object.assign(room,{turn:0,owner:0,score:[0,0],paused:false,done:false});
 round(room);
}
function enter(ws,m){
 let room=rooms.get(m.code);
 if(m.type==='create'){
   let code;
   do{code=String(randomInt(100000,1000000))}while(rooms.has(code));
   room={code,players:[]};rooms.set(code,room);
 }else if(m.type!=='join'||!room||room.players.length!==1){
   return send(ws,{type:'error',message:room?'房间已满':'房间不存在，请核对房间码'});
 }
 ws.room=room;room.players.push(ws);
 if(room.players.length===1)send(ws,{type:'waiting',code:room.code});
 else start(room);
}
wss.on('connection',(ws,req)=>{
 if(req.headers.origin && !['http://','https://'].some(s=>req.headers.origin===s+req.headers.host))return ws.close();
 ws.on('error',()=>ws.terminate());
 ws.alive=true;
 ws.on('pong',()=>ws.alive=true);
 if(upstream)return bridge(ws);
 ws.on('message',(raw,binary)=>{
   if(binary){
     const room=ws.room;
     if(!ws.mic||raw.length!==640||!room?.turn||rooms.get(room.code)!==room)return;
     const peer=room.players[1-room.players.indexOf(ws)];
     if(peer.readyState===1&&peer.bufferedAmount<4096)peer.send(raw);
     return;
   }
   let m;
   try{m=JSON.parse(raw)}catch{return}
   if(!m||typeof m!=='object')return;
   const r=ws.room;
   if(!r)return enter(ws,m);
   if(!r.turn||rooms.get(r.code)!==r)return;
   if(m.type==='mic'&&typeof m.on==='boolean'){
     ws.mic=m.on;
     send(r.players[1-r.players.indexOf(ws)],{type:'mic',on:m.on});
     return;
   }
   // A pause may cross the possession change on the wire.
   if(m.turn!==r.turn&&m.type!=='pause')return;
   const i=r.players.indexOf(ws);
   if(m.type==='ready'&&(r.paused||r.done)){
     ws.ready=true;
     if(r.players.every(p=>p.ready)){
       r.players.forEach(p=>p.ready=false);
       if(r.done)start(r);
       else {r.paused=false;broadcast(r,{type:'resume'})}
     }
   }else if(!r.done&&!r.paused){
     if(m.type==='pause'){
       r.paused=true;broadcast(r,{type:'pause'});
     }else if(m.type==='next'&&i===r.owner&&[0,2,3].includes(m.points)){
       r.score[i]+=m.points;
       if(r.score[i]>=11){
         r.done=true;
         r.players.forEach((p,j)=>send(p,{type:'done',score:[r.score[j],r.score[1-j]]}));
       }else{r.owner=1-i;round(r)}
     }else if(m.type==='state'&&Array.isArray(m.data)&&m.data.length===25&&
       m.data.every(n=>Number.isFinite(n)&&Math.abs(n)<10000)){
       const peer=r.players[1-i];
       if(peer.bufferedAmount<32768)send(peer,{type:'state',data:m.data});
     }
   }
 });
 ws.on('close',()=>{
   const r=ws.room;
   if(!r||rooms.get(r.code)!==r)return;
   rooms.delete(r.code);
   for(const p of r.players)if(p!==ws){send(p,{type:'left'});p.close()}
 });
});
setInterval(()=>{
 for(const ws of wss.clients){
   if(!ws.alive)ws.terminate();
   else {ws.alive=false;ws.ping()}
 }
},5000).unref();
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

