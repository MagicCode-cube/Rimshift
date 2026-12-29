// See docs/baita-references.md. Both local façades face +Z.
// Projection widths and storey pitches are estimates from the school film.
window.buildBaitaAcademic = function (B) {
  const signs = [-1, 1], cream = 0xeee7d9, ivory = 0xf6f1e8, trim = 0xf3f2ea
  const ash = 0xa39e92, seam = 0x79796e, ink = 0x24353b
  const panes = [0x405257,0x758586,0x39464c,0x566367,0x32424a,0x45525b,0x617173]
  const green = [0x315347,0x537267,0x33564b,0x397666,0x53776c,0x2a4c45,0x436455]
  const wall = (name, x, z, angle) => [
    B.batch(name, x, 0, z, angle),
    B.batch(name + ' · 窗棂与设备', x, 0, z, angle, 119)
  ]

  function windowBay(a,d,x,y,z,w,h,n,key,glass=panes) {
    a.box(x,y,z,w,h,.09,glass[key%7],'glass')
    // Deep returns, the drip nose and the opening light sit on separate planes.
    B.reveal(d,x,y,z+.046,w,h,trim)
    if(key%5===1 && n>=3){
      const u=x+w*(1.5/n-.5),v=y+h/2-.272
      d.box(u,v,z+.148,w/n-.065,.448,.025,0x293f47,'glass',-.27)
      for(const s of signs)d.box(u+s*(w/n*.5-.041),v,z+.154,.031,.45,.028,trim,'metal',-.27)
      d.box(u,v-.221,z+.209,w/n-.032,.039,.037,trim,'metal')
    }
    for (let i=0;i<n;i++) {
      const px=x-w/2+w*i/n
      // Curtains are inside the pane shader so they never fight its depth.
      if ((key*11+i*5)%13<4)
        d.box(px+w/n*.84,y-.26,z+.089,.038,h-.59,.042,0xb7b9b1,'metal')
      if(i) d.box(px,y,z+.077,i%3===0?.077:.052,h,.071,trim,'metal')
    }
    for(const s of signs) {
      a.box(x+s*w/2,y,z+.082,.086,h+.05,.085,trim,'metal')
      a.box(x,y+s*h/2,z+.076,w+.12,.087,.11,trim,'metal')
    }
    a.box(x,y+h/2-.54,z+.079,w,.066,.094,trim,'metal')
    d.box(x,y-h/2-.073,z+.048,w+.12,.063,.17,seam,'stone')
    // Track for the sliding panels and projecting sill over the spandrel.
    d.box(x,y-h/2+.061,z+.111,w,.031,.048,ash,'metal')
    if(n>=4)for(const s of signs){
      const offset=s*(w/2+.05)
      d.box(x+offset,y,z+.03,.09,h+.14,.26,cream,'tile')
    }
  }

  function condenser(d,x,y,z,vertical=false) {
    const h=vertical?1.14:.68
    d.box(x,y,z+.21,.81,h,.42,0xdedbcf,'metal')
    d.cyl(x-.063,y,z+.435,.256,.053,0x616969,'metal',Math.PI/2)
    d.cyl(x-.063,y,z+.47,.089,.028,0x929a96,'metal',Math.PI/2)
    B.grille(d,x-.063,y,z+.474,.246)
    for(const s of signs)d.beam(x+s*.29,y-h/2-.044,z+.4,x+s*.29,y-h/2-.31,z+.028,.035,seam,'metal')
    d.box(x+.26,y+.135,z+.432,.134,.072,.022,0x557483,'metal')
    d.box(x,y-h/2-.036,z+.24,.86,.064,.49,seam,'metal')
    d.beam(x+.37,y+.02,z+.23,x+.59,y-.18,z+.08,.055,ash)
  }

  function rail(d,left,right,y,z) {
    const n=Math.ceil((right-left)/.24)
    d.box((left+right)/2,y+.91,z,right-left,.06,.065,0xc2c3bd,'metal')
    for(let i=0;i<=n;i++) d.box(left+i*(right-left)/n,y+.45,z,.036,.89,.036,0x838b88,'metal')
    d.box((left+right)/2,y+.71,z,right-left,.034,.04,seam,'metal')
  }

  // 鹤鸣楼. Six rows, four wide bays on each wing and a four-bay entry spine.
  function heming() {
    const [a,d] = wall('鹤鸣楼',27,45,Math.PI)
    const red = 0x9d4940, end = 0x873936, pitch = 3.78, height = pitch * 6
    const cap = height+2.25
    a.box(0,height/2,-9.6,64.9,height,16.8,cream)
    a.box(0,height-.03,-9.46,65,.19,17.4,0x847f79,'stone')
    a.box(0,height+.33,-17.94,65,.78,.2,cream)
    // The aerial view shows broad horizontal openings on the track-facing side.
    for(let i=0;i<6;i++) {
      a.box(0,i*pitch+2.17,-18.04,55.4,1.71,.14,0x626461,'dark')
      a.box(0,i*pitch+1.23,-18.08,56.8,.22,.35,ivory,'tile')
    }
    for(let i=-5;i<=5;i++) a.box(i*5.25,height/2,-18.12,.46,height,.32,cream)
    for(const s of signs) a.box(s*30.18,height/2,-18.06,4.52,height,.24,end,'brick')
    for (const s of signs) {
      // Deep red tiled end panels and their separate capstones.
      const endX=s*29.84
      a.box(endX,cap/2,-.68,5.32,cap,1.93,end,'brick')
      for (const p of signs) a.box(endX+p*2.52,cap/2,.27,.39,cap,.66,ivory,'tile')
      a.box(endX,cap+.07,-.56,5.83,.41,2.52,cream,'stone')
      a.box(endX,cap+.45,-.66,4.87,.42,2.02,end,'brick')
      a.box(endX,cap+.74,-.64,5.5,.18,2.45,ash,'metal')
      a.box(s*32.19,height/2,-9.67,.66,height,16.57,end,'brick')
      a.box(s*32.3,height/2,-17.7,.43,height,.58,ivory)
      // Flat roofs, open head gallery, concrete uprights and balustrade.
      a.box(s*16.7,cap-.27,-.7,20.33,.36,1.92,cream,'stone')
      a.box(s*16.7,height+.05,-.76,20.46,.32,1.95,ivory)
      a.box(s*16.7,height+.21,-.08,20.53,.1,.56,ash)
      rail(d, s===1 ? 6.51 : -26.96, s===1 ? 26.96 : -6.51, height+.28,.02)
      a.box(s*16.7,height/2,-.92,20.55,height,1.4,red,'brick')
      for (let i=0;i<=4;i++) {
        const xx = s*(6.35+i*5.18)
        a.box(xx,(cap-.45)/2,-.04,.43,cap-.45,.85,ivory,'tile')
        d.cyl(xx,11.31,.446,.057,height,0xd8d1c5,'metal')
        for(let l=0;l<6;l++){
          d.cyl(xx,l*pitch+1.23,.446,.067,.095,0x9d9c97,'metal')
          d.box(xx,l*pitch+1.23,.38,.17,.047,.108,0x8c877f,'metal')
        }
        for(let l=1;l<7;l++) d.box(xx,l*pitch-.07,.42,.49,.079,.19,ash)
        if(i>0 && i<4) d.box(xx,height+.27,.49,.43,.48,.42,ivory)
      }
      for(let f=0;f<6;f++) {
        const y=f*pitch+2.06, key=f*13+(s>0?5:1)
        a.box(s*16.74,y+1.23,-.145,20.48,.41,.26,cream)
        d.box(s*16.74,y+1.031,-.018,20.48,.054,.21,ash,'stone')
        for(let i=0;i<4;i++) {
          const x=s*(8.94+5.18*i)
          windowBay(a,d,x,y,-.133,4.63,2.04,7,key+15*i)
          if((i+f*3+(s>0?1:3))%5===0) condenser(d,x+s*2.52,y-.55,.46)
        }
      }
      // Silver lining on the two wings. The broad V-shaped roof is over the middle only.
      const tilt=-s*.142
      a.box(s*4.3,27.23,-4.78,8.75,.39,13.4,0xd7d5d0,'metal',0,0,-tilt)
      a.box(s*4.3,27.37,1.91,8.78,.41,.19,ivory,'metal',0,0,-tilt)
      for(let i=0;i<11;i++) d.box(s*4.32,27.45,1.71-i*1.28,8.73,.071,.061,0xb7b9b5,'metal',0,0,-tilt)
      a.box(s*6.38,24.55,-4.6,.38,4.98,9.28,cream)
      a.box(s*6.59,25.19,-3.45,.12,1.79,4.6,0x47535a,'glass')
      for(let i=0;i<6;i++) d.box(s*6.68,25.16,-1.23-i*.88,.11,1.83,.07,cream)
    }
    a.text(29.87,17.3,.332,2.85,10.6,'鹤鸣楼',0x82bbe6,true)
    // Projected central canopy and glazed lobby at ground level.
    a.box(0,1.9,-1.16,12.41,3.8,.29,ink,'glass')
    for(let i=-4;i<=4;i++) d.box(i*1.35,1.72,-.99,.084,3.21,.09,0x52564f,'metal')
    d.box(0,2.95,-.929,12.16,.116,.135,ash,'metal')
    for(let i=-4;i<4;i++){
      const u=(i+.5)*1.35
      d.box(u,1.58,-.935,.041,2.64,.073,ash,'metal')
      for(const s of signs)d.box(u+s*.089,1.496,-.865,.032,.476,.041,0xcac5bb,'metal')
      d.box(u,3.763,.521,.02,.034,2.8,0x736d65,'metal')
    }
    for(let i=0;i<3;i++) a.box(0,.068+i*.136,.13,12.7-i*.31,.136,3.55-i*.48,0xb2aaa0,'stone')
    for(const x of [-6.13,0,6.13]) a.cyl(x,1.96,.28,.394,3.92,0xd3cabe,'stone')
    a.box(0,3.91,.37,13.52,.265,3.28,0xb6aea1,'stone')
    a.box(0,3.961,2.025,13.53,.22,.102,0xe3ddd1,'metal')
    a.box(0,3.825,1.975,13.43,.052,.145,0x65594d,'metal')
    for(const s of signs)d.box(6.68*s,3.91,.956,.122,.28,2.19,ash,'metal')
    a.box(0,13.24,-.56,12.5,18.48,1.78,0x9d5148,'brick')
    for(let i=-2;i<=2;i++) a.box(3.1*i,13.32,.42,.41,18.5,.41,cream,'tile')
    for(let f=1;f<=5;f++){
      const n=f===5?2:4, y=f*pitch+2.06
      for(let i=0;i<n;i++){
        const x=(i-(n-1)/2)*12.4/n
        windowBay(a,d,x,y,.391,12.4/n-.49,2.03,n===2?6:3,f*5+i)
        if(f===3) {
          a.text(x,y+1.9,.398,1.42,1.44,'实验大楼'[i],0xf3d182)
          condenser(d,x+1.56,y-.52,.67,true)
        }
      }
    }
    a.box(0,24.44,-4.26,12.59,4.35,9.79,0xe3e1d8,'tile')
    for(let i=-29;i<=29;i++) d.box(i*.211,24.39,.656,.049,4.09,.043,ivory,'metal')
    // Half drum and its two metal collars.
    for(let i=0;i<28;i++){
      const t=((i+.5)/28-.5)*Math.PI, x=Math.sin(t), z=Math.cos(t)
      a.box(2.16*x,24.47,.58+1.24*z,.264,4.48,.26,0xdbdcd7,'metal',0,t)
      for(const h of [24.42,25.53]) a.box(2.21*x,h,.58+1.32*z,.29,.14,.28,0x989d99,'metal',0,t)
    }
  }

  // 田家炳楼. Three deep wings, two recessed galleries and four arched light wells.
  function jiabing() {
    const [a,d] = wall('家炳楼',-73,2,Math.PI/2)
    const limestone=0xe7dfce, pink=0xd7ae98, p=3.22, h=6*p
    const mirror=[0x195143,0x206748,0x245d4e,0x317456,0x214d42,0x296a55,0x305948]
    for(const x of [-38.1,0,38.1]){
      const w=x===0?13.9:13.8
      a.box(x,h/2,-31.12,w,h,51.76,limestone,'tile')
      a.box(x,h+.01,-31.12,w,.17,51.76,0x746e67,'stone')
      a.box(x,h+.86,-54.4,w,1.66,4.9,0xcac1b2)
      a.box(x,h+1.79,-54.4,w+.3,.2,5.08,0xa29990)
      for(const s of signs) {
        const xx=x+w/2*s
        a.box(xx,h+.37,-31,.16,.75,51.71,ash)
        // Recesses of the long open corridors are visible from oblique and elevated views.
        if(Math.abs(x+s*10)>45) {
          // South outer return seen from the track steps in AV4I4763.
          if(s<0) {
            for(let f=0;f<6;f++) {
              const y=f*p
              a.box(xx-.06,y+2,-31,.15,2.1,46,0x625e55,'dark')
              a.box(xx-.34,y+.68,-31,.68,1.31,46,limestone,'tile')
              a.box(xx-.46,y+1.36,-31,.51,.123,46.2,cream)
              for(let i=0;i<12;i++)
                a.box(xx-.17,y+2.21,-10-i*3.8,.09,1.64,1.53,0x405254,'glass')
            }
            for(let i=0;i<=12;i++) a.box(xx-.36,h/2,-8.19-i*3.8,.5,h,.32,cream)
          }
          continue
        }
        for(let l=0;l<6;l++){
          a.box(xx,l*p+2.03,-30,.086,1.97,44.5,0x5e5954,'dark')
          a.box(xx+s*.18,l*p+.48,-30,.42,.99,44.52,pink)
          a.box(xx+s*.22,l*p+1.02,-30,.4,.11,44.56,cream)
        }
        for(let j=0;j<=12;j++) a.box(xx+s*.2,h/2,-7.76-j*3.707,.53,h,.28,limestone)
      }
    }
    function archedStrip(x,y0,y1,z){
      const r=.69, n=26
      a.box(x,(y0+y1)/2,z,2*r,y1-y0,.117,0x194439,'tinted')
      for (let i=0;i<n;i++) {
        const t=Math.PI*((i+.5)/n-.5)
        const height=Math.cos(t)*r
        d.box(x+Math.sin(t)*r,y1+height/2-.022,z,.095,height+.04,.107,0x1d483c,'tinted')
        for (const rad of [r+.09,r+.48]) {
          a.box(x+rad*Math.sin(t),y1+rad*Math.cos(t),z+.066,rad*.135,.13,.24,
            rad<1?cream:0xc9beac,'stone',0,0,-t)
        }
      }
      for(const s of signs) a.box(x+s*(r+.09),(y1+y0)/2,z+.076,.131,y1-y0,.246,cream)
      for(let j=1;j<11;j++) d.box(x,y0+j*(y1-y0)/11,z+.06,1.33,.046,.039,0x243b35,'metal')
    }
    const H=h+4.03
    for(const s of signs) {
      // The top gallery is open behind the four bays nearest the outer wall.
      a.box(s*36.7,(h+.71)/2,-3.85,16.6,h+.71,7.44,limestone,'tile')
      a.box(s*20.8,h+.08,-3.67,15.2,1.22,7.15,limestone,'tile')
      a.box(s*20.8,h+.75,-.24,15.32,.11,.44,ash)
      a.box(s*11.31,(H-1.09)/2,-3.46,4,H-1.09,7.18,cream,'tile')
      a.box(s*7.52,H/2,-2.61,3.66,H,7.81,limestone,'tile')
      a.box(s*7.52,H,-2.6,3.79,.154,7.98,ash)
      a.box(s*33.8,(h+2.45)/2,-3.12,3.8,h+2.45,7.84,limestone,'tile')
      a.box(s*33.8,h+2.42,-3.11,3.93,.16,8,ash)
      archedStrip(s*7.52,6.35,H-3,1.331)
      archedStrip(s*33.8,4.65,h-.66,.84)
      for(let i=0;i<6;i++) {
        const y=i*p+1.96
        for(const x of [10.66,30.23,36.98]){
          const z=x<12?.195:-.061
          windowBay(a,d,s*x,y,z,x===36.98?1.44:1.84,1.99,3,7+i*2+(s+1),green)
          if(x<12 && i>0) condenser(d,s*(x+.14),y-1.47,z+.14)
        }
      }
      for(let i=0;i<5;i++){
        const x=s*(14.81+i*3)
        a.box(x,p*2.5,-4.13,3,5*p,5.99,0x676056,'dark')
        if(!i) a.box(x,p*5.45,-4.09,3,3.19,6,0x6a645f,'dark')
        for(let j=0;j<6;j++){
          const y=j*p
          a.box(x,y+.06,-.77,3,.18,1.21,cream)
          a.box(x,y+.6,-.62,2.85,.94,.13,pink)
          a.box(x,y+1.08,-.62,2.85,.086,.24,ivory,'stone')
          d.box(x,y+.933,-.537,2.85,.047,.09,0xb39382,'stone')
          d.box(x,y+.038,-.135,2.99,.083,.086,ash,'stone')
          if(j<5 || i===0) {
            windowBay(a,d,x,y+2.07,-.981,2.65,1.9,4,5+j+3*i,green)
            if ((i+3*j+s)%3===0) condenser(d,x+s*.63,y+.62,-.54)
          }
        }
        a.box(x+s*1.5,h/2,-.33,.24,h,.52,cream)
        d.box(x+s*1.49,h-.2,-3.24,.25,.34,6.42,cream)
      }
    }
    a.box(0,10.64,-3.93,11.67,21.28,5.37,0x47483f,'dark')
    a.box(0,20.36,-2.67,11.87,2.1,6.98,limestone,'tile')
    a.text(0,20.34,.874,6.81,1.64,'家炳楼',0x4487ae)
    a.text(0,22.47,.5,10.36,1.38,'田家炳实验中学',0xe8c06f)
    for(let i=-3;i<=3;i++) {
      const x=i*1.48
      d.box(x,22.26,.416,.065,1.88,.059,seam,'metal')
      d.beam(x,23.13,.4,x,21.48,-1.7,.063,seam,'metal')
    }
    d.box(0,22.02,.419,10.55,.064,.083,seam,'metal')
    d.box(0,22.88,.419,10.55,.064,.083,seam,'metal')
    // Bowed mullions, operable panels and curved entrance balcony.
    const curve=x=>1.51-.056*x*x
    for(let i=0;i<12;i++){
      const x=(i-5.5)*.95,z=curve(x),ry=Math.atan(.112*x),w=.95/Math.cos(ry)
      for(let j=0;j<10;j++) {
        const y=6.5+(j+.5)*1.28
        const open=(i*19+5*j)%23===2
        const tint=mirror[([4,0,2,6,5,1,1,3,5,0,6,4][i]+Math.floor(j/4))%7]
        a.box(x,y,z+(open?.126:0),w+.024,1.29,.109,open ? 0x6a8f7e : tint,'tinted',open?-.19:0,ry)
        d.box(x,y-.631,z+.101,w,.047,.067,0x718580,'metal',0,ry)
        if(open){
          d.box(x,y-.609,z+.263,w,.044,.058,0xbec5ba,'metal',0,ry)
          for(const s of signs)d.box(x+s*.46,y,z+.175-s*.46*Math.tan(ry),.036,1.24,.037,ash,'metal',-.19,ry)
        }
      }
      a.box(x-.475,12.9,curve(x-.475)+.082,.061,12.84,.09,0x526561,'metal')
      const az=Math.max(z+.37,1.21)
      a.box(x,3.25,az-1.27,.962,.5,2.61,cream,'tile')
      d.box(x,3.95,az,.95,.815,.044,0x8c9996,'glass')
      d.box(x,4.4,az,.969,.065,.064,0xa5aaa0,'metal')
      d.box(x-.459,3.95,az,.031,.94,.082,seam,'metal')
      for(let j=0;j<3;j++) a.box(x,.065+.133*j,az-.88-j*.19,.963,.135,2.41,0x984d40,'stone')
    }
    for(const x of [-3.61,3.61]){
      a.cyl(x,3.33,.5,.347,6.66,0xe6ddce,'stone')
      a.cyl(x,.47,.5,.405,.16,0xbaaa9a,'stone')
    }
    for(let i=-4;i<=4;i++){
      a.box(i*1.209,1.71,-1.12,1.16,2.69,.13,ink,'glass')
      d.box(i*1.209,2.603,-1.024,1.22,.058,.068,ash,'metal')
      d.box(i*1.209-.601,1.71,-1.047,.062,2.69,.11,ash,'metal')
    }
  }
  heming()
  jiabing()
}
