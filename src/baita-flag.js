// School gallery views 足球场, 足球场-2, 升旗仪式; AV4I6947 for the later glazed corner.
// Fit the poles to the north end of the west stand in the athletics-ground frame.
window.buildBaitaFlag=function(T,district,B){
  const turn=Math.PI/30, ox=-49.6, oz=174.2, level=-5;
  const a=B.batch('足球场西北侧 · 升旗台和玻璃楼',ox,level,oz,turn);
  const x=-54,z=-55,steel=0xc4c6bf,red=0x8b4436,cap=0xb57860,stone=0xbfb5a4;
  a.box(x,.46,z,3.8,.92,9.16,red,'stone');
  a.box(x,.945,z,3.86,.05,9.22,cap,'stone');
  for(let i=0;i<8;i++){
    a.box(x,.972,z+(i-3.5)*1.136,3.66,.018,1.122,i%2?0x854d40:0x76453b,'stone');
    a.box(x+1.904,.472,z+(i-3.5)*1.14,.043,.9,1.13,0x74393a,'stone')
  }
  for(let i=0;i<5;i++){
    const dx=x+2.084+i*.34,h=(5-i)*.163;
    a.box(dx,h/2,z,.34,h,9.16,red,'stone');
    a.box(dx,h-.023,z,.365,.046,9.21,cap,'stone');
  }
  for(const off of [-3.04,0,3.04]){
    const h=off?15.7:16.8;
    a.cyl(x,.97+h/2,z+off,.09,h,steel,'metal');
    a.cyl(x,1.04,z+off,.154,.14,0x939698,'metal');
    a.cyl(x,.97+h,z+off,.119,.1,steel,'metal');
    for(const dy of [1.12,1.56,2.52])a.cyl(x,dy,z+off,.113,.057,0x9e9f9e,'metal');
  }
  // Chain rail leaves the full stair frontage open.
  function chain(xa,za,xb,zb,n){
    for(let i=0;i<n;i++){
      const u=xa+(xb-xa)*i/n,v=za+(zb-za)*i/n;
      const du=(xb-xa)/n,dv=(zb-za)/n;
      a.cyl(u,1.232,v,.025,.524,steel,'metal');
      a.cyl(u,1.5,v,.046,.069,steel,'metal');
      a.beam(u,1.42,v,u+du/2,1.31,v+dv/2,.016,steel,'metal');
      a.beam(u+du/2,1.31,v+dv/2,u+du,1.42,v+dv,.016,steel,'metal');
    }
  }
  chain(x+1.75,z-4.4,x-1.72,z-4.4,3);
  chain(x-1.72,z-4.4,x-1.72,z+4.4,8);
  chain(x-1.72,z+4.4,x+1.75,z+4.4,3);
  a.cyl(x+1.75,1.232,z+4.4,.025,.524,steel,'metal');

  // 国旗制法说明. Coordinates in a 30 by 20 grid, measured down from the hoist.
  const canvas=document.createElement('canvas');
  canvas.width=480;canvas.height=320;
  const ctx=canvas.getContext('2d');
  ctx.scale(16,16);ctx.fillStyle='#de2910';ctx.fillRect(0,0,30,20);ctx.fillStyle='#ffde00';
  for(const [cx,cy,r] of [[5,5,3],[10,2,1],[12,4,1],[12,7,1],[10,9,1]]){
    const first=r===3?-Math.PI/2:Math.atan2(5-cy,5-cx);
    ctx.beginPath();
    for(let i=0;i<10;i++){
      const angle=first+i*Math.PI/5,p=i%2?r*(3-Math.sqrt(5))/2:r;
      ctx.lineTo(cx+Math.cos(angle)*p,cy+Math.sin(angle)*p);
    }
    ctx.closePath();ctx.fill();
  }
  const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
  const flag=new T.PlaneGeometry(2.4,1.6,30,10);
  const attr=flag.attributes.position,uv=flag.attributes.uv;
  for(let i=0;i<attr.count;i++){
    const u=uv.getX(i),v=uv.getY(i),amplitude=u*(.4+.6*u);
    attr.setXYZ(i,.089+u*2.365,(v-1)*1.6-.144*u*u,
        amplitude*(.20*Math.sin(8.9*u+1.14*v)+.074*Math.sin(13*u-2.9*v)));
  }
  flag.computeVertexNormals();
  const cloth=new T.Mesh(flag,new T.MeshStandardMaterial({map,side:T.DoubleSide,roughness:.93}));
  cloth.name='足球场 · 中央旗杆';
  cloth.position.set(ox+x*Math.cos(turn)+z*Math.sin(turn),level+17.69,oz-x*Math.sin(turn)+z*Math.cos(turn));
  cloth.rotation.y=turn+Math.PI/2;district.add(cloth);

  // The field's painted plane ends at local x=-72 and z=-88. Extend the subgrade
  // under those seams, with the raised path below the two-storey window grid.
  a.box(-87,-.25,-81,30,.48,48,stone,'paving');
  a.box(-64.5,-.25,-96.5,15,.48,17,stone,'paving');
  a.box(-82.5,.57,-80.5,30,1.16,41,stone,'paving');
  const pale=0xd7d8d1, mullion=0x424e55;
  a.box(-83,7.15,-80,25.9,12.08,35.9,pale,'tile');
  a.box(-83,13.2,-80,25.7,.1,35.7,0x989893,'stone');
  for(const s of [-1,1]){
    a.box(-83,13.4,-80+s*17.96,26,.42,.18,pale,'wall');
    a.box(-83+s*12.96,13.4,-80,.18,.42,36,pale,'wall');
  }
  // East and south glazing wrap a pale pier. Keep the two window strips recessed
  // relative to the aluminium fins. The dark continuous band is a louvered vent.
  function facade(east,n,span){
    function panel(u,y,protrusion,w,h,d,c,mat){
      if(east)a.box(-70.05+protrusion,y,-80+u,d,h,w,c,mat);
      else a.box(-83+u,y,-62.05+protrusion,w,h,d,c,mat);
    }
    for(let i=0;i<n;i++){
      const u=(i-(n-1)/2)*span;
      for(let j=0;j<2;j++){
        const y=5.13+j*5.48;
        panel(u,y,.08,span-.1,4.62,.21,(i+j)%3===0?0x597789:0x465f71,'glass');
        for(const yoff of [-1.04,1.15])panel(u,y+yoff,.208,span,.081,.078,mullion,'metal');
        panel(u+.34,y,.216,.063,2.2,.09,mullion,'metal');
      }
      panel(u,7.87,.074,span-.08,.84,.21,0x394347,'dark');
      for(const y of [7.64,7.86,8.08])panel(u,y,.189,span-.12,.048,.12,0x778588,'metal');
    }
    for(let i=0;i<=n;i++)panel((i-n/2)*span,7.93,.222,.16,10.64,.264,pale,'metal');
    for(const y of [2.77,7.47,8.26,12.97])panel(0,y,.147,n*span,.112,.29,pale,'metal');
  }
  facade(true,11,2.99);facade(false,8,2.86);
  for(let i=0;i<=18;i++)a.box(-67.58,1.64,-61-i*2.15,.058,1,.058,steel,'metal');
  for(const y of [1.32,2.15])a.box(-67.58,y,-80.35,.072,.077,38.75,steel,'metal');
  a.box(-66.88,.18,-79.2,1.24,.39,37.7,stone,'stone');
  a.box(-66.88,.62,-79.2,1.16,.65,37.5,0x557039,'dark');
  a.box(-60,.12,-71.5,1.8,.26,20,0xab9d8c,'stone');
  a.box(-60,.25,-71.5,1.56,.12,19.7,0x545e2e,'dark');
  for(let i=0;i<11;i++)a.box(-59.99,.51,-62.43-i*1.79,1.46,.63,1.765,i%3?0x485c29:0x536634,'dark');
};
