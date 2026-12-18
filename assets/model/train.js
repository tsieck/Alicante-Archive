/* The March 12, 1884 Leadville Daily Herald supplies the count. The rolling stock,
   livery, stopping point and order of vehicles are an interpretation. */
window.buildSnowboundTrain = function buildSnowboundTrain(scene, path) {
  const T = THREE;
  const vector = (x, y, z) => new T.Vector3(x, y, z);
  const train = new T.Group();
  train.name = 'March 1884 · Seven locomotives and two coaches';
  train.visible = false;
  const stacks = [], headlamps = [];
  const sides = [-1, 1], halfPi = Math.PI/2;
  const iron = 0x212329, steel = 0x636870, graphite = 0x3b4145, black = 0x141619;
  const brass = 0xcca46a, oxblood = 0x79342a, wood = 0x4b2824, snow = 0xe8edf2;

  // Use arc length to keep the consist coupled around the bend. A body spans the
  // chord between its trucks. Each truck turns independently on its own axles.
  const start = path.findIndex(p => p.x >= -10.3 && p.z > 0);
  const lengths = [0];
  for (let i = start+1; i < path.length; i++) {
    lengths.push(lengths.at(-1) + path[i].distanceTo(path[i-1]));
  }
  function rail(metres) {
    let i = 1;
    while (lengths[i] < metres) i++;
    const t = (metres-lengths[i-1]) / (lengths[i]-lengths[i-1]);
    const p = path[start+i-1].clone().lerp(path[start+i], t);
    p.y += .159; // railhead, matching valley.js
    return p;
  }
  const frame = new T.Matrix4();
  const up = vector(0, 1, 0);
  function align(base, first, last) {
    const a = rail(base+first), b = rail(base+last);
    const x = b.clone().sub(a).normalize(), z = x.clone().cross(up).normalize();
    const y = z.clone().cross(x);
    frame.makeBasis(x,y,z).setPosition(a.lerp(b,.5).addScaledVector(x,-(first+last)/2));
  }
  const world = (x,y,z) => vector(x,y,z).applyMatrix4(frame);

  // Only one draw call per combination of primitive and finish.
  const batches = [];
  const part = new T.Object3D();
  const paint = new T.MeshLambertMaterial();
  const light = new T.MeshBasicMaterial();
  function batch(geometry, material = paint) {
    const elements = [];
    batches.push({geometry,material,elements});
    return (x,y,z,sx,sy,sz,tint,rx=0,ry=0,rz=0) => {
      part.position.set(x,y,z);
      part.scale.set(sx,sy,sz);
      if (rx.isQuaternion) part.quaternion.copy(rx);
      else part.rotation.set(rx,ry,rz);
      part.updateMatrix();
      elements.push([new T.Matrix4().multiplyMatrices(frame,part.matrix),new T.Color(tint)]);
    };
  }
  const cube = new T.BoxGeometry();
  const box = batch(cube), glow = batch(cube,light);
  const drum = batch(new T.CylinderGeometry(1,1,1,20));
  const ball = batch(new T.SphereGeometry(1,12,7));
  const lens = batch(new T.SphereGeometry(1,14,8),light);
  const rim = batch(new T.TorusGeometry(.91,.09,5,24));
  const flare = batch(new T.CylinderGeometry(1,.44,1,16));
  const lump = batch(new T.DodecahedronGeometry(1));
  function rod(from,to,size,tint) {
    const delta=to.clone().sub(from);
    const centre=from.lerp(to,.5);
    const distance=delta.length();
    const rotation=new T.Quaternion().setFromUnitVectors(up,delta.normalize());
    box(centre.x,centre.y,centre.z,size,distance,size,tint,rotation);
  }
  function vertical(x,y,z,r,h,tint) {
    drum(x,y,z,r,h,r,tint);
  }
  function horizontal(x,y,z,r,l,tint) {
    drum(x,y,z,r,l,r,tint,0,0,halfPi);
  }
  function wheel(x,r,driver=false) {
    drum(x,r,0,.072,1.22,.072,black,halfPi);
    for (const sign of sides) {
      const z = sign*.49;
      drum(x,r,z,r,.125,r,graphite,halfPi);
      drum(x,r,z+sign*.065,r*.87,.026,r*.87,black,halfPi);
      if (driver) {
        rim(x,r,z+sign*.08,r*.94,r*.94,.4,steel);
        for (let i=0; i<6; i++) {
          box(x,r,z+sign*.085,.052,r*1.72,.054,oxblood,0,0,i*Math.PI/6);
        }
      }
      drum(x,r,z+sign*.11,r*.25,.092,r*.25,steel,halfPi);
    }
  }
  function truck(offset) {
    align(offset,-.55,.55);
    wheel(-.55,.326);
    wheel(.55,.326);
    for (const sign of sides) {
      box(0,.49,sign*.656,1.54,.15,.13,iron);
      box(0,.34,sign*.656,.61,.12,.09,graphite);
      for (const side of sides) box(side*.55,.35,sign*.66,.23,.26,.15,graphite);
    }
    box(0,.684,0,1.35,.14,1.4,black);
  }
  function engine(offset, finish) {
    align(offset,2.2,6.6);
    // Wedge pilot, frame, four pairs of driving wheels and exposed valve gear.
    box(4.62,.858,0,7.06,.35,.72,black);
    box(1.12,.777,0,.23,.28,2.13,oxblood);
    box(1.12,.937,0,.25,.064,2.14,snow);
    box(.52,.682,0,1.14,.15,.21,iron);
    wheel(1.86,.338);
    for (let i=0;i<4;i++) wheel(3.36+1.08*i,.508,true);
    for (const sign of sides) {
      const nose=vector(.05,.147,0);
      rod(nose,vector(.83,.145,sign*1.03),.1,oxblood);
      for (let i=0;i<7;i++) {
        const z=i/7;
        rod(vector(.05+.78*z,.15,sign*z),vector(1.08,.726,sign*z),.069,oxblood);
      }
      rod(vector(1.25,.86,sign*.887),vector(2.01,1.61,sign*.45),.056,steel);
      horizontal(2.48,.68,sign*.685,.274,.72,iron);
      horizontal(2.108,.68,sign*.685,.25,.06,graphite);
      box(4.96,.39,sign*.659,3.4,.077,.083,steel);
      box(3.68,.544,sign*.76,1.9,.093,.11,steel,0,0,-.16);
      for (let j=0;j<4;j++) drum(3.36+1.08*j,.39,sign*.712,.081,.12,.081,brass,halfPi);
      box(4.38,1.206,sign*.762,4.61,.093,.46,iron);
      box(4.36,1.279,sign*.847,4.57,.055,.238,snow);
      horizontal(4.04,1.974,sign*.68,.037,4.43,brass);
      for (let i=0;i<5;i++) box(1.956+i*.988,1.972,sign*.59,.035,.033,.21,steel);
    }
    // Boiler jacket, smoke box, door, handwheel and oil headlamp.
    horizontal(4.265,1.793,0,.612,4.67,graphite);
    horizontal(2.038,1.793,0,.632,1.12,iron);
    for (const x of [2.62,3.65,4.73,5.88]) horizontal(x,1.793,0,.632,.05,brass);
    horizontal(1.477,1.793,0,.566,.082,steel);
    horizontal(1.42,1.793,0,.513,.078,iron);
    horizontal(1.356,1.793,0,.149,.063,brass);
    for (let i=0;i<12;i++) {
      const a=i*Math.PI/6;
      horizontal(1.38,1.793+.459*Math.sin(a),.459*Math.cos(a),.033,.05,steel);
    }
    box(1.544,2.401,0,.67,.084,.583,iron);
    box(1.535,2.693,0,.467,.513,.498,wood);
    box(1.535,2.973,0,.51,.056,.552,brass);
    box(1.535,3.031,0,.533,.067,.564,snow);
    horizontal(1.298,2.694,0,.216,.105,brass);
    lens(1.235,2.694,0,.055,.179,.179,0xffe4a5);
    headlamps.push(world(1.181,2.694,0));

    // Flared spark arrestor, domes, bell and whistle.
    vertical(2.283,2.779,0,.188,1.057,iron);
    vertical(2.283,2.425,0,.259,.158,black);
    flare(2.283,3.127,0,.448,.478,.448,iron);
    flare(2.283,3.469,0,.448,.222,.448,graphite,Math.PI);
    vertical(2.283,3.362,0,.459,.058,steel);
    vertical(2.283,3.592,0,.251,.072,black);
    stacks.push(world(2.283,3.65,0));
    for (const x of [3.52,5.49]) {
      vertical(x,2.593,0,.286,.555,iron);
      vertical(x,2.421,0,.33,.128,brass);
      vertical(x,2.809,0,.307,.058,brass);
      ball(x,2.863,0,.29,.164,.29,graphite);
    }
    flare(4.45,2.643,0,.185,.311,.185,brass,Math.PI);
    for (const side of sides) rod(vector(4.45,2.407,side*.27),vector(4.45,2.811,side*.13),.047,iron);
    box(4.45,2.816,0,.054,.05,.339,iron);
    vertical(5.994,2.704,.17,.054,.631,brass);

    // Enclosed wood cab with lit side windows and overhanging snow-capped roof.
    box(7.14,1.167,0,2.12,.156,2.23,iron);
    box(7.149,2.072,0,1.955,1.755,2.092,finish);
    for (const sign of sides) {
      const z = sign*1.058;
      box(7.16,1.824,z,1.907,.042,.044,brass);
      box(7.16,1.34,z,1.907,.04,.044,brass);
      for (const x of [6.699,7.578]) {
        box(x,2.401,z,.846,.944,.064,wood);
        glow(x,2.401,z+sign*.042,.728,.815,.027,0xffbe6e);
        box(x,2.401,z+sign*.066,.046,.845,.033,wood);
        box(x,2.537,z+sign*.066,.742,.051,.033,wood);
      }
      for (const end of [6.156,8.143]) {
        glow(end,2.396,sign*.767,.04,.807,.425,0xffcf85);
        box(end,2.396,sign*.768,.068,.05,.444,wood);
      }
      for (let i=0;i<3;i++) box(7.965,.519+i*.24,sign*1.027,.441,.056,.247,steel);
      box(7.14,3.04,sign*.563,2.43,.205,1.19,iron,-sign*.162);
      box(7.14,3.174,sign*.562,2.466,.112,1.206,snow,-sign*.162);
    }
    box(7.14,3.276,0,2.462,.063,.178,snow);
    box(8.545,.794,0,1.04,.167,.288,black);
  }
  function tender(offset) {
    truck(offset+.85);
    truck(offset+3.22);
    align(offset,.85,3.22);
    box(2.035,.843,0,4.068,.214,2.056,iron);
    box(2.035,1.332,0,3.853,.818,1.955,graphite);
    for (const sign of sides) {
      box(2.035,1.819,sign*.941,3.838,.286,.11,iron);
      box(2.035,1.985,sign*.942,3.848,.081,.154,snow);
      for (const y of [1.074,1.645]) box(2.035,y,sign*.986,3.656,.032,.031,brass);
      for (const x of [.236,3.834]) box(x,1.356,sign*.986,.031,.571,.031,brass);
    }
    box(3.322,1.802,0,1.298,.13,1.815,snow);
    vertical(3.42,1.906,0,.29,.123,iron);
    for (let i=0;i<6;i++) for (let j=0;j<4;j++) {
      const x=.388+i*.421, z=(j-1.5)*.416;
      const y=1.857+.19*Math.sin(i*3.6+j*.76)+.36*Math.cos(z*1.76);
      lump(x,y,z,.386,.345,.315,black,i*.671,j*.581);
      if ((i+j)%3===0) lump(x,y+.193,z,.266,.19,.32,snow);
    }
    box(4.288,.787,0,.607,.17,.243,black);
  }
  function coach(offset, finish) {
    truck(offset+2.6);
    truck(offset+10.6);
    align(offset,2.6,10.6);
    box(6.6,.845,0,12.466,.239,2.173,iron);
    box(6.6,1.948,0,10.506,2.014,2.32,finish);
    box(6.6,2.981,0,12.293,.176,2.486,wood);
    box(6.6,3.081,0,12.329,.101,2.514,snow);
    box(6.6,3.253,0,11.363,.301,1.294,finish);
    box(6.6,3.41,0,11.672,.099,1.488,iron);
    box(6.6,3.526,0,11.7,.146,1.523,snow);
    for (const sign of sides) {
      const z = 1.168*sign;
      for (const y of [1.108,1.604,2.79]) box(6.6,y,z,10.421,.046,.044,brass);
      for (let i=0;i<12;i++) {
        const x=1.869+i*.86;
        box(x,2.193,z,.757,1.045,.053,wood);
        glow(x,2.193,z+sign*.042,.632,.921,.031,(i%4===0)?0xd28f50:0xffc578);
        box(x,2.379,z+sign*.06,.667,.068,.034,wood);
        box(x,3.253,sign*.66,.652,.174,.042,iron);
        box(x,1.352,z,.698,.313,.04,wood);
      }
    }
    for (const side of sides) {
      const x=6.6+side*6.013;
      box(x,1.85,0,.055,.055,1.9,brass);
      box(x,1.446,0,.05,.047,1.9,iron);
      box(x+side*.35,.77,0,.676,.182,.21,iron);
      for (const sign of sides) {
        box(x,1.935,sign*.936,.062,2.01,.064,iron);
        for (let i=0;i<3;i++) {
          box(x-side*.36,.394+i*.197,sign*(1.256-.105*i),.674,.063,.239,steel);
        }
      }
      const door=6.6+side*5.27;
      box(door,1.911,0,.072,1.943,.813,wood);
      glow(door+side*.041,2.213,0,.039,.824,.614,0xffb96c);
    }
  }

  const pitch=13.2;
  const cabs=[0x873629,0x3b4941,0x712e26,0x5e372b,0x803224,0x3c4b45,0x77372c];
  for (let i=0;i<7;i++) {
    engine(i*pitch,cabs[i]);
    tender(i*pitch+8.73);
  }
  coach(7*pitch,0x803426);
  coach(8*pitch,0x693328);

  for (const {geometry,material,elements} of batches) {
    const mesh = new T.InstancedMesh(geometry,material,elements.length);
    for (const [i,[matrix,color]] of elements.entries()) {
      mesh.setMatrixAt(i,matrix);
      mesh.setColorAt(i,color);
    }
    mesh.castShadow=mesh.receiveShadow=material===paint;
    train.add(mesh);
  }
  scene.add(train);
  return {stacks, headlamps, rail, pitch, setVisible(on) {train.visible=on;}};
};
