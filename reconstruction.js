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
    grades:    { eye: [6,368,65], centre: [6,0,-4], span: 505 },
    jackson:   { eye: [-13.3,46.1,137], centre: [-13.3,10.7,0] }
  };
  const pins = {shed:[-24,5,19], buildings:[1,7,0], grades:[-15,3.1,-61]};
  let mode='model', current='overlook', active=false, tracesOn=false;
  let renderer, scene, camera, orbit, valley, motion, raf;
  let width, height, photoWidth, savedModel;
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
    const {eye,centre,label}=valley.railView(progress);
    if ($('.ride span').textContent!==label) $('.ride span').textContent=label;
    camera.position.copy(eye);
    camera.lookAt(centre);
    camera.fov=Math.max(45,Math.min(80,82*height/width));
    camera.updateProjectionMatrix();
  }
  const selected = () => mode==='model' ? current : 'jackson';
  const descriptions={
    overlook:still.alt,
    shed:'A timber portal with angled braces stands over the narrow-gauge line.',
    buildings:'The tall false front has three upstairs windows and a central doorway. Smaller buildings stand to the right.',
    grades:'Overhead reconstruction with the Rio Grande highlighted in orange inside the wider blue South Park curve.',
    jackson:'Model seen from the approximate viewpoint of the book photograph.'
  };
  const requested=new URLSearchParams(location.search).get('view');
  if (all('.view-modes button[data-mode]').some(b=>b.dataset.mode===requested)) mode=requested;
  if (all('[data-view]').some(b=>b.dataset.view===requested)) current=requested;
  function rememberView() {
    if (location.protocol==='file:') return;
    const url=new URL(location.href);
    const view=mode==='model' ? current : mode;
    if (view==='overlook') url.searchParams.delete('view');
    else url.searchParams.set('view',view);
    url.hash='';
    history.replaceState(null,'',url);
  }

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
    scene = new T.Scene();
    scene.background = new T.Color(0xd4d8cb);
    scene.fog = new T.FogExp2(0xd7d8c8,.0031);
    scene.add(new T.HemisphereLight(0xfff6e9,0xc7c0ab,1.23));
    const sun = new T.DirectionalLight(0xffefd3,2.54);
    sun.position.set(-86,99,47);
    sun.castShadow=true;
    sun.shadow.mapSize.setScalar(width<640 ? 2048 : 4096);
    Object.assign(sun.shadow.camera,{left:-121,right:121,top:111,bottom:-111,near:1,far:356});
    sun.shadow.normalBias=.035;
    sun.shadow.bias=-.00013;
    scene.add(sun);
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
    valley=window.buildValley(scene);
    return true;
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
      const minWidth = {overlook:.6,shed:.78,buildings:.73,grades:.92}[key];
      span = preset.span * Math.max(minWidth,Math.min(1,width/height/1.79));
      // Keep the roof and railbed together in a very wide window.
      span = Math.max(span,preset.span*width/height/(key==='grades'?2.05:2.8));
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
      still.src='assets/model/'+selected()+'.webp';
      still.alt=descriptions[selected()];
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
    // Fog recedes with an elevated camera so the whole bend stays readable.
    scene.fog.density=selected()==='ride' ? .004 : .0030*Math.min(1,97/camera.position.distanceTo(orbit.target));
    valley.traces.forEach(trace => {trace.visible=tracesOn && mode==='model';});
    renderer.render(scene,camera);
    const showPins=!motion && current==='overlook' && mode==='model' && !tracesOn;
    $('.pins').hidden=!showPins;
    if (!showPins) return;
    const occupied=[];
    for (const btn of all('[data-jump]')) {
      const point=new THREE.Vector3(...pins[btn.dataset.jump]).project(camera);
      const x=(point.x+1)*.5*width, y=(1-point.y)*.5*height;
      btn.hidden=point.z>1 || y<85 || y>height-12 || x<54 || x>width-55 ||
        (x>width-113 && y<218) || (x<175 && y<125) ||
        occupied.some(p => Math.abs(p.x-x)<110 && Math.abs(p.y-y)<71);
      if (!btn.hidden) {
        occupied.push({x,y});
        btn.style.left=x+'px';
        btn.style.top=y+'px';
      }
    }
  }
  function setTrace(on) {
    tracesOn=on;
    pressed($('#trace'),on);
    $('.trace-key').hidden=!on;
    requestDraw();
  }
  function update(animate=false) {
    stage.dataset.mode=mode;
    const onRail=selected()==='ride';
    if (!onRail) playback(false);
    $('.viewer-tools').hidden=!active || mode!=='model' || onRail;
    $('.ride').hidden=!onRail;
    $('[data-view=ride]').hidden=!active;
    $('.plate-mask').hidden=mode==='model';
    $('.curtain').hidden=mode!=='compare';
    $('.stops').hidden=mode!=='model';
    $('#expand').hidden=mode!=='model';
    canvas.hidden=!active || mode==='photo';
    canvas.tabIndex=mode==='model' && !onRail ? 0 : -1;
    canvas.setAttribute('aria-hidden',String(mode!=='model' || onRail));
    still.hidden=active || mode==='photo';
    $('.pins').hidden=true;
    for (const btn of all('.view-modes button[data-mode]')) pressed(btn,btn.dataset.mode===mode);
    for (const btn of all('[data-view]')) pressed(btn,btn.dataset.view===current);
    for (const note of all('[data-note]')) note.hidden=note.dataset.note!==(mode==='model'?current:mode);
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
    setTrace(name==='grades');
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
  for (const b of all('.view-modes button[data-mode]')) b.onclick = () => {
    if (mode===b.dataset.mode) return;
    if (active && mode==='model' && current!=='ride') {
      stopFlight();
      savedModel={eye:camera.position.clone(),centre:orbit.target.clone(),
        min:orbit.minDistance,max:orbit.maxDistance};
    }
    mode=b.dataset.mode;
    update();
    rememberView();
  };
  for (const b of all('[data-view],[data-jump]')) b.onclick = () => {
    changeView(b.dataset.view || b.dataset.jump);
    if (b.dataset.jump) canvas.focus({preventScroll:true});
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
  setTrace(current==='grades');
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
