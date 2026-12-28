// Triangle/sphere distance, including between ring vertices. No WebGL needed.
const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
global.window=global;process.chdir(require('node:path').join(__dirname,'..'));
vm.runInThisContext(fs.readFileSync('vendor/three.min.js','utf8'));require('../src/roster.js');require('../src/hands.js');
const {root,pose,setSkin}=createHands(),V=(...n)=>new THREE.Vector3(...n),tri=new THREE.Triangle(),p=V(),center=V();
const closest={},lens=V();let seed=72817;
const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
function check(tag,args){
 const ball=pose(args);root.updateMatrixWorld(true);
 root.children.forEach((m,part)=>{
   const g=m.geometry,vs=g.attributes.position.array,morph=g.morphAttributes.position?.[0]?.array,k=m.morphTargetInfluences?.[0]||0;
   if(part&1){
     for(let i=23*40;i<24*40;i++){
       lens.fromArray(vs,i*3).applyMatrix4(m.matrixWorld);
       assert(lens.z>0,'visible arm end '+lens.toArray())
     }
   }
   if(args.defend&&!args.snatch)return;
   m.worldToLocal(center.copy(ball));
   if(center.length()>.37&&!(part&1))return;
   const inds=g.index.array;
   function get(v,i){
     const j=inds[i]*3;
     v.fromArray(vs,j);
     if(k){v.x+=(morph[j]-v.x)*k;v.y+=(morph[j+1]-v.y)*k;v.z+=(morph[j+2]-v.z)*k}
   }
   let d2=.24**2,w;
   for(let i=0;i<inds.length;i+=3){
     get(tri.a,i);if(tri.a.distanceToSquared(center)>.29**2)continue;
     get(tri.b,i+1);get(tri.c,i+2);tri.closestPointToPoint(center,p);
     const dist=p.distanceToSquared(center);
     if(dist<d2){d2=dist;w=inds[i]}
   }
   const key=tag+(part&1?'Arm':'Palm'),mm=(Math.sqrt(d2)-.12)*1e3;
   if(!closest[key]||mm<closest[key].mm)closest[key]={mm,part,w,args};
 })
}
for(let s of [-1,1])for(let i=0;i<=30;i++){
 const u=i/30;setSkin(i%6);
 const r={hand:i%2?s:-s,side:s,gather:u,speed:.83,dribble:random()};
 for(const style of ['glide','high','finger','low'])check(style,{...r,progress:u,layup:{style,side:s}});
 check('fake',{...r,show:1,showSide:r.hand,gather:u*.85});
 check('swat',{defend:true,block:1-u,swipe:{hit:V(.31*s,.3,-.67),side:s,down:u,weight:Math.sin(Math.PI*u)}});
 check('steal',{defend:true,snatch:{side:s,pull:u,reach:1,center:V(s*(.218-.294*u),-.098-.033*u+.136*Math.sin(Math.PI*u),-.665+.197*u)}});
}
for(let i=0;i<460;i++)check('cross',{t:random()*27,dash:random(),side:random()*2-1,gather:random(),hand:i%3===0?1:i%3===1?-1:random()*2-1,speed:random(),dribble:random()});
console.table(Object.fromEntries(Object.entries(closest).map(([k,v])=>[k,{mm:+v.mm.toFixed(3),part:v.part,vertex:v.w}])));
for(const v of Object.values(closest))if(v.mm<0)console.log(JSON.stringify(v));
assert(Object.values(closest).every(v=>v.mm>=0));
