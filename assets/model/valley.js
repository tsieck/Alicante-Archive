/* A study after WHJ-757. Coordinates are local model metres, not survey coordinates.
   +X runs right across the photograph, +Z toward the photographer, Y up.
   Curves preserve the nesting and crossings, but distances are compressed. */
window.buildValley = function buildValley(scene, winter, mine, cabin, approachGrade, passGrade) {
  const T = THREE;
  const v = (x, y, z) => new T.Vector3(x, y, z);
  const { sin, cos, hypot, abs, max, min, PI } = Math;
  const color = value => new T.Color(value);
  const mix = (a, b, t) => a + (b - a) * t;
  const ramp = (a, b, v) => {
    const f = min(1, max(0, (v - a) / (b - a)));
    return f * f * (3 - 2 * f);
  };
  let seed = 757;
  const rand = () => (seed = Math.imul(1664525, seed) + 1013904223 >>> 0) / 4294967296;
  const range = (a, b) => mix(a, b, rand());
  const pick = items => items[Math.floor(rand() * items.length)];
  const randomGrid = Float32Array.from({length: 65536}, () => rand() - .5);
  function noise(x, z) {
    const i = Math.floor(x), j = Math.floor(z);
    const u = ramp(0, 1, x-i), w = ramp(0, 1, z-j);
    const at = (a, b) => randomGrid[(a & 255) + (b & 255) * 256];
    return mix(mix(at(i,j), at(i+1,j), u), mix(at(i,j+1), at(i+1,j+1), u), w);
  }
  function texture(type) {
    const canvas = document.createElement('canvas');
    const size = canvas.width = canvas.height = 512;
    const ctx = canvas.getContext('2d');
    const pixels = ctx.createImageData(size, size);
    for (let i = 0; i < size * size; i++) {
      const x = i % size, y = Math.floor(i / size);
      let c;
      if (type === 'ground') {
        c = 213 + range(-30, 30) + noise(x/5, y/5)*46 + noise(x/23, y/23)*38;
      } else {
        const width = type === 'shingles' ? 20 : 32;
        const row = Math.floor(y / width);
        const col = Math.floor((x + (row%2)*7) / 16);
        c = 219 + noise(x/2, y/43)*24 + range(-15, 15);
        if (type === 'shingles') c += noise(col, row)*41 + (y % width)*.85 - 13;
        else c += noise(Math.floor(x / 16), 2)*37 + noise(x, y/82)*32;
      }
      const k = i*4;
      pixels.data[k] = pixels.data[k+1] = pixels.data[k+2] = c;
      pixels.data[k+3] = 255;
    }
    ctx.putImageData(pixels, 0, 0);
    if (type !== 'ground') {
      for (let y = 0; y < size; y += 20) {
        if (type === 'shingles') {
          ctx.fillStyle = '#251d1b99';
          ctx.fillRect(0, y, size, 1.4);
        }
        for (let x = type === 'shingles' ? -(y/20%2)*7 : 0; x < 520; x+=16) {
          ctx.fillStyle = '#35271d85';
          ctx.fillRect(x, y, 1.1, 20);
          ctx.fillStyle = '#fff6';
          ctx.fillRect(x + 1, y, 1, 20);
        }
      }
    }
    const map = new T.CanvasTexture(canvas);
    map.colorSpace = T.SRGBColorSpace;
    map.wrapS = map.wrapT = T.RepeatWrapping;
    map.anisotropy = 4;
    return map;
  }

  // Group repeated pieces by geometry and material to keep the draw count small.
  const cube = new T.BoxGeometry();
  const batches = [];
  const lambert = options => new T.MeshLambertMaterial(options);
  function batch(geometry = cube, material = lambert(), shadow = true, parent = scene) {
    const items = [];
    batches.push(() => {
      if (!items.length) return;
      const mesh = new T.InstancedMesh(geometry, material, items.length);
      items.forEach(([matrix, shade], i) => {
        mesh.setMatrixAt(i, matrix);
        mesh.setColorAt(i, shade);
      });
      mesh.receiveShadow = true;
      mesh.castShadow = shadow;
      parent.add(mesh);
      items.length = 0;
    });
    const obj = new T.Object3D();
    return function piece(x, y, z, width, height, depth, paint, yaw=0, pitch=0, roll=0) {
      obj.position.set(x, y, z);
      obj.rotation.set(pitch, yaw, roll, 'YXZ');
      obj.scale.set(width, height, depth);
      obj.updateMatrix();
      items.push([obj.matrix.clone(), color(paint)]);
    };
  }
  const block = batch();
  const timber = batch(cube, lambert({map: texture('boards')}));
  const shingle = batch(cube, lambert({map: texture('shingles')}));
  const light = winter ? batch(cube, new T.MeshBasicMaterial(), false) : block;
  const snow = 0xf2f7ff;
  const bank = winter && batch(new T.SphereGeometry(1,12,7), lambert(), false);
  const stone = batch(new T.DodecahedronGeometry(.55), lambert(), false);
  function beam(a, b, width, height, paint, make=block) {
    const d = b.clone().sub(a);
    const mid = a.clone().lerp(b, .5);
    make(mid.x, mid.y, mid.z, width, height, d.length()+.01, paint,
      Math.atan2(d.x,d.z), -Math.atan2(d.y,hypot(d.x,d.z)));
  }
  function surface(positions, colors, indices, options={}, uv) {
    const geom = new T.BufferGeometry();
    geom.setAttribute('position', new T.Float32BufferAttribute(positions,3));
    geom.setAttribute('color', new T.Float32BufferAttribute(colors,3));
    if (uv) geom.setAttribute('uv', new T.Float32BufferAttribute(uv,2));
    geom.setIndex(indices);
    geom.computeVertexNormals();
    const mesh = new T.Mesh(geom, lambert({vertexColors:true, side:T.DoubleSide, ...options}));
    mesh.receiveShadow = true;
    scene.add(mesh);
    return mesh;
  }

  // The two alignments in the caption and the nested turns on the Leadville sheet.
  function route(points) {
    const path = new T.CatmullRomCurve3(points.map(p => v(...p)));
    path.arcLengthDivisions = 1400;
    return path.getSpacedPoints(Math.round(path.getLength()/.64));
  }
  const grande = route([
    [-350,-55],[-170,-38],[-122,-32],[-98,-23],[-87,-7],[-74,9],[-48,17],
    [-26,19],[-10,17],[17,11],[46,4],[70,-5],[83,-23],[80,-42],[65,-56],
    [38,-61],[-14,-61],[-88,-60],[-180,-75],[-350,-107]
  ].map(([x,z])=>[x,0,z]));
  // Apply the two 1895 average slopes along the shortened Rio Grande
  // centreline. The zero point opposite the shops is an interpretation.
  // Roadbed cuts, the shed, bridges, winter train and ride share this path.
  const stationIndex = grande.findIndex(p=>p.x>=0 && p.z>0);
  for (const direction of [-1,1]) {
    const slope = direction<0 ? -approachGrade : passGrade;
    for (let i=stationIndex+direction; i>=0 && i<grande.length; i+=direction) {
      const p=grande[i], previous=grande[i-direction];
      p.y=previous.y + Math.hypot(p.x-previous.x,p.z-previous.z)*slope;
    }
  }
  const park = route([
    [-350,8,105],[-170,12,103],[-80,13,95],[-14,14,94],[51,15,89],
    [109,16,61],[143,17,12],[145,18,-39],[114,19,-85],[65,20,-102],
    [-25,21,-101],[-110,22,-102],[-185,23,-120],[-350,25,-183]
  ]);
  // The mine looks north. One line curves west of the mill site (USGS
  // plate 23). The railway and river are context, not surveyed positions.
  const siding = mine && !cabin && route([[-410,-14,-476],[-305,-17,-290],
    [-211,-18,-186],[-183,-19,-118],[-192,-20,-55],[-236,-21,-13],[-358,-24,12],[-475,-25,14]]);
  // Sample both roadbeds into a small spatial index for terrain cuts.
  const near = new Map();
  const key = (x,z) => Math.floor(x/12) * 512 + Math.floor(z/12);
  for (const path of cabin ? [] : mine ? [siding] : [grande,park]) {
    path.forEach((p,i) => {
      if (i%3) return;
      for (let j=-1; j<=1; j++) for(let k=-1; k<=1; k++) {
        const id = key(p.x,p.z) + j * 512 + k;
        if (!near.has(id)) near.set(id,[]);
        near.get(id).push(p);
      }
    });
  }
  function roadbed(x,z) {
    let d = 144, elevation = 0;
    const bucket = near.get(key(x,z));
    if (bucket) for (const p of bucket) {
      const dist = (x-p.x)**2 + (z-p.z)**2;
      if (dist < d) { d = dist; elevation = p.y; }
    }
    return [Math.sqrt(d), elevation];
  }
  const stream = mine ? x => 144 + .55*x + 9*sin(x*.047) + 1.6*sin(x*.16) : x => -27 + sin(x*.049)*4 + sin(x*.128)*1.7 + sin(x*.22)*.54;
  const water = mine ? x => -28 + .006*x : x => -3.3 + .021*x;
  const clearing = cabin
    ? (x,z) => ramp(0,9,max(abs(x+3)-10,abs(z)-7)+noise(x*.2,z*.2)*2)
    : mine ? (x,z) => ramp(0,16,min(max(abs(x+144)-16,abs(z+70)-11),
      max(abs(x-132)-26,abs(z-78)-21))+noise(x*.2,z*.2)*3)
    : (x,z) => ramp(0, 13, max(-11-x,x-34,z-5,-16-z));
  const trail = (x,z) => cabin ? abs(x+.8+sin(z*.48)) :
    abs(z-64-6*sin(x*.074)+128*ramp(119,-143,x));
  function height(x,z,bed=roadbed(x,z)) {
    const [dist,level] = bed;
    const creek = abs(z-stream(x));
    const ridge = max(0,-z-99, min(16,(z-112)*.22),x-142);
    const slope = ramp(0, 66, ridge);
    const rough = noise(x*.035,z*.035)*3 + noise(x*.12,z*.12)*.82 + noise(x*.45,z*.45)*.24;
    const knolls = noise(x/75,z/81)*18 + noise(x/30,z/29)*7 + noise(x/8,z/10)*1.8;
    let y;
    if (mine) {
      const ledge = cabin ? 0 : 32*ramp(-141,123,x)-16;
      const ridgeDist = max(-z-(cabin?18:125),x-(cabin?28:183),z-stream(x)-44,-x-330);
      const steepness = ramp(-10,78,ridgeDist);
      y = ledge + rough + knolls * (.36 + steepness*1.8) +
        max(0,ridgeDist)*(.62 + .24*noise(x/120,z/72)) -
        (cabin?28:10)*ramp(-180,-250,x);
      y = mix(ledge-.12+.045*rough, y, clearing(x,z)*(.48+.52*ramp(1,6,trail(x,z))));
      // The 1880 tunnel enters the hillside behind the timber sets.
      if (cabin) y += (4.1+rough)*ramp(-4,-7.6,z)*ramp(1,-6,x)*ramp(-25,-12,x)*ramp(-29,-17,z);
      y = mix(water(x)+1.4,y,ramp(4,46,creek));
      y = mix(level-.21,y,ramp(2.2,11.9,dist));
      return mix(water(x)-.58,y,ramp(1.15,6.7,creek));
    }
    y = rough + ramp(-45,-116,z)*23 + ramp(23,110,z)*17 + ramp(84,164,x)*13;
    y += max(0,ridge)*(.52 + .23*noise(x/135,z/68)) + slope*knolls*2.3;
    y += max(-10, min(x, 0)*.028) * (1-ramp(-45,-90,z));
    y += ramp(-40,-68,z)*(1-ramp(-68,-103,z))*max(0,2-x*.024);
    y = mix(-.12 + .05*rough, y, clearing(x,z));
    y = mix(level-.21, y, ramp(2.2,10.8,dist));
    return mix(water(x)-.58,y,ramp(1.15,6.7 + max(0,x-120)*.6,creek));
  }
  function ground() {
    const pos=[], colors=[], uv=[], tris=[];
    function axis(limit) {
      const values = [];
      for (let a=-560; a<=560; a+=abs(a)>limit+90?6:abs(a)>limit?2:1) values.push(a);
      return values;
    }
    const xs = axis(mine && !cabin ? 201 : 162), zs = axis(125);
    zs.forEach((z,j) => xs.forEach((x,i) => {
      const bed = roadbed(x,z);
      const y = height(x,z,bed);
      const mottling = noise(x/11,z/11) + noise(x/4,z/4)*.45;
      const slide = abs(x + 49 + (z+110)*.53 + 7*noise(x/18,z/20));
      const rock = max(ramp(36,117,y + 56*mottling), ramp(-117,-145,z)*ramp(24,3,slide));
      const tint = color(0xb5ad74).lerp(color(0x6b7846), ramp(-.43,.5,mottling));
      tint.lerp(color(0x928674), rock);
      tint.lerp(color(0xdab786), ramp(1,0,clearing(x,z))*.96);
      tint.lerp(color(0x77755f), ramp(5,1,abs(z-stream(x))));
      tint.lerp(color(0xd4b78d), ramp(4.4,2,bed[0])*.93);
      if (!mine) {
        // An imagined walk from the inner grade to the storefronts. Keep the
        // full strip between rail and river clear, as it is in Jackson's view.
        const trackside = abs(z - (4.1 - x*.207)) + noise(x*.62,z*.51)*.9;
        const entrance = abs(x - .16*z + .6*sin(z*.41)) + noise(x*.91,z*.83)*.6;
        tint.lerp(color(0x947453),ramp(2.4,.35,trackside)*ramp(-14,-4,x)*ramp(27,17,x));
        tint.lerp(color(0x886645),ramp(2.2,.36,entrance)*ramp(15,11,z)*ramp(-1,1,z));
      } else {
        const wear = trail(x,z)+noise(x*.75,z*.45)*.65;
        const fade = cabin ? ramp(1,4,z)*ramp(38,11,z) : ramp(-192,-146,x)*ramp(132,118,x);
        tint.lerp(color(0x947350),ramp(3,.1,wear)*fade);
        tint.lerp(color(0x82774a),ramp(0,.65,mottling)*clearing(x,z)*.8);
      }
      const occlusion = mine ? 1 : ramp(0,1.5,max(-4-x,x-4,z-.5,-10-z));
      tint.multiplyScalar((.68+occlusion*.32)*range(.87,1.11)*(1+noise(x/56,z/52)*.24));
      let depth = 0;
      if (winter) {
        // Snow builds up unevenly against the roadbeds and the walls of the shed.
        const track = ramp(.9,3.2,bed[0]);
        const bank = ramp(1.05,2.4,bed[0])*ramp(5,2.8,bed[0]);
        const drift = noise(x*.18,z*.27) + noise(x*.071,z*.087)*.61;
        const cover = .49 + drift*.43 + bank*.29;
        const street = .23 + .16*drift + ramp(3,1,z)*.2;
        depth = mix(.286, mix(street,cover,clearing(x,z)), track);
        depth *= ramp(.95,2.8,abs(z-stream(x)));
        if (x < -12 && x > -86 && z > -9) depth *= ramp(1.7,3,bed[0]);
        tint.set(0xe5effc).lerp(color(0x8391a8),rock*.47);
        tint.lerp(color(0xa4b8cd),1-track);
        tint.multiplyScalar((1+drift*.12)*(.66+occlusion*.34));
      }
      pos.push(x,y+depth,z);
      colors.push(...tint.toArray());
      uv.push(x/8,z/8);
      if (i && j) {
        const k = pos.length/3 - 1, n = xs.length;
        tris.push(k-n-1,k-1,k,k-n-1,k,k-n);
      }
    }));
    surface(pos,colors,tris,winter ? {} : {map:texture('ground')},uv);
    const xyz=[], shades=[], faces=[];
    for (let x=-365; x<=365; x+=.5) {
      const k = xyz.length/3;
      for (let j=-2; j<=2; j++) {
        const z = stream(x) + 1.45*j;
        xyz.push(x,water(x)+range(-.03,.03),z);
        shades.push(...color(winter ? (j%2 ? 0xb3c5d3 : 0x587288) : (j%2 ? 0x79928c : 0x598083)).multiplyScalar(range(.78,1.3)).toArray());
        if (k && j>-2) {
          const t = xyz.length/3-1;
          faces.push(t-6,t-1,t,t-6,t,t-5);
        }
      }
    }
    surface(xyz,shades,faces);
  }
  ground();

  const traces = [];
  function railway(path, tint, hasShed) {
    const steel = batch(cube, new T.MeshStandardMaterial({metalness:.27,roughness:.53}));
    const ballast = batch(cube, lambert({map:texture('ground')}), false);

    const wood = [0x735440,0x624836,0x4d3b32,0x684d37,0x735945];
    function offset(i,d,h=0) {
      const p = path[i];
      const dir = path[Math.min(i+1,path.length-1)].clone().sub(path[Math.max(0,i-1)]).normalize();
      return v(p.x-dir.z*d,p.y+h,p.z+dir.x*d);
    }
    const ribbon = [], faces = [];
    for (let i=0; i<path.length; i++) {
      const p = path[i];
      const under = abs(p.z-stream(p.x))<5;
      const step = Math.min(i+1,path.length-1);
      if (i<path.length-1 && !under)
        beam(offset(i,0,-.19),offset(step,0,-.19),2.8,.17,0xb19a84,ballast);
      beam(offset(i,-1,-.05),offset(i,1,-.05),range(.16,.2),.145,pick(wood));
      for (const side of [-1,1]) {
        if (i%2===0 && i<path.length-1) {
          const k = Math.min(i+2,path.length-1);
          beam(offset(i,side*.49,.086),offset(k,side*.49,.086),.073,.128,0x756a5e,steel);
          beam(offset(i,side*.49,.147),offset(k,side*.49,.147),.072,.023,0xc4bfb2,steel);
        }
        if (under) {
          beam(offset(i,side*.63,-.34),offset(step,side*.63,-.34),.39,.53,0x584634);
          if (i%4 === 0) {
            const pier = offset(i,side*.67,-.45);
            beam(pier,v(pier.x,water(pier.x)-1,pier.z),.34,.33,0x514438);
            if (i>4) beam(offset(i-4,-side*.67,-.51),v(pier.x,water(pier.x),pier.z),.19,.16,0x7d6550);
          }
        }
      }
      if (hasShed && i%3===0 && p.x>-86 && p.x<-13 && p.z>-7) shedBay(i,offset);
      if (winter && !under && i%6===0 && p.x>-100 && p.x<125) {
        for (const side of [-1,1]) {
          const onShed=hasShed && p.x < -12 && p.x > -86 && p.z>-9;
          const at=offset(i,side*(onShed ? 2.9 : 2.18),.08);
          const wind=.5+.4*sin(i*.11+side);
          bank(at.x,at.y,at.z,1.2,.37+.66*wind,3.4,snow,
            Math.atan2(path[step].x-p.x,path[step].z-p.z));
        }
      }
      const k = ribbon.length/3;
      for (const side of [-1,1]) ribbon.push(...offset(i,side*1.35,.55).toArray());
      if (i) faces.push(k-2,k-1,k,k-1,k+1,k);
    }
    const geo = new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(ribbon,3));
    geo.setIndex(faces);
    const mesh = new T.Mesh(geo,new T.MeshBasicMaterial({
      color:tint, side:T.DoubleSide, fog:false, depthTest:false, depthWrite:false,
      transparent:true,opacity:.94
    }));
    mesh.visible = false;
    mesh.renderOrder = 3;
    scene.add(mesh);
    traces.push(mesh);
  }
  function shedBay(i, offset) {
    const a = (d,h) => offset(i,d,h);
    const b = (d,h) => offset(i+3,d,h);
    const brown = pick([0x835e42,0x805f46,0x926b4f,0x70513e]);
    for (const side of [-1,1]) {
      const end = side*2.07;
      beam(a(end,-.36),a(end,4.44),.25,.26,brown);
      beam(a(end,4.25),b(end,4.25),.33,.38,0x564130);
      beam(a(end,-.1),b(end,-.1),.36,.33,0x473628);
      beam(a(end,3.35),a(end*.54,4.32),.18,.18,brown);
      // Repeated exterior struts, plank cladding and a shallow roof.
      beam(a(side*3.18,-.32),a(side*2.22,4.4),.18,.19,0xac8968);
      for (let j=0; j<16; j++) {
        const h = j*.259+.1;
        beam(a(end,h), b(end,h), .13, .256, pick([0x543e32,0x533d2e,0x644c3a,0x624431]));
      }
      const centre = a(side*1.31,4.84);
      const next = b(side*1.31,4.84);
      const d = next.clone().sub(centre);
      centre.lerp(next,.5);
      const angle = Math.atan2(d.x,d.z);
      shingle(centre.x,centre.y,centre.z,2.73,.21,d.length()+.2,
        pick([0x776151,0x897163,0x806b5d]),angle,0,side*.23);
      if (winter) block(centre.x,centre.y+.23,centre.z,2.85,.31,d.length()+.25,snow,angle,0,side*.23);
      beam(a(0,5.14),a(side*2.7,4.49),.17,.23,brown);
      beam(a(side*2.62,4.46),b(side*2.62,4.46),.17,.18,0x694b33);
    }
    beam(a(-2.3,4.39),a(2.3,4.39),.28,.3,0x966c47);
    beam(a(0,5.17),b(0,5.17),.2,.16,0x564131);
    if (b(0,0).x>=-13) {
      for (const side of [-1,1]) {
        beam(b(side*2.09,-.37),b(side*2.09,4.52),.31,.31,brown);
        beam(b(side*2.09,3.18),b(side*.87,4.32),.22,.2,brown);
        beam(b(side*2.7,4.46),b(0,5.13),.27,.3,brown);
      }
      beam(b(-2.54,4.26),b(2.54,4.26),.35,.37,0x896243);
    }
  }
  let postal;
  if (cabin) {
    window.buildLodeCabin({v, block, timber, shingle, beam, batch, stone, range, pick});
  } else if (mine) {
    railway(siding,0x72dfed,false);
    window.buildReedMine({v, block, timber, shingle, beam, batch, stone, range, pick});
  } else {
    railway(grande,0xff8341,true);
    railway(park,0x72dfed,false);
    town();
  }
  function town() {

    // Only the front elevations can be read from Jackson. Roof pitches, returns,
    // framing and the colours of the cladding are interpretive.
    function building(x,z,w,d,h,paint,roof,front=0,turn=0,study=false) {
      const y = height(x,z)+.11;
      const trim = color(paint).multiplyScalar(1.19);
      const foundation = 0x514032;
      const P = (a,b,c) => v(x+a*cos(turn)+c*sin(turn),y+b,z-a*sin(turn)+c*cos(turn));
      function part(a,b,c,s,t,u,shade,make=block,roll=0) {
        const p = P(a,b,c);
        make(p.x,p.y,p.z,s,t,u,shade,turn,0,roll);
      }
      part(0,-.1,-d/2,w-.2,1.15,d-.15,foundation);
      part(0,h/2+.12,-d/2,w,h,d,paint,timber);
      const rise = w*.255;
      for (let j=0;j<19;j++) {
        const t = j/19;
        part(0,h+.1+rise*t,-d/2,w*(1-t),rise/19+.04,d,color(paint).multiplyScalar(.68));
      }
      for (const side of [-1,1]) {
        const reach = w/2+.35;
        part(side*reach/2,h+rise+.17-reach*.255,-d/2,reach*1.13,.17,d+.64,roof,shingle,-side*.473);
        if (winter) part(side*reach/2,h+rise+.39-reach*.255,-d/2,reach*1.15,.32,d+.78,snow,block,-side*.473);
        part(side*reach/2,h+rise+.1-reach*.255,-d-.33,reach*1.13,.19,.14,trim,block,-side*.473);
        part(side*reach/2,h+rise+.1-reach*.255,.33,reach*1.13,.19,.14,trim,block,-side*.473);
        part(side*(w/2-.055),h/2,-.005,.13,h+.15,.16,trim);
        for (let f=2; f<d-1; f+=3.35) {
          for (let a=1.75; a<h; a+=2.8) {
            part(side*(w/2+.02),a,-f,.09,1.38,.94,trim);
            part(side*(w/2+.07),a,-f,.035,1.2,.78,winter?0xf2b56c:0x2a3130,light);
            part(side*(w/2+.1),a,-f,.04,.065,.86,trim);
          }
        }
      }
      part(0,h+rise+.2,-d/2,.21,.17,d+.8,foundation);
      if (front) {
        part(0,front/2+.07,.32,w,front,.2,paint,timber);
        for (const s of [-1,1]) part(s*(w/2-.11),front/2,.45,.17,front,.14,trim);
        part(0,front-.23,.45,w+.25,.18,.27,trim);
        part(0,front,.39,w+.38,.12,.51,foundation);
        if (winter) part(0,front+.15,.39,w+.48,.19,.61,snow);
        part(0,front-.13,.43,w+.32,.09,.42,trim);
        part(0,.12,1.12,w+.1,.24,1.46,0x9d7d5c,timber);
        part(0,.02,1.94,1.72,.14,.36,0x856649);
        for(let i=0;i<4;i++) part(0,.26,1.79-i*.35,w,.018,.018,0x624e39);
      }
      function opening(a,b,width,t,door=false) {
        const face = front ? .45 : .03;
        part(a,b,face,width+.24,t+.21,.135,trim);
        const lit = winter && !door && (b<3 || a<=0);
        part(a,b,face+.074,width,t,.035,lit ? (a<0 ? 0xffca80 : 0xf4a55b) : (door ? 0x493120 : 0x252b2a),lit ? light : block);
        part(a,b+t/2+.105,face+.055,width+.37,.095,.22,trim);
        part(a,b-t/2-.08,face+.045,width+.35,.09,.24,foundation);
        if (door) {
          part(a,b+.3,face+.115,width*.77,t*.49,.05,winter?0xef9950:0x232922,light);
          part(a,b-.57,face+.115,width*.74,t*.26,.04,0x624631);
          part(a+.39,b-.25,face+.16,.068,.068,.1,0xcc9862);
        } else {
          part(a,b,face+.107,width,.06,.04,trim);
          part(a,b,face+.107,.046,t,.04,trim);
        }
      }
      opening(0,1.31,1.03,2.12,true);
      if (w>=4.2) for (const s of [-1,1]) opening(s*w*.29,1.67,w*.151,front?1.62:1.1);
      if (h>4) {
        part(0,3.08,.52,w+.14,.125,.28,trim);
        for (const s of [-1,0,1]) opening(s*w*.28,4.69,.82,1.83);
      }
      part(-w*.2,h+rise-.1,-d*.73,.4,2.35,.43,0x764432);
      part(-w*.2,h+rise+1.04,-d*.73,.53,.2,.57,0x593929);
      if (study) {
        // The application places the office at the station. Its drawing is
        // symbolic. Keep our choice of doorway out of the photographic view.
        postal=window.buildPostalStudy({scene,batch,x,y,z,turn,w,d,ridge:h+rise,winter});
        for (const s of [-1,1]) {
          for (const [b,t] of [[1.67,1.62],[4.69,1.83]]) {
            const a=s*w*(b<3?.29:.28);
            part(a,b+t/2+.2,.52,1.32,.07,.26,foundation);
            part(a,b-t/2-.12,.54,1.23,.045,.3,trim);
          }
          // Stepped cornice and end brackets visible even from the grade.
          part(s*(w/2-.16),front-.39,.55,.26,.53,.26,foundation);
          part(s*(w/2-.16),front-.63,.6,.18,.17,.18,trim);
        }
        for (let i=-7;i<=7;i++) part(i*.38,front-.4,.56,.15,.18,.14,trim);
        part(0,front-.51,.46,w-.34,.075,.18,foundation);
        part(0,.18,2.03,2.16,.13,.42,0x937053,timber);
        part(0,.04,2.34,2.27,.15,.34,0x826142,timber);
      }
    }
    building(0,0,6.7,10,5.74,0xf2e2b9,0xa0866d,7.37,-.09,true);
    building(5.51,-.61,4.1,6.8,2.8,0x856047,0x8e7760,0,-.08);
    building(10.81,-3.7,5.15,7.7,3.05,0xe2d7b8,0xaf8f77,4.82,-.08);
    building(15.52,-4.4,4.12,6,2.79,0xc29368,0x816653,4.32,-.09);
    building(19.35,-5.4,3.21,4.95,2.43,0x866245,0x8c7662,0,-.14);
    building(27.95,-9.2,4.9,7.3,2.66,0x815b40,0xcfba98,0,-.85);
    // Open framing seen just to the left of the tallest facade.
    for (const x of [-7.15,-3.97]) {
      for (const z of [-5.4,-2.7,.3]) block(x,2.04,z,.13,4.85,.13,0x876747);
      for (const y of [1.9,4.13]) block(x,y,-2.55,.14,.15,6.26,0x8e6549);
    }
    for (const z of [-5.4,-2.7,.3]) {
      for (const y of [1.9,4.13]) block(-5.58,y,z,3.56,.15,.13,0x8f6a46);
      beam(v(-7.15,.08,z),v(-3.97,4.12,z),.13,.11,0x917054);
    }
    for (let i=0;i<14;i++) block(-6.8, .2+i*.086, 1.48, 4.72,.08,.44,0x957047,range(-.055,.055));

  }

  // A fir crown is made of irregular sprays, with a darker underside and exposed trunk.
  function growth(kind, layers, sprays) {
    const pos=[], shades=[];
    function add(a,b,c,shade) {
      for(const pt of [a,b,c]) {
        pos.push(...pt);
        shades.push(shade,shade,shade);
      }
    }
    if (kind==='fir') {
      for (let j=0;j<layers;j++) {
        const f=(j+.2)/layers, y=.26+.76*f;
        const r=.17*(1-.87*f)*range(.87,1.1);
        for(let k=0;k<sprays;k++) {
          const a=(k+rand()*.44)*PI*2/sprays+2*j;
          const reach=r*range(.59,1.26), h=y-range(.03,.13);
          const point = (t,l,b) => [sin(t)*l,b,cos(t)*l];
          const tip = point(a,reach,h);
          const mid = point(a,.52*reach,h+.046);
          const root = [0,min(1,y+.08),0];
          for (const side of [-1,1]) {
            const lobe = point(a+side*.58,reach*.72,h-.02);
            const shade = (.45+f*.47)*range(.69,1.19);
            if (winter && (j+k)%3!==0) {
              // Separate pale upper sprays from the dark needles underneath.
              add(root,lobe,mid,shade*1.31);
              add(lobe,mid,tip,shade*.72);
              continue;
            }
            add(root,lobe,mid,winter ? shade*.085 : shade);
            add(lobe,mid,tip,shade*(winter ? .065 : .88));
          }
        }
      }
    } else {
      for(let j=0;j<sprays;j++) {
        const x=range(-.36,.36), z=range(-.36,.36);
        add([x-.15,0,z-.045],[x+.1,0,z+.08],[x*1.45,range(.38,1),z*1.42],range(.65,1));
      }
    }
    const geometry = new T.BufferGeometry();
    geometry.setAttribute('position',new T.Float32BufferAttribute(pos,3));
    geometry.setAttribute('color',new T.Float32BufferAttribute(shades,3));
    geometry.computeVertexNormals();
    return batch(geometry,lambert({vertexColors:true,side:T.DoubleSide}),kind==='fir');
  }
  const branch = growth('fir',10,8), distant = growth('fir',6,5), tuft = growth('grass',1,10);
  const greens = [0x304936,0x32473b,0x4d6141,0x30443b,0x556037,0x344c35];
  function fir(x,z,h) {
    if (mine && (clearing(x,z)<.86 || trail(x,z)<4 ||
        roadbed(x,z)[0]<4.5 || abs(z-stream(x))<4 || (cabin && z>0 && abs(x)<18 && z<34))) return;
    const y=height(x,z);
    const width=h*range(.71,1.15);
    const tree=hypot(x,z)<100?branch:distant;
    block(x,y+h*.41-.2,z,h*.018,h*.86+.5,h*.018,0x463b2b);
    const needles=pick(greens);
    tree(x,y-.26,z,width,h,width,winter ? 0xafc5d2 : needles,rand()*PI,range(-.041,.041));
  }
  for (let i=0; i<8550; i++) {
    const x=range(-292,290),z=range(-298,238);
    const bed=roadbed(x,z);
    if (bed[0]<4.3 || abs(z-stream(x))<4 || clearing(x,z)<1 || height(x,z,bed)>97) continue;
    if (!mine && z<42 && z>-50 && abs(x)<86) continue;
    if (!mine && z>19 && z<120 && x>-54 && x<38) continue;
    if (z<-106 && abs(x+49+(z+110)*.53)<18) continue;
    if (noise(x/41,z/31)+range(-.43,.55)<(abs(z)<85?.32:.04)) continue;
    fir(x,z,range(3,13)*(abs(z)<70?.82:1.08));
  }
  for (const [x,z,h] of [[-58,38,10],[-56,36,6],[46,36,12],[44,35,7],[40,47,9],
    [-46,50,13],[-44,48,8],[-37,41,5],[35,44,7],[33,52,10],[70,-18,9],
    [-32,-39,6],[-36,-42,4],[44,-35,5],[42,-33,3],[-9,-47,7],[75,-19,8]]) fir(x,z,h);
  // Loose stands of trees at the margins of the clearing.
  for(const [x,z,w,d,n] of [[-37,52,8,9,14],[20,40,8,10,11],[47,29,9,11,20],
    [-12,65,19,8,15],[-61,-42,12,10,15],[72,-19,6,13,14],
    [-9,-79,12,10,21],[33,-84,21,13,26],[-70,-81,14,12,24],
    [86,-78,20,12,18],[-123,-110,18,12,25],[5,-118,44,12,63]]) {
    for (let i=0;i<n;i++) {
      const px=x+range(-w,w), pz=z+range(-d,d);
      if (roadbed(px,pz)[0]>3.7 && abs(pz-stream(px))>4) fir(px,pz,range(4,pz>35 && px<0 ? 8 : 13));
    }
  }
  for (const [x,z,h] of [[19,32,13],[-31,34,10],[-30,37,7],[24,32,10],[-33,41,9]]) fir(x,z,h);
  if (mine) {
    const groves = cabin ? [[-26,-29],[-14,-36],[9,-31],[24,-32],[37,-11],[-39,-9]] :
      [[-157,-95],[-128,-100],[-113,-83],[-172,-80],[154,36],[106,40],[82,72],[184,70],[97,124],[33,-4]];
    for (const [x,z] of groves) {
      for (let i=0;i<15;i++) fir(x+range(-8,8),z+range(-6,6),range(3,10));
    }
    for (let i=0;i<1900;i++) {
      const side=i%2;
      const x=range(-36,36)+(cabin?0:side?132:-144), z=range(-28,28)+(cabin?0:side?78:-70);
      const size=range(.04,.16);
      if (trail(x,z)<1.5) continue;
      if (clearing(x,z)>.08 && noise(x/4,z/4)>.07) {
        tuft(x,height(x,z)-.03,z,size*4,size*2,size*3,0x91844a,range(0,6));
      } else if (rand()<.42) {
        stone(x,height(x,z)-.02,z,size*1.36,size*.75,size,0x8f7755,range(0,6));
      }
    }
  }
  for(let j=0;j<20500;j++) {
    const x=range(-153,157),z=range(-145,106);
    const d=roadbed(x,z)[0], streamDist=abs(z-stream(x));
    if (mine && (clearing(x,z)<.13 || trail(x,z)<2)) continue;
    if (d<1.43 || (clearing(x,z)<.05 && z<2)) continue;
    const y=height(x,z);
    const rubble=streamDist<4 || d<2.45 || y>20 || rand()<.21;
    if (rubble || d<3 || clearing(x,z)<.35) {
      const size=range(.055,.33) * (y>20?6:streamDist<4?2.2:1);
      const rock=pick([0x918578,0xa29883,0x695f50,0x747267]), angle=rand()*6;
      if (!winter || size>.66) stone(x,y,z,size*1.47,size*.81,size,winter ? 0x8595ad : rock,angle,.4);
    } else if (streamDist>3) {
      const size=range(.19,.77);
      const grass=pick([0xbd9c55,0xbeae7a,0x787843,0x7a8148,0x898651]), angle=rand()*6;
      if (!winter) tuft(x,y-.061,z,size*1.51,size*.76,size,grass,angle);
    }
  }
  if (winter) {
    for (const [x,z,r] of [[-7,2,2],[-4,2,1.6],[3,1.5,1.8],[7,-.4,2.6],[13,-1.9,1.72],[18,-3,1.72],[27,-7,2.5]]) {
      bank(x,.14,z,r,.57,1.35,snow);
    }
  }
  for (const finish of batches) finish();
  if (mine) return { traces, height };
  // Samples are equally spaced along the same curve used to lay the rails.
  const ride = grande.filter(p => p.x > -124 && (p.z > -50 || p.x > -42));
  const stationOnRide = ride.indexOf(grande[stationIndex]);
  function railView(position) {
    const sample = t => {
      const i = Math.floor(t);
      return ride[i].clone().lerp(ride[i+1], t-i);
    };
    const i = (ride.length-18)*position;
    const eye = sample(i), centre = sample(i+15);
    // Turn toward the storefronts as the track clears the portal.
    if (eye.z>0) {
      const look = ramp(-14, -4, eye.x)*ramp(36,12,eye.x);
      centre.z -= 9*look;
      centre.x -= 5*look;
    }
    eye.y+=2.36;
    centre.y+=1.86;
    const label = eye.z<-45 && eye.x>0 ? 'Return curve' :
      eye.z<-45 ? 'Far hillside' : eye.x<-86 ? 'First crossing' : eye.x<-13 ? 'Snowshed' :
      eye.x<36 ? 'Alicante' : eye.x<76 ? 'The bend' : 'Second crossing';
    return {eye,centre,label,grade:i<stationOnRide ? approachGrade : passGrade};
  }
  if (winter) {
    const train = window.buildSnowboundTrain(scene, grande);
    train.setVisible(true);
    const storm = window.buildStorm(scene,train);
    return {traces, height, postal, railView:storm.tour, wind:storm.wind};
  }
  return { traces, height, postal, railView };
};
