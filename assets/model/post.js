/* Interpretive layer for the two postal viewpoints. The 1881 diagram marks an
   area inside the turn. No surviving source identifies this particular door. */
window.buildPostalStudy = function ({scene,batch,x,y,z,turn,w,d,ridge,winter}) {
  const T = THREE;
  const office = new T.Group();
  office.name = 'Possible post office · conjectural fittings';
  office.position.set(x,y,z);
  office.rotation.y = turn;
  office.visible = false;
  scene.add(office);
  const board = batch(undefined,undefined,true,office);
  const ball = batch(new T.SphereGeometry(1,14,9),undefined,true,office);
  const lamp = batch(undefined,new T.MeshBasicMaterial(),false,office);
  const wood=0x6c452b, dark=0x3d2b24, green=0x1e3c37, gold=0xd9ac61, iron=0x352e28;

  // A second chimney echoes the two marks on the little house in the sketch.
  const stackX=w*.20, stackZ=-d*.31;
  board(stackX,ridge-.1,stackZ,.4,2.35,.43,0x8d4931);
  board(stackX,ridge+.94,stackZ,.51,.17,.54,0x6c3826);
  board(stackX,ridge+1.07,stackZ,.48,.1,.51,0x4b352c);
  for (let i=0;i<8;i++) board(stackX,ridge-.52+i*.18,stackZ,.411,.017,.442,0xaf8669);

  // Raised painted fascia. Keep the lettering on a real surface so it follows
  // the camera, the shadows and the perspective of the building.
  const canvas=document.createElement('canvas');
  canvas.width=1024;
  canvas.height=128;
  const ctx=canvas.getContext('2d');
  ctx.fillStyle='#163932';
  ctx.fillRect(0,0,1024,128);
  ctx.strokeStyle='#dbbc7e';
  ctx.lineWidth=4;
  ctx.strokeRect(9,9,1006,110);
  ctx.fillStyle='#ffedbf';
  ctx.textAlign='center';
  ctx.font='bold 76px Georgia, serif';
  ctx.fillText('ALICANTE   POST   OFFICE',512,90,935);
  const map=new T.CanvasTexture(canvas);
  map.colorSpace=T.SRGBColorSpace;
  map.anisotropy=8;
  board(0,3.1,.65,5.18,.72,.17,dark);
  const lettering=batch(undefined,new T.MeshLambertMaterial({map}),false,office);
  lettering(0,3.1,.744,5,.625,.025,0xffffff);
  board(0,3.48,.67,5.37,.08,.32,wood);
  board(0,2.73,.67,5.28,.075,.26,wood);
  if (winter) board(0,3.555,.67,5.36,.105,.32,0xe8f1fd);

  // Deep sashes, a brass slot, and a small lamp beside the door.
  for (const side of [-1,1]) {
    board(side*.49,1.34,.58,.115,2.11,.055,green);
    for (const e of [-1,1]) board(side*w*.29+e*.49,1.67,.57,.075,1.7,.045,green);
    board(side*w*.29,1.67,.58,1,.059,.06,green);
    board(side*w*.29,1.67,.58,.055,1.69,.06,green);
  }
  board(0,.93,.614,.49,.124,.05,gold);
  board(0,.93,.646,.406,.06,.017,iron);
  board(0,1.63,.612,.82,.043,.054,green);
  board(0,1.63,.612,.043,1.06,.054,green);
  ball(.39,1.06,.65,.053,.053,.067,gold);
  board(-.93,2.09,.62,.051,.051,.43,iron);
  for (const b of [1.64,2.01]) board(-.93,b,.8,.26,.07,.26,iron);
  for (const a of [-1,1]) for (const c of [-1,1])
    board(-.93+a*.1,1.82,.8+c*.1,.027,.32,.027,iron);
  lamp(-.93,1.82,.8,.19,.32,.19,winter ? 0xffcd7b : 0xdbb88a);

  // The boardwalk and parcels are imagined at human scale.
  for (let j=0;j<6;j++) board(0,.26,.6+j*.229,w-.06,.045,.219,j%2?0x9f7b5b:0xa78061);
  for (const [a,c,b] of [[2.52,1.09,.29],[2.42,1.11,.82],[1.63,1.25,.29]]) {
    for (let i=0;i<4;i++) board(a,b+.065+i*.13,c,.78,.126,.59,0xb99163);
    for (const e of [-1,1]) board(a+e*.31,b+.26,c,.068,.53,.61,wood);
    board(a,b+.258,c+.307,.693,.07,.034,wood,0,0,.55);
  }
  for (const [a,c,size] of [[-2.48,1.04,1],[-1.91,1.34,.74]]) {
    const base=.278;
    ball(a,base+.39*size,c,.33*size,.45*size,.32*size,0xaa906d);
    ball(a,base+.78*size,c,.19*size,.15*size,.17*size,0xa1835d);
    ball(a,base+.72*size,c,.21*size,.045*size,.22*size,dark);
    board(a,base+.42*size,c+.314*size,.18*size,.1*size,.018,0xe2cda7);
  }

  // The dotted oval surrounds the clearing, not a parcel or surveyed boundary.
  // A map annotation in model coordinates, it stays on the ground during orbit.
  const area = new T.Group();
  area.position.set(12,0,-5);
  area.rotation.y=.2;
  area.visible=false;
  scene.add(area);
  const dash=batch(undefined,new T.MeshBasicMaterial({fog:false,depthTest:false,depthWrite:false,
    transparent:true,opacity:.95}),false,area);
  for (let j=0;j<48;j++) {
    const a=j*Math.PI/24;
    const dx=26*Math.sin(a), dz=12*Math.cos(a);
    dash(26*Math.cos(a),.63,12*Math.sin(a),.46,.17,Math.hypot(dx,dz)*.077,
      0xffdd84,Math.atan2(-dx,dz));
  }
  return {office,area};
};
