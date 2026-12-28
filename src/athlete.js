// A seat, not a skin, owns the transform and the pose. Even with identical
// profile cards, two players must never share mutable joints or uniforms.
window.createAthlete=function(away=false){
 const root=new THREE.Group(),cache=new Map();
 let actor,skin=-1;
 function release(model){
   const materials=new Set();
   model.root.traverse(m=>{
     if(!m.isMesh)return;
     m.geometry.dispose();materials.add(m.material);
   });
   for(const mat of materials){mat.map?.dispose();mat.dispose()}
 }
 function setSkin(id){
   if(!Number.isInteger(id)||!coastRoster[id])id=6;
   if(id===skin)return;
   if(actor)root.remove(actor.root);
   skin=id;
   actor=cache.get(id)||createRival(away,id);
   cache.delete(id);cache.set(id,actor);
   // Keep the previous look for frequent handoffs. Release older texture
   // atlases in long king-of-the-court rooms.
   if(cache.size>2){
     const key=cache.keys().next().value;
     release(cache.get(key));cache.delete(key)
   }
   root.add(actor.root)
 }
 function pose(params){
   if(!actor)setSkin(6);
   return actor.pose(params)
 }
 return {root,pose,setSkin,get skin(){return skin}};
};
