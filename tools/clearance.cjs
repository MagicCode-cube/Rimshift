const assert=require('node:assert/strict'),fs=require('node:fs'),vm=require('node:vm');
global.window=global;process.chdir(require('node:path').join(__dirname,'..'));
vm.runInThisContext(fs.readFileSync('vendor/three.min.js','utf8'));require('../src/hands.js');
const {root,pose}=createHands(),v=new THREE.Vector3(),worst={};
function check(tag,params){
 const center=pose(params);root.updateMatrixWorld(true);
 root.children.forEach((mesh,part)=>{
 const key=tag==='fake'&&part>>1!==(params.showSide>0?1:0)?'offhand':tag;
 const p=mesh.geometry.attributes.position.array,m=mesh.geometry.morphAttributes.position?.[0]?.array,k=mesh.morphTargetInfluences?.[0]||0;
 let d2=Infinity;
 for(let j=0;j<p.length;j+=3){
 v.fromArray(p,j);
 if(k){v.x+=(m[j]-v.x)*k;v.y+=(m[j+1]-v.y)*k;v.z+=(m[j+2]-v.z)*k}
 d2=Math.min(d2,v.applyMatrix4(mesh.matrixWorld).distanceToSquared(center))
 }
 const clearance=Math.sqrt(d2)-.12;
 if(!(key in worst)||clearance<worst[key].clearance)worst[key]={clearance,part,params}
 })
}
for(const side of [-1,1])for(let i=0;i<=64;i++){
 let u=i/64;
 for(let hand of [-1,1])for(let dribble of [.01,.54,1]){
 for(let style of ['glide','high','finger','low']){
 check(style,{hand,dribble,speed:.83,side,gather:u,progress:u,layup:{style,side}})
 }
 if(side===hand)check('fake',{hand,dribble,show:1,showSide:hand,gather:u*.85});
 }
 const center=new THREE.Vector3(side*(.218-.294*u),-.098-.033*u+.136*Math.sin(Math.PI*u),-.665+.197*u);
 check('steal',{defend:true,snatch:{side,pull:u,reach:1,center}})
}
console.log(worst);for(const [k,v] of Object.entries(worst))assert(v.clearance>=(k==='offhand'?.075:0),k)
