/* John Reed, June 1897. Schwarz (Mine Report 288, p. 6) gives three
   footprints and the boarding house story count. The millwork, rooflines,
   boiler stack, loading gear, distances and orientations are interpretations.
   The yard uses local metres, with +Z toward the south. */
window.buildReedMine = function ({v, block, timber, shingle, beam, batch, stone, range, pick}) {
  const ft = .3048;
  const iron=0x383c3a, black=0x292a25, oak=0x826044, pine=0x976f4c, sash=0xe4d3aa;
  const cylinder = batch(new THREE.CylinderGeometry(.5,.5,1,16));
  const plank = [0x896648,0xaf835c,0xa07952,0x755336,0x916849];

  // Build each shell in local axes. For the boarding house the long wall
  // faces the yard, so its windows and porch run along the eaves.
  function shell(x,z,width,length,h,paint,roof,angle) {
    const w=width*ft, d=length*ft, a=w/2, b=d/2;
    const point=(i,y,j)=>v(x+i*Math.cos(angle)+j*Math.sin(angle),y,z-i*Math.sin(angle)+j*Math.cos(angle));
    function part(i,y,j,s,t,u,shade,make=block,roll=0,pitch=0) {
      const p=point(i,y,j);
      make(p.x,p.y,p.z,s,t,u,shade,angle,pitch,roll);
    }
    const brace=(p,q,r,c)=>beam(point(...p),point(...q),r,r,c);
    const trim=paint===0xc69b68 ? 0x634538 : 0xc69b72;
    part(0,.02,0,w-.06,.84,d-.06,0x514134);
    part(0,h/2+.27,0,w,h,d,paint,timber);
    const peak=h+.27+w*.22;
    for (const side of [-1,1]) {
      for (let i=0;i<24;i++) {
        part(0,h+.27+(i+.5)*w*.22/24,side*(b-.05),w*(1-i/24),w*.22/24+.008,.1,paint);
      }
      const reach=a+.37;
      part(side*reach/2,peak+.08-reach*.22,0,reach*1.1,.16,d+.84,roof,shingle,-side*.415);
      for(const end of [-1,1]) {
        brace([0,peak+.02,end*(b+.415)],[side*reach,peak-reach*.44,end*(b+.415)],.14,trim);
        part(side*(a-.05),h/2+.24,end*b,.15,h+.1,.15,trim);
      }
      part(side*reach,h+.16,0,.12,.18,d+.86,trim);
      part(side*a,.38,0,.15,.21,d,oak);
    }
    part(0,peak+.17,0,.21,.16,d+.86,iron);
    // Pane and trim stand a few centimetres proud of the wall.
    function opening(side,floor,pos,door=false,end=false) {
      const m=door?1.1:.89, n=door?2.08:1.28;
      const y=door?1.38:1.88+floor*2.68;
      function pane(dx,dy,offset,W,H,D,c) {
        if (end) part(pos+dx,y+dy,side*(b+offset),W,H,D,c);
        else part(side*(a+offset),y+dy,pos+dx,D,H,W,c);
      }
      pane(0,0,.03,m+.21,n+.22,.12,trim);
      pane(0,0,.102,m,n,.045,door?0x553628:0x233537);
      pane(0,n/2+.12,.12,m+.33,.09,.22,sash);
      if (door) {
        pane(0,.34,.14,.76,.75,.05,0x22302c);
        pane(.39,-.15,.18,.075,.075,.09,0xc0924d);
        pane(0,-.51,.13,.8,.65,.04,oak);
      } else {
        pane(0,0,.14,m,.056,.05,sash);
        pane(0,0,.14,.042,n,.05,sash);
        pane(0,-n/2-.1,.115,m+.23,.09,.19,sash);
      }
    }
    return {part,point,brace,opening,a,b,peak};
  }

  // Shaft house. The hoist was inside, as was a 60 hp boiler.
  const shaft=shell(-12,-2,30,60,5.15,0xa15739,0x615450,.075);
  const {part,brace,opening,a,b,peak}=shaft;
  for(const s of [-1,1]) {
    for(let j=-8;j<=8;j+=2) {
      part(s*(a+.035),2.81,j,.115,4.89,.145,0x743f2c);
      if (j<8) opening(s,.68,j+1);
    }
    for (let y of [.59,2.88,5.04]) part(s*(a+.035),y,0,.11,.15,b*2,0x653c2f);
    opening(-1,0,s*2.32,false,true);
    opening(1,.11,s*3.29,false,true);
    // Boarded sliding doors, rolled open to either side of the haulage track.
    part(s*2.1,1.91,b+.14,1.38,3.23,.16,oak,timber);
    for(const y of [.46,3.39]) part(s*2.1,y,b+.24,1.37,.14,.11,pine);
    brace([s*1.5,.47,b+.24],[s*2.72,3.37,b+.24],.125,pine);
  }
  part(0,1.9,b+.05,2.85,3.48,.1,black);
  part(0,3.72,b+.19,6.15,.14,.19,iron);
  // Raised roof over the hoisting bay, vent slats and iron boiler stack.
  part(0,peak+.02,2.1,4.4,3.16,5.5,0x915039,timber);
  for (const s of [-1,1]) {
    for(let i=0;i<6;i++) {
      part(0,peak+.32+i*.18,2.1+s*2.77,3.56,.093,.11,iron);
      part(s*2.22,peak+.32+i*.18,2.1,.13,.095,4.73,iron);
    }
    part(s*1.24,peak+1.76,2.1,2.63,.16,6.14,0x4d4542,shingle,-s*.264);
    for(const j of [-.68,4.88]) part(s*2.18,peak+.32,j,.13,2.54,.15,pine);
  }
  part(0,peak+2.1,2.1,.24,.16,6.23,iron);
  part(-2.96,9,-5.29,.62,10.6,.62,iron,cylinder);
  for(const y of [6.6,9.2,11.8,14.2]) part(-2.96,y,-5.29,.71,.14,.71,black,cylinder);
  for(const [i,j] of [[4,-7],[-4,2],[-4,-9]]) brace([-2.96,11.7,-5.29],[i,5.45,j],.029,iron);
  for(let j=b;j<b+6.2;j+=.39) part(0,.13,j,2.38,.26,.374,pick(plank));
  for(const i of [-.43,.43]) part(i,.29,b+3.1,.069,.08,6.3,iron);
  for(const k of [1.22,3.74]) {
    for (const s of [-1,1]) for(const j of [-.54,.54])
      part(.43*s,.52,b+k+j,.42,.115,.42,black,cylinder,Math.PI/2);
    part(0,.78,b+k,1.13,.22,1.66,iron);
    part(0,1.16,b+k,1.07,.71,1.55,0x81513a,timber);
    for (const s of [-1,1]) {
      part(.54*s,1.18,b+k,.065,.8,.11,iron);
      part(0,1.53,b+k,.98,.07,.07,iron);
    }
    for(let j=0;j<18;j++) {
      const p=shaft.point(range(-.36,.36),range(1.45,1.57),b+k+range(-.59,.59));
      stone(p.x,p.y,p.z,.3,.26,.38,pick([0x796559,0x655e54,0x433f39]),range(0,6),.5);
    }
  }

  const boarding=shell(5.6,-8.4,20,48,5.54,0xc69b68,0x735c49,-Math.PI/2);
  const bunk=shell(15.6,7.9,16,36,2.78,0xa17b55,0x786050,.09);
  for(const home of [boarding,bunk]) {
    const {a,b,part,opening,brace,peak}=home, two=home===boarding;
    for(const s of [-1,1]) {
      for(let f=0;f<=(two?1:0);f++) {
        const step=two?2.39:2.14;
        for(let j=-2;j<=2;j++) opening(s,f,j*step,s===(two?1:-1) && f===0 && j===0);
        for(const i of [-1,1]) opening(s,f,i*a*.51,false,true);
      }
      part(s*a,.33,0,.14,.21,b*2,oak);
      if(two) part(s*a,3.04,0,.17,.16,b*2+.18,0x795340);
    }
    const side=two?1:-1, len=two?b:2.45;
    part(side*(a+.8),.21,0,1.55,.22,len*2,pine,timber);
    part(side*(a+1.79),.085,0,.44,.17,2.13,oak);
    for(let j=-len+.18;j<len;j+=(2*len-.36)/(two?5:1)) {
      part(side*(a+1.44),1.49,j,.125,2.46,.125,oak);
      brace([side*(a+1.44),2.12,j],[side*(a+.84),2.81,j],.11,oak);
    }
    part(side*(a+.78),2.86,0,1.97,.14,len*2+.33,0x604e41,shingle,-side*.2);
    for(const j of (two?[-4.6,4.6]:[-2.3])) {
      part(.75,peak+.31,j,.47,1.98,.48,0x78422e);
      part(.75,peak+1.26,j,.58,.16,.6,0x542f24);
    }
  }
  // Stacks of pit timber and a few hand-built barrels give the yard scale.
  for(const [x,z] of [[-4,-6],[-4,-2],[5,11],[-19,6]]) {
    for(let i=0;i<6;i++) for(let j=0;j<5;j++)
      timber(x+j*.24,.1+i*.19,z+range(-.15,.15),.222,.185,3.6,pick(plank));
  }
  for(const [x,z] of [[-6.6,2],[-6,2.6],[13,11],[12,11],[10,-3],[11,-3.2],[-15,9]]) {
    cylinder(x,.41,z,.66,.89,.66,oak);
    for(const y of [.1,.65,.83]) cylinder(x,y,z,.69,.056,.69,iron);
  }
};
