(() => {
  'use strict';
  const $ = selector => document.querySelector(selector);
  const all = selector => Array.from(document.querySelectorAll(selector));
  const pressed = (button, on) => button.setAttribute('aria-pressed', String(on));
  const stage = $('.stage'), frame = $('.frame'), canvas = $('canvas'), still = $('.still');
  const photograph = $('.jackson'), divider = $('.curtain input');
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const views = {
    overlook:  { eye: [-23,31,89], centre: [-6,5.85,0], span: 103 },
    shed:      { eye: [8,7.3,30], centre: [-17,2.55,17], span: 29 },
    buildings: { eye: [-3.5,7.3,26], centre: [7,3,-1], span: 34 },
    post:      { eye: [-6.8,7.55,13.5], centre: [.4,3.92,-1.2], span: 22.6 },
    loop:      { eye: [-6,142,15], centre: [-6,0,-21], span: 247 },
    grades:    { eye: [6,368,65], centre: [6,0,-4], span: 505 },
    bend:      { eye: [35,50,94], centre: [29,2.65,5], span: 114 },
    cabin:     { eye: [-9.6,6.2,16.9], centre: [-2.7,1.85,-1], span: 23.3 },
    mine:      { eye: [164,58,129], centre: [102,13,56], span: 158 },
    shaft:     { eye: [117,26,87], centre: [142,20.2,70], span: 50 },
    boarding:  { eye: [-151,-9.8,-49], centre: [-144,-12.8,-70], span: 29 },
    bunk:      { eye: [105.4,20.8,100.5], centre: [120,17.85,88], span: 20.5 },
    plan:      { eye: [0,382,24], centre: [0,0,0], span: 610 },
    jackson:   { eye: [-13.3,46.1,137], centre: [-13.3,10.7,0] }
  };
  const pins = {shed:[-24,5,19], post:[0,7,0], buildings:[16,4,-5], grades:[-15,5.5,-61], ride:[17,3.1,11],
    shaft:[144,25,70], boarding:[-144,-9,-70], bunk:[120,20,88]};
  const compact = matchMedia('(max-width:620px)');
  const mineViews = new Set(all('.mine-stops [data-view]').map(b=>b.dataset.view));
  const period = () => current==='cabin' ? 'cabin' : mineViews.has(current) ? 'mine' : 'town';
  const surveyScene = () => mode==='model' && period()!=='town';
  const atMine = () => mode==='model' && period()==='mine';
  const atPost = () => mode==='model' && (current==='post' || current==='loop');
  const savedPeriods = new Map();
  let mode='model', current='overlook', active=false, tracesOn=false;
  let renderer, scene, camera, orbit, valley, motion, raf;
  let width, height, photoWidth, savedModel;
  const worlds = new Map();
  const params=new URLSearchParams(location.search);
  let evidence=params.get('evidence')==='1';
  let winter=params.get('season')==='winter', moving=!reduced.matches;
  let windTime=0, windTick, weatherTimer, onScreen=true;
  const play = $('#play'), scrub = $('.ride input');
  let playing = false, progress = 0, lastTick;
  function playback(on) {
    lastTick = null;
    playing = on;
    play.textContent = on ? 'Pause' : progress >= 1 ? 'Replay' : 'Play';
    if (on) requestDraw();
  }
  play.onclick = () => {
    if (progress >= 1) progress = 0;
    playback(!playing);
  };
  scrub.oninput = () => {
    progress = scrub.valueAsNumber/1000;
    playback(false);
    requestDraw();
  };
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) playback(false);
  });
  function followRail(now) {
    if (playing) {
      if (lastTick != null) progress=Math.min(1,progress+Math.min(now-lastTick,125)/36000);
      lastTick=now;
      scrub.value=String(Math.round(progress*1000));
      if (progress>=1) playback(false);
      else requestDraw();
    }
    const {eye,centre,label,grade}=valley.railView(progress);
    const readout=grade==null ? label : label+' · Est. grade '+(grade*100).toFixed(1)+'%';
    if ($('.ride span').textContent!==readout) {
      $('.ride span').textContent=readout;
      scrub.setAttribute('aria-valuetext',readout);
    }
    camera.position.copy(eye);
    camera.lookAt(centre);
    camera.fov=Math.max(winter?40:45,Math.min(80,82*height/width));
    camera.updateProjectionMatrix();
  }
  const selected = () => mode==='model' ? current : 'jackson';
  const descriptions={
    overlook:still.alt,
    cabin:'A possible log cabin beside a timbered tunnel entrance near the south boundary of the Alicante Lode.',
    mine:'Looking downslope past the shaft house and bunkhouse toward a more distant boarding house on the mill site.',
    shaft:'A timber shaft house with a stack and a track leading from the large doors.',
    boarding:'Two rows of windows face the yard above a wooden porch.',
    bunk:'A narrow bunkhouse with a low roof, small windows and a stove pipe.',
    plan:'Overhead view of the boarding house to the northwest of the shaft house with a possible bunkhouse nearby.',
    shed:'A timber portal with angled braces stands over the narrow-gauge line.',
    buildings:'The tall false front has three upstairs windows and a central doorway. Smaller buildings stand to the right.',
    post:'A possible post office in the tall storefront. Its painted sign, second chimney and parcels are conjectural.',
    loop:'A dotted oval around the storefronts between the river and the railway marks the approximate area of the proposed post office.',
    bend:'The Rio Grande winds past the row of buildings and back across the river.',
    grades:'Overhead reconstruction with the Rio Grande highlighted in orange inside the wider blue South Park curve.',
    jackson:'Model seen from the approximate viewpoint of the book photograph.'
  };
  const requested=params.get('view') || (winter ? 'bend' : 'overlook');
  if (all('.view-modes button[data-mode]').some(b=>b.dataset.mode===requested)) mode=requested;
  if (all('[data-view]').some(b=>b.dataset.view===requested)) current=requested;
  if (surveyScene() && winter) {
    winter=false;
    rememberView();
  }
  function rememberView() {
    if (location.protocol==='file:') return;
    const url=new URL(location.href);
    const view=mode==='model' ? current : mode;
    if (view===(winter ? 'bend' : 'overlook')) url.searchParams.delete('view');
    else url.searchParams.set('view',view);
    if (winter) url.searchParams.set('season','winter');
    else url.searchParams.delete('season');
    if (evidence) url.searchParams.set('evidence','1');
    else url.searchParams.delete('evidence');
    url.hash='';
    history.replaceState(null,'',url);
  }

  // Blue River Branch, Official Roster No. 31, printed p. 14. Distances
  // are branch miles from Leadville. Omit rows with no elevation.
  const stations = [
    {name:'Leadville', mile:0, feet:10200},
    {name:'Bird’s Eye', mile:5.2, feet:10183},
    {name:'Alicante', mile:11.8, feet:11170},
    {name:'Fremont Pass', mile:13, feet:11330}
  ];
  const grades = stations.slice(1).map((stop,i) =>
    (stop.feet-stations[i].feet) / ((stop.mile-stations[i].mile)*5280));
  function profile() {
    const plot = $('.grade-plot');
    const points = stations.map(s => [s.mile*100,11500-s.feet]);
    const line = points.join(' ');
    $('.grade-plot polygon').setAttribute('points','0,1500 '+line+' 1300,1500');
    $('.grade-plot polyline').setAttribute('points',line);
    const highlight = $('.grade-plot line');
    function show(index) {
      buttons.forEach((b,i)=>pressed(b,i===index));
      const stop = stations[index], from = stations[index-1];
      highlight.style.display = from ? '' : 'none';
      $('.grade-detail strong').textContent = stop.name+' · Mile '+stop.mile.toFixed(1)+' from Leadville';
      let text = 'The Rio Grande measured the Blue River Branch from here. Bird’s Eye lay 17 feet lower.';
      if (from) {
        highlight.setAttribute('x1',points[index-1][0]);
        highlight.setAttribute('y1',points[index-1][1]);
        highlight.setAttribute('x2',points[index][0]);
        highlight.setAttribute('y2',points[index][1]);
        const gain = stop.feet-from.feet;
        text = 'From '+from.name+' the line '+(gain>0?'rose ':'fell ')+Math.abs(gain)+' feet in '+
          (stop.mile-from.mile).toFixed(1)+' miles, an average '+(gain>0?'climb':'descent')+' of about '+
          (Math.abs(grades[index-1])*100).toFixed(gain<0 ? 2 : 1)+'%.';
      }
      $('.grade-detail p').textContent = text;
    }
    const buttons = stations.map((stop,index)=>{
      const b = document.createElement('button');
      b.type='button';
      b.style.left=points[index][0]/13+'%';
      b.style.top=points[index][1]/15+'%';
      const label=document.createElement('span');
      label.textContent=stop.name;
      const value=document.createElement('small');
      value.textContent=stop.feet.toLocaleString('en-US')+' ft';
      label.append(value);
      b.append(label);
      b.setAttribute('aria-label',stop.name+', mile '+stop.mile+', '+value.textContent);
      b.onclick=()=>show(index);
      b.onkeydown=event=>{
        const next={ArrowLeft:index-1,ArrowRight:index+1,Home:0,End:stations.length-1}[event.key];
        if (next==null) return;
        event.preventDefault();
        if (buttons[next]) {
          buttons[next].focus({preventScroll:true});
          show(next);
        }
      };
      plot.append(b);
      return b;
    });
    show(2);
    $('.grade-control').hidden=false;
  }
  profile();
  $('.routes').hidden = false;
  for (const b of all('[data-line]')) b.onclick = () => {
    const on = b.getAttribute('aria-pressed')!=='true';
    pressed(b,on);
    document.getElementById(b.dataset.line).style.visibility = on ? 'visible' : 'hidden';
  };
  function setup() {
    const T = THREE;
    const gl=canvas.getContext('webgl2',{antialias:true,alpha:false});
    if (!gl) return false;
    renderer = new T.WebGLRenderer({canvas, context:gl, antialias:true});
    renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.75));
    renderer.shadowMap.enabled=true;
    renderer.shadowMap.type=T.PCFSoftShadowMap;
    renderer.shadowMap.autoUpdate=false;
    renderer.shadowMap.needsUpdate=true;
    camera = new T.PerspectiveCamera(36,1,.28,1450);
    orbit = new T.OrbitControls(camera,canvas);
    orbit.enablePan=false;
    orbit.rotateSpeed=.56;
    orbit.zoomSpeed=.82;
    orbit.minPolarAngle=.061;
    orbit.maxPolarAngle=Math.PI*.465;
    orbit.addEventListener('start', stopFlight);
    orbit.addEventListener('change', requestDraw);
    canvas.addEventListener('webglcontextlost', e => {e.preventDefault(); fallback();});
    return true;
  }
  // Lazy scenes share one camera. Jackson comparisons always use the earlier town.
  function loadWorld() {
    const mine=surveyScene();
    const key=mine ? period() : winter ? 'winter' : 'town';
    if (!worlds.has(key)) {
      const T=THREE;
      const world=new T.Scene();
      world.background=new T.Color(winter?0x637a96:0xd4d8cb);
      world.fog=new T.FogExp2(winter?0x637a96:0xd7d8c8,.0031);
      world.add(winter ? new T.HemisphereLight(0xb4cded,0x8294ab,1.16)
        : new T.HemisphereLight(0xfff6e9,0xc7c0ab,1.23));
      const sun = winter ? new T.DirectionalLight(0xc9dcff,.83)
        : new T.DirectionalLight(0xffefd3,2.54);
      sun.position.set(-86,99,47);
      sun.castShadow=true;
      sun.shadow.mapSize.setScalar(width<640 || winter || mine ? 2048 : 4096);
      Object.assign(sun.shadow.camera,{left:-121,right:121,top:111,bottom:-111,near:1,far:356});
      if (key==='cabin') Object.assign(sun.shadow.camera,{left:-44,right:44,top:44,bottom:-44});
      if (key==='mine') {
        sun.position.multiplyScalar(3);
        Object.assign(sun.shadow.camera,{left:-212,right:212,top:203,bottom:-203,far:720});
      }
      sun.shadow.normalBias=.035;
      sun.shadow.bias=-.00013;
      world.add(sun);
      worlds.set(key,{scene:world,valley:window.buildValley(world,winter,mine,key==='cabin',grades[1],grades[2])});
      renderer.shadowMap.needsUpdate=true;
    }
    ({scene,valley}=worlds.get(key));
  }
  function measure() {
    width=frame.clientWidth;
    height=frame.clientHeight;
    // Full-page coordinates of the centre of the comparison, from the family copy.
    const ratio = 2232/3024;
    photoWidth=Math.max(width/.76,height/(.493*ratio));
    photograph.style.width=photoWidth+'px';
    photograph.style.left=(width*.5-photoWidth*.480)+'px';
    photograph.style.top=(height*.5-photoWidth*ratio*.416)+'px';
    if (active) {
      renderer.setSize(width,height,false);
      camera.aspect=width/height;
      camera.updateProjectionMatrix();
    }
  }
  function pose() {
    const key = selected(), preset = views[key];
    const eye = new THREE.Vector3(...preset.eye), centre = new THREE.Vector3(...preset.centre);
    let span;
    if (key==='jackson') span=219.4*width/photoWidth;
    else {
      const minWidth = {overlook:.6,shed:.78,buildings:.73,post:.66,loop:.93,grades:.92,bend:.96,
        mine:.97,shaft:.69,boarding:.81,bunk:.75,plan:.75,cabin:.88}[key];
      span = preset.span * Math.max(minWidth,Math.min(1,width/height/1.79));
      // Keep the roof and railbed together in a very wide window.
      const maxAspect = key==='loop' ? 1.85 : key==='post' || key==='grades' || surveyScene() ? 2.1 : 2.8;
      span = Math.max(span,preset.span*width/height/maxAspect);
    }
    const distance=eye.distanceTo(centre);
    const fov=360/Math.PI*Math.atan((span*height/width)/(distance*2));
    return {eye,centre,fov};
  }
  function limits(distance) {
    orbit.minDistance=Math.max(9,distance*.22);
    orbit.maxDistance=Math.min(720,distance*2.7);
  }
  function stopFlight() {
    if (!motion) return;
    motion=null;
    limits(camera.position.distanceTo(orbit.target));
  }
  // A resize changes the lens framing, never the chosen position or orbit.
  function resize() {
    measure();
    if (!active) return;
    if (mode!=='model') return go(false);
    if (current!=='ride') {
      if (motion) motion.next.fov=pose().fov;
      else {
        camera.fov=pose().fov;
        camera.updateProjectionMatrix();
      }
    }
    requestDraw();
  }
  function go(animate) {
    if (!active) {
      still.src='assets/model/'+(winter?'winter-':'')+selected()+'.webp';
      still.alt=(winter?'Snowbound in March 1884. Seven steam engines and two coaches are stopped beside the town. ':'')+descriptions[selected()];
      return;
    }
    if (selected()==='ride') {
      motion=null;
      orbit.enabled=false;
      draw(performance.now());
      return;
    }
    const next=pose();
    if (mode==='model' && savedModel) {
      motion=null;
      orbit.enabled=true;
      camera.position.copy(savedModel.eye);
      orbit.target.copy(savedModel.centre);
      orbit.minDistance=savedModel.min;
      orbit.maxDistance=savedModel.max;
      camera.fov=next.fov;
      camera.updateProjectionMatrix();
      savedModel=null;
      orbit.update();
      requestDraw();
      return;
    }
    const time=animate && !reduced.matches ? 810 : 0;
    motion={next,time,start:performance.now(),eye:camera.position.clone(),centre:orbit.target.clone(),fov:camera.fov};
    orbit.enabled=mode==='model';
    if (!time) draw(performance.now());
    else requestDraw();
  }
  function requestDraw() {
    if (active && !raf) raf=requestAnimationFrame(draw);
  }
  function draw(now) {
    if (!active) return;
    if (raf) cancelAnimationFrame(raf);
    raf=null;
    if (motion) {
      const {eye,centre,fov,next,time,start}=motion;
      const progress = time ? Math.min(1,Math.max(0,(now-start)/time)) : 1;
      const t=progress*progress*(3-2*progress);
      camera.position.lerpVectors(eye,next.eye,t);
      // Lift the camera clear of the slope when crossing to the other site.
      if (atMine() && time) camera.position.y+=Math.min(65,eye.distanceTo(next.eye)*.18)*4*t*(1-t);
      orbit.target.lerpVectors(centre,next.centre,t);
      camera.fov=fov+(next.fov-fov)*t;
      orbit.minDistance=.1;
      orbit.maxDistance=850;
      if (progress===1) {
        motion=null;
        limits(next.eye.distanceTo(next.centre));
      }
      camera.updateProjectionMatrix();
      orbit.update();
      if (motion) requestDraw();
    }
    if (selected()==='ride') followRail(now);
    else if (mode==='model') {
      // Raise grazing orbit angles before the camera enters the mountainside.
      const eye = camera.position;
      const floor = valley.height(eye.x,eye.z)+1.65;
      if (eye.y < floor) {
        eye.y=floor;
        camera.lookAt(orbit.target);
      }
    }
    // Keep the storm visible at track level but the routes legible from above.
    const distance=selected()==='ride' ? 10 : camera.position.distanceTo(orbit.target);
    const fade=Math.min(1,97/distance);
    scene.fog.density=winter ? (selected()==='ride' ? .018 : .0061*fade)
      : (selected()==='ride' ? .004 : atMine() ? .00155*fade : .0030*fade);
    clearTimeout(weatherTimer);
    if (winter) {
      const windy=moving && onScreen && !document.hidden && mode==='model';
      if (windy && windTick!=null) windTime+=Math.max(0,Math.min(100,now-windTick))/1000;
      windTick=windy ? now : null;
      valley.wind(windTime,distance,canvas.height / camera.fov);
      if (windy && !motion && !playing) weatherTimer=setTimeout(requestDraw,30);
    }
    if (valley.postal) {
      const {office,area}=valley.postal;
      if (office.visible!==atPost()) renderer.shadowMap.needsUpdate=true;
      office.visible=atPost();
      area.visible=atPost() && current==='loop';
    }
    valley.traces.forEach(trace => {trace.visible=tracesOn && mode==='model';});
    renderer.render(scene,camera);
    projectEvidence();
    const showPins=!motion && !evidence && (current==='overlook' || current==='mine' || current==='plan') && mode==='model' && !tracesOn;
    $('.pins').hidden=!showPins;
    if (!showPins) return;
    // Lay out the projected labels together. Reserve room for the toolbar and
    // for any previous pin, including the bunkhouse label below its roof on phones.
    const smallMine=compact.matches && atMine();
    const occupied=[];
    const buttons=all('.pins [data-jump]');
    for (const btn of buttons) {
      const key=btn.dataset.jump;
      btn.hidden=mineViews.has(key)!==atMine() || (key==='ride' && !winter) || (key==='grades' && winter);
    }
    const positions=buttons.filter(btn=>!btn.hidden).map(btn=>{
      const point=new THREE.Vector3(...pins[btn.dataset.jump]).project(camera);
      let x=(point.x+1)*.5*width;
      const y=(1-point.y)*.5*height;
      const below=(btn.dataset.jump==='bunk' && (compact.matches || current==='plan')) ||
        (btn.dataset.jump==='boarding' && y<btn.offsetHeight+39);
      btn.classList.toggle('below',below);
      const leader=Math.max(10,Math.min(24,height-y-btn.offsetHeight-9));
      if (below) btn.style.setProperty('--pin-distance',leader+'px');
      const top=below ? y : y-btn.offsetHeight-34;
      const bottom=below ? y+leader+btn.offsetHeight : y;
      if (atMine() && x>=0 && x<=width) {
        const edge=bottom>height-62 ? 71 : 3;
        const centered=Math.max(btn.offsetWidth/2+3,Math.min(width-btn.offsetWidth/2-edge,x));
        btn.style.setProperty('--shift',(x-centered)+'px');
        x=centered;
      }
      const left=x-btn.offsetWidth/2, right=x+btn.offsetWidth/2;
      const hidden=point.z>1 || point.z< -1 || top<4 || bottom>height-7 || left<2 || right>width-2 ||
        (right>width-(smallMine?151:66) && top<(smallMine?60:159)) ||
        (!atMine() && left<205 && top<109) ||
        (right>width-68 && bottom>height-62) ||
        occupied.some(p=>left<p.right+6 && right>p.left-6 && top<p.bottom+4 && bottom>p.top-4);
      if (!hidden) occupied.push({left,right,top,bottom});
      return {btn,x,y,hidden};
    });
    for (const {btn,x,y,hidden} of positions) {
      btn.hidden=hidden;
      // Keep a current projection even when a label yields to a nearer pin.
      btn.style.left=x+'px';
      btn.style.top=y+'px';
    }
  }
  function setTrace(on) {
    tracesOn=on;
    pressed($('#trace'),on);
    $('.trace-key').hidden=!on;
    requestDraw();
  }
  // The three numbered markers point to specific details, not to the
  // evidentiary status of a whole building. Stills retain the reading key.
  const notes = {
    cabin: [
      ['The survey labels a cabin.',[0,2,1]],
      ['Distance to the tunnel mouth.',[-6.9,1.8,-3.85]],
      ['Log walls and iron stovepipe.',[-1.24,5.38,-1.62]]],
    mine: [
      ['The shaft house measured 60 × 30 ft.',pins.shaft],
      ['About 1,050 ft to the boarding house.',pins.boarding],
      ['The bunkhouse location.',pins.bunk]],
    shaft: [
      ['The shaft house footprint.',[144,16.3,74.4]],
      ['The angle of the long wall.',[151,21.6,76]],
      ['The ore cars and short track.',[132,17.4,72.6]]],
    boarding: [
      ['Two stories, 48 × 20 ft.',[-144,-11.5,-67]],
      ['The roof pitch.',[-140,-9.5,-69]],
      ['The front porch.',[-148,-14,-67]]],
    bunk: [
      ['The 36 × 16 ft footprint.',[117.5,16.3,84]],
      ['The height of the walls.',[119,19.4,93]],
      ['Its location and doorway.',[117.35,17.4,88]]],
    post: [
      ['Three upper windows in Jackson’s view.',[0,4.8,.45]],
      ['The height of the false front.',[2.8,7.3,.4]],
      ['Mail through this doorway.',[0,1.4,.6]]],
    loop: [
      ['An office inside the loop.',[1,2,0]],
      ['The river’s course.',[-28,0,-29]],
      ['The exact doorway.']],
    grades: [
      ['Two nested railroad curves.',[144,18,-35]],
      ['Spacing between grades.',[43,10,-82]],
      ['The bridge timbers.',[82,2,-28]]],
    shed: [
      ['The timber snowshed.',[-17,4.5,17]],
      ['The height of the opening.',[-13,2.3,17]],
      ['The framing inside.']],
    town: [
      ['The false front and its windows.',[0,5,.5]],
      ['Distances between buildings.',[9,2,-3.1]],
      ['Wall colors and hidden rooms.',[16,3,-5]]],
    storm: [
      ['Seven locomotives and two coaches.',[16,3,11]],
      ['Length of the train.',[50,3,3]],
      ['The stopping point and snow cover.',[-8,1,16]]],
    ride: [['The Rio Grande curve.'],['Track position and slope.'],['Speed and viewpoint.']]
  };
  const badges=all('.evidence-marks span');
  let viewNotes=[];
  function evidenceUI() {
    const visible=evidence && mode==='model';
    pressed($('#show-evidence'),evidence);
    $('#evidence-key').hidden=!visible;
    $('.evidence-marks').hidden=true;
    if (!visible) return;
    const key = winter && ['overlook','bend','ride'].includes(current) ? 'storm' :
      current==='plan' ? 'mine' : current==='bend' ? 'grades' : current;
    viewNotes=notes[key] || notes.town;
    all('.evidence-key span').forEach((el,i)=>el.textContent=viewNotes[i][0]);
  }
  function projectEvidence() {
    const layer=$('.evidence-marks');
    layer.hidden=!evidence || !!motion || mode!=='model' || current==='ride';
    if (layer.hidden) return;
    const shown=[];
    const baseline=$('.baseline');
    baseline.hidden=true;
    badges.forEach((el,i)=>{
      const pos=viewNotes[i][1];
      el.hidden=true;
      if (!pos) return;
      const point=new THREE.Vector3(...pos).project(camera);
      const x=(point.x+1)*.5*width, y=(1-point.y)*.5*height;
      if (Math.abs(point.z)>1 || x<16 || x>width-16 || y<16 || y>height-16) return;
      // Keep the number legible where two features nearly coincide on a phone.
      const offset = [0,34,-34,68,-68].find(d=>y+d>=16 && y+d<=height-16 &&
        !shown.some(p=>Math.hypot(x-p.x,y+d-p.y)<32));
      if (offset===undefined) return;
      el.hidden=false;
      el.style.left=x+'px';
      el.style.top=(y+offset)+'px';
      el.style.setProperty('--leader',Math.abs(offset)+'px');
      el.classList.toggle('raised',offset<0);
      shown.push({i,x,y:y+offset});
    });
    if (current==='plan' && shown[0]?.i===0 && shown[1]?.i===1) {
      const [a,b]=shown;
      const dx=a.x-b.x, dy=a.y-b.y;
      const length=Math.hypot(dx,dy);
      if (length<130) return;
      baseline.hidden=false;
      baseline.style.left=(a.x+b.x-length)/2+'px';
      baseline.style.top=(a.y+b.y)/2+'px';
      baseline.style.width=length+'px';
      baseline.style.setProperty('--bearing',Math.atan2(dy,dx)+'rad');
    }
  }
  $('#show-evidence').onclick=()=>{
    evidence=!evidence;
    evidenceUI();
    requestDraw();
    rememberView();
  };
  function weatherUI() {
    const weatherButton=$('#weather-motion');
    const label=moving?'Pause weather':'Animate weather';
    weatherButton.hidden=!active || !winter;
    weatherButton.setAttribute('aria-label',label);
    weatherButton.title=label;
    weatherButton.querySelector('path').setAttribute('d',moving?'M8 5v14M16 5v14':'M6 5v14l12-7Z');
    const showWinter=winter && mode!=='photo';
    const mine=atMine(), cabin=surveyScene() && !mine;
    $('#winter').hidden=$('#trace').hidden=surveyScene();
    $('.periods').hidden=mode!=='model';
    for (const b of all('[data-period]')) pressed(b,period()===b.dataset.period);
    stage.classList.toggle('mine',mine);
    stage.classList.toggle('postal',atPost());
    stage.toggleAttribute('data-loop',atPost() && current==='loop');
    $('.post-study').hidden=!atPost();
    $('.post-key').hidden=!atPost();
    $('.post-key').textContent=current==='loop'?'Proposed area · approximate':'Possible post office';
    pressed($('.stops [data-jump=post]'),atPost());
    stage.classList.toggle('plan',mine && current==='plan');
    $('.exhibit-head .eyebrow').textContent=cabin?'Alicante Lode · May 1880':mine?'Surface buildings · June 1897':atPost()?'Alicante · An interpretation':showWinter?'Snowbound · 5 a.m.':'Interactive reconstruction';
    $('#town').textContent=cabin?'The cabin by the tunnel':mine?'The John Reed mine':atPost()?'The post office':showWinter?'Alicante, March 1884':'Alicante in the 1880s';
    stage.classList.toggle('winter',winter);
    $('.conditions').hidden=mode!=='model';
    $('#winter').setAttribute('aria-checked',String(winter));
    $('.new').textContent=winter?'Winter model':'Reconstruction';
    $('[data-view=bend] b').textContent=winter?'All seven':'River bend';
    $('[data-view=ride] b').textContent=winter?'Along the train':'Ride the curve';
    scrub.setAttribute('aria-label',winter?'Position beside the stranded train':'Position along the Rio Grande');
    const noteKey=mode!=='model' ? mode : winter && current==='ride' ? 'train'
      : winter && ['overlook','bend'].includes(current) ? 'winter' : current;
    for (const note of all('[data-note]')) note.hidden=note.dataset.note!==noteKey;
    evidenceUI();
  }
  function update(animate=false) {
    if (active) {
      try { loadWorld(); }
      catch(error) {
        console.warn('Using still views.',error);
        return fallback();
      }
    }
    stage.dataset.mode=mode;
    const onRail=selected()==='ride';
    if (!onRail) playback(false);
    $('.viewer-tools').hidden=!active || mode!=='model' || onRail;
    $('.ride').hidden=!onRail;
    $('[data-view=ride]').hidden=!active || surveyScene();
    $('.plate-mask').hidden=mode==='model';
    $('.curtain').hidden=mode!=='compare';
    $('.stops').hidden=mode!=='model' || surveyScene();
    $('.mine-stops').hidden=!atMine();
    canvas.setAttribute('aria-label','3D model of '+(atMine()?'the John Reed mine':surveyScene()?'the Alicante Lode cabin':'Alicante')+
      '. Drag or use the arrow keys to orbit, plus and minus to zoom, Home to reset.');
    $('#model-label').textContent=period()==='mine' ? (active?'3D mine':'Mine views') : (active?'3D model':'Model views');
    $('#expand').hidden=mode!=='model';
    canvas.hidden=!active || mode==='photo';
    canvas.tabIndex=mode==='model' && !onRail ? 0 : -1;
    canvas.setAttribute('aria-hidden',String(mode!=='model' || onRail));
    still.hidden=active || mode==='photo';
    $('.pins').hidden=true;
    for (const btn of all('.view-modes button[data-mode]')) pressed(btn,btn.dataset.mode===mode);
    for (const btn of all('[data-view]')) pressed(btn,btn.dataset.view===current);
    weatherUI();
    measure();
    go(animate);
  }
  function changeView(name) {
    const returning=current==='ride';
    if (name==='ride') {
      progress=0;
      scrub.value='0';
      playback(false);
    }
    current=name;
    setTrace(name==='grades' || name==='loop');
    update(!returning);
    rememberView();
  }
  function zoom(scale) {
    stopFlight();
    camera.position.sub(orbit.target).multiplyScalar(scale).add(orbit.target);
    orbit.update();
  }
  function expand(on) {
    stage.classList.toggle('expanded',on);
    pressed($('#expand'),on);
    $('#expand').title=on?'Exit expanded view':'Expand view';
    $('#expand').setAttribute('aria-label',$('#expand').title);
    for (const sibling of all('.exhibit > :not(.stage), main > :not(.exhibit), .site-header, .site-footer, .skip-link')) {
      sibling.inert=on;
    }
    resize();
  }
  function fallback() {
    active=false;
    motion=null;
    orbit?.dispose();
    if (current==='ride') current='overlook';
    stage.classList.add('fallback');
    $('.offline').hidden=false;
    $('#model-label').textContent='Model views';
    update();
  }
  function savePose() {
    if (!active || current==='ride') return;
    stopFlight();
    return {eye:camera.position.clone(),centre:orbit.target.clone(),
      min:orbit.minDistance,max:orbit.maxDistance};
  }
  function switchPeriod(destination) {
    if (destination===period() && mode==='model') return;
    const state={current,winter,tracesOn,progress,pose:mode==='model' ? savePose() : savedModel};
    savedPeriods.set(period(),state);
    const next=savedPeriods.get(destination);
    mode='model';
    current=next?.current || (destination==='town'?'overlook':destination);
    if (!active && current==='ride') current='overlook';
    savedModel=next?.pose;
    winter=!!next?.winter;
    windTick=null;
    progress=next?.progress || 0;
    scrub.value=String(Math.round(progress*1000));
    playback(false);
    setTrace(!!next?.tracesOn);
    update();
    rememberView();
  }
  for (const b of all('[data-period]')) b.onclick=()=>switchPeriod(b.dataset.period);
  for (const view of ['loop','grades']) $('#visit-'+view).onclick=e=>{
    if (e.ctrlKey || e.altKey || e.metaKey || e.shiftKey) return;
    e.preventDefault();
    if (period()!=='town') switchPeriod('town');
    mode='model';
    savedModel=null;
    changeView(view);
    $('.exhibit').scrollIntoView();
    $('[data-view='+view+']').focus({preventScroll:true});
  };
  for (const key of ['mine','cabin']) $('#visit-'+key).onclick=e=>{
    if (e.ctrlKey || e.altKey || e.metaKey || e.shiftKey) return;
    e.preventDefault();
    switchPeriod(key);
    $('.exhibit').scrollIntoView();
    $('[data-period='+key+']').focus({preventScroll:true});
  };
  $('#winter').onclick=() => {
    winter=!winter;
    windTick=null;
    playback(false);
    if (active) {
      try { loadWorld(); }
      catch(error) {
        console.warn('Using still seasonal views.',error);
        fallback();
      }
    }
    weatherUI();
    if (active) requestDraw();
    else go(false);
    rememberView();
  };
  function animateWeather(on) {
    moving=on;
    windTick=null;
    weatherUI();
    requestDraw();
  }
  $('#weather-motion').onclick=()=>animateWeather(!moving);
  reduced.addEventListener('change',()=>animateWeather(!reduced.matches));
  document.addEventListener('visibilitychange',()=>{windTick=null;requestDraw();});
  new IntersectionObserver(([entry])=>{
    onScreen=entry.isIntersecting;
    windTick=null;
    if (!onScreen && playing) playback(false);
    if (onScreen && winter) requestDraw();
  }).observe(frame);
  for (const b of all('.view-modes button[data-mode]')) b.onclick = () => {
    if (mode===b.dataset.mode) return;
    if (mode==='model') savedModel=savePose();
    mode=b.dataset.mode;
    update();
    rememberView();
  };
  for (const b of all('[data-view]:not([data-period]),[data-jump]')) b.onclick = () => {
    changeView(b.dataset.view || b.dataset.jump);
    if (b.closest('.pins')) (current==='ride'?play:canvas).focus({preventScroll:true});
  };
  for (const b of all('[data-zoom]')) b.onclick = () => zoom(Number(b.dataset.zoom));
  $('#trace').onclick=()=>setTrace(!tracesOn);
  $('#reset').onclick=()=>changeView(current);
  $('#expand').onclick=()=>expand(!stage.classList.contains('expanded'));
  divider.oninput=()=>stage.style.setProperty('--divider',divider.value+'%');
  document.addEventListener('keydown',e=>{
    if(e.key==='Escape' && stage.classList.contains('expanded')) {
      expand(false);
      $('#expand').focus();
    }
  });
  canvas.addEventListener('keydown',e=>{
    if (!active || mode!=='model' || current==='ride') return;
    if (['+','='].includes(e.key)) zoom(.8);
    else if (e.key==='-') zoom(1.25);
    else if (e.key==='Home') changeView(current);
    else if (e.key.startsWith('Arrow')) {
      stopFlight();
      const delta=camera.position.clone().sub(orbit.target);
      const axis=new THREE.Vector3(0,1,0);
      if (['ArrowUp','ArrowDown'].includes(e.key)) axis.cross(delta).normalize();
      delta.applyAxisAngle(axis,['ArrowUp','ArrowLeft'].includes(e.key)?-.12:.12);
      camera.position.copy(orbit.target).add(delta);
      orbit.update();
    } else return;
    e.preventDefault();
  });

  measure();
  setTrace(current==='grades' || current==='loop');
  $('.view-modes').hidden=false;
  try {
    active=setup();
    if (active) update();
    else fallback();
  } catch(error) {
    console.warn('Using the still reconstruction views.',error);
    fallback();
  }
  new ResizeObserver(() => {
    if (frame.clientWidth===width && frame.clientHeight===height) return;
    resize();
  }).observe(frame);
})();
