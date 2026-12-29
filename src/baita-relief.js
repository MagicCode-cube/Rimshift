// The close reference resolves the section beside the stairs. The school
// gallery shows the band continuing behind trees with much less detail.
window.fangzhengRelief=function(T,district,base){
 const end=-11.64,join=end-6.94,start=join-17.4;
 const mid=(end+start)/2,length=end-start;
 base.box(mid,1.455,-45.212,length+.12,2.035,.10,0x83776d,'stone');
 base.box(mid,.434,-45.14,length+.2,.134,.21,0xc3b7aa,'stone');
 base.box(mid,2.453,-45.168,length+.2,.066,.16,0xbfb5aa,'stone');
 // Keep the fine pitting in a shared mipmapped texture. The mesh only
 // needs to resolve the chisel bevels and the deeper relief.
 const noise=new Uint8Array(256*256*4);
 let seed=20101030;
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 for(let i=0;i<noise.length;i+=4){
   const chip=204+49*random()-60*random()**17;
   noise[i]=chip;noise[i+1]=chip+random()*2;noise[i+2]=chip+random()*2;noise[i+3]=255
 }
 const stone=new T.DataTexture(noise,256,256);
 stone.wrapS=stone.wrapT=T.RepeatWrapping;
 stone.generateMipmaps=true;stone.minFilter=T.LinearMipmapLinearFilter;stone.magFilter=T.LinearFilter;
 stone.needsUpdate=true;
 const material=new T.MeshLambertMaterial({vertexColors:true,map:stone});
 function slab(x1,x2,cols,rows,trace){
   // Sample paths just once. The result is a mesh with bevels, crevice
   // occlusion and real normals, lit by the same sun as the buildings.
   const source=document.createElement('canvas');
   source.width=cols+1;source.height=rows+1;
   const ctx=source.getContext('2d');
   ctx.fillStyle='#111';ctx.fillRect(0,0,source.width,source.height);
   ctx.scale(cols/1100,rows/360);
   ctx.lineJoin='round';ctx.lineCap='round';
   function cut(path,depth,width=0){
     const p=new Path2D(path);
     ctx.strokeStyle=ctx.fillStyle='rgb('+[depth,depth,depth].join(',')+')';
     if(width){ctx.lineWidth=width;ctx.stroke(p)}else ctx.fill(p)
   }
   trace(cut);
   const data=ctx.getImageData(0,0,cols+1,rows+1).data;
   const grid=new T.PlaneGeometry(x2-x1,1.91,cols,rows);
   const v=grid.attributes.position,tint=new Float32Array(v.count*3);
   const color=new T.Color(0xdacebf),stride=cols+1;
   for(let i=0;i<v.count;i++){
     const x=i%stride,y=Math.floor(i/stride);
     grid.attributes.uv.setXY(i,x/cols*(x2-x1)*.52,y/rows);
     const j=i*4;
     if(!x||!y||x===cols||y===rows){
       v.setZ(i,0);color.toArray(tint,i*3);continue
     }
     const mean=(data[j-4]+data[j+4]+data[j-stride*4]+data[j+stride*4])*.25;
     const h=(data[j]*.72+mean*.28)/255;
     const grain=random()+random()-1;
     v.setZ(i,.099*h+grain*.002);
     const edge=Math.max(data[j-4],data[j+4],data[j-stride*4],data[j+stride*4])-data[j];
     const ao=.87+.23*h+.059*grain-Math.max(0,mean-data[j])*.0022-Math.max(edge,0)*.0011;
     tint[i*3]=color.r*ao;tint[i*3+1]=color.g*ao;tint[i*3+2]=color.b*ao
   }
   grid.computeVertexNormals();
   grid.setAttribute('color',new T.BufferAttribute(tint,3));
   // From the other row the bevels fall below a pixel. Reuse the same
   // vertex buffers, including normals, and draw a quarter of the faces.
   const far=new T.BufferGeometry(),indices=[];
   for(const [key,a] of Object.entries(grid.attributes))far.setAttribute(key,a);
   for(let y=0;y<rows;y+=2)for(let x=0;x<cols;x+=2){
     const a=y*stride+x,b=a+stride*2;
     indices.push(a,b,a+2,b,b+2,a+2)
   }
   far.setIndex(indices);
   const lod=new T.LOD();
   lod.name='方正楼 · 挡墙石刻';
   lod.position.set((x1+x2)/2,1.456,-45.157);
   for(const [geometry,range] of [[grid,0],[far,35]]){
     const o=new T.Mesh(geometry,material);
     o.receiveShadow=true;lod.addLevel(o,range,.12)
   }
   district.add(lod)
 }
 slab(join,end,338,94,cut=>{
   // Perspective-corrected outline of the long upper band, intersecting
   // diagonals and curving lower edges in the supplied 2010 frame.
   cut('M0 10L45 18 105 53 161 36 201 46 319 24 390 15 530 32 628 13 780 24 936 42 1100 61 1100 127 969 114 869 93 786 111 653 92 509 119 390 91 261 101 129 87 0 128Z',78);
   cut('M6 48Q40 30 88 64T169 71L212 86 272 74 245 58 202 63 183 49M270 65L324 36 359 52 372 38 344 19M367 18L428 55 469 54 421 18M480 13L531 53 506 81 474 69',144,14);
   cut('M569 52Q582 18 617 30T703 65L648 59 622 76 596 70ZM760 47L812 51 853 68 900 60 881 39 843 36 822 23M937 36L968 65 1082 79',167,14);
   cut('M0 152Q56 99 97 125L151 108 200 126 222 108Q273 96 317 129L407 112Q549 73 638 141L721 143 910 105 984 146 1100 159 1100 185 1021 180 911 207 825 184 769 221 605 224Q511 187 429 198L337 225 233 218 112 214 0 254Z',108);
   cut('M0 181L69 122 90 154 66 192 128 157 166 144 157 119 193 142 175 168 208 163',174,17);
   cut('M88 180Q178 172 273 147L329 172 267 183 242 208 128 203ZM230 208L297 181 367 175 373 218 298 244Z',165);
   cut('M264 105Q308 132 336 119T398 133L437 122 487 78 467 137 405 158 389 200 434 216 383 225 354 205 371 159 340 150 318 169Z',202);
   cut('M278 203Q313 212 353 185M225 239L285 224 340 241 316 271M420 172Q451 142 517 156T604 186L590 147 530 109',211,16);
   cut('M587 118L659 89 736 119 824 117 876 142 749 144 810 168 887 172 828 203 756 186 803 228 739 260 667 246 626 197 615 169Z',151);
   cut('M621 112L684 162 695 204 678 243 703 250 724 206 708 153 676 123 717 141 740 121 675 95Z',222);
   cut('M562 224L610 202 634 214 650 248 692 268M587 255Q613 232 632 258T708 285L775 261 827 218 864 226',188,17);
   cut('M769 273L833 227 849 242 862 202 904 180 936 155 977 172 931 199 917 226 958 216 1016 237 1057 211 1038 250 961 244 934 259 919 313 872 297 847 275 815 292Z',138);
   cut('M851 261L879 216 921 197 935 165 961 180 945 206 916 220 885 274 911 294M723 222L772 209 750 192M768 94L835 96 866 111',209,13);
   cut('M16 270Q122 241 210 262T395 253M396 256Q480 246 566 275M766 309L828 297 904 322 982 307',89,11)
 });
 // Only the broad profile could be estimated farther along the wall.
 slab(start,join,240,34,cut=>{
   cut('M0 76Q81 100 149 79L189 114 237 71 324 110 359 85 444 99 505 76 562 98 629 83 788 134 824 89 852 105 955 81 1040 106 1100 77 1100 229 1022 208 984 237 891 197 788 239 715 207 672 249 534 201 449 241 375 186 263 214 223 194 140 252 63 188 0 223Z',84);
   cut('M5 159L71 128 97 166 151 133 198 162 167 88M114 208L171 158 200 198 266 161 245 120 314 179 404 130 462 163 510 139 539 101M569 120L667 197 716 126 796 165 823 204 875 136 920 172 981 131 1030 178 1098 146',172,22);
   cut('M161 275L281 212 325 238 408 203 457 225 510 202 602 250 671 221 700 254 801 232 912 248 991 193 1098 216M64 71L147 43 219 69 271 29 432 65 511 27 638 78 769 60 831 75 898 36 960 73 1064 47',130,16)
 })
};
