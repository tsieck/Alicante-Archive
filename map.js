const mapDetails = {
  alicante: {
    title: "Alicante",
    body: "Mindat places Alicante at 39.36350° N, 106.17783° W. The camp near the mine had its own post office by 1881.",
    url: "https://www.google.com/maps?q=39.36350,-106.17783",
    label: "Open Alicante coordinates",
  },
  leadville: {
    title: "Leadville",
    body: "Leadville was the county seat and a destination for ore and passengers. Its papers carried news from the camp.",
    url: "library.html?q=Leadville",
    label: "Search Leadville mentions",
  },
  kokomo: {
    title: "Kokomo",
    body: "March 1884 snowbound-train stories begin with passengers leaving Kokomo for Leadville before the route stalls at Alicante.",
    url: "library.html?filter=weather&q=Kokomo",
    label: "Search Kokomo mentions",
  },
  robinson: {
    title: "Robinson",
    body: "Robinson followed Alicante on the route to Breckenridge in the February 1885 snowshoe mail notice.",
    url: "library.html?filter=mail&q=Robinson",
    label: "Search Robinson mentions",
  },
  fremont: {
    title: "Fremont Pass / Summit",
    body: "Railroad records use the name Summit near Fremont Pass. The station’s exact relationship to the buildings at Alicante remains uncertain.",
    url: "sources.html",
    label: "Read source notes",
  },
  birdseye: {
    title: "Bird's Eye",
    body: "Newspaper snow-blockade stories mention Bird's Eye as a landmark between Alicante and Leadville, near engines, fuel shortages, and snow slides.",
    url: "library.html?filter=weather&q=Bird",
    label: "Search Bird's Eye mentions",
  },
  breckenridge: {
    title: "Breckenridge route",
    body: "The 1885 mail notice lists Alicante on a snowshoe route toward Breckenridge through Robinson, Kokomo, Wheeler, Frisco, Dillon, and Braddock.",
    url: "library.html?filter=mail&q=Breckenridge",
    label: "Search mail route mentions",
  },
};

const places = document.querySelectorAll('[data-map-target]');
const panel = document.querySelector('#mapDetails');
for (const pin of places) {
  pin.addEventListener('click', () => {
    const { title, body, url, label } = mapDetails[pin.dataset.mapTarget];
    for (const other of places) other.setAttribute('aria-pressed', String(other === pin));
    panel.querySelector('h2').textContent = title;
    panel.querySelector('p').textContent = body;
    const link = panel.querySelector('a');
    link.href = url;
    link.textContent = label;
    link.target = url.startsWith('https:') ? '_blank' : '_self';
  });
}

// Local coordinates are metres east and south from (398120, 4358150),
// NAD83 / UTM 13N. See sources.html#district-map for the survey ties.
(() => {
  const claims = {
    alicante: {
      name: 'Alicante', title: 'A cabin by the tunnel', year: 1880, number: '948', label: [1310, 884],
      text: 'Between corners 1 and 2, a black square marks a cabin. A working tunnel runs uphill toward the discovery shaft. The survey predates the post office by more than a year.',
      alt: 'A black square beside the word Cabin near the working tunnel.',
      article: 'CCL18800828.2.39', register: 'cain-47', scene: 'cabin', sceneName: 'Visit the cabin in 3D',
      works: [['Cabin', 1277, 1209, 'cabin'], ['Discovery shaft', 1297, 1129]]
    },
    'great-western': {
      name: 'Great Western', title: 'The number in red', year: null, number: '1937', label: [1014, 940],
      text: 'Follow the strip southwest from the name Great Western. The number 1937 appears twice, in black and in red. It matches the 10.33-acre claim in William P. Cain’s 1906 directory.',
      alt: 'The name Great Western written in black and red on the Section 13 sheet.',
      sheet: 'section-13', article: 'LDH18811204.2.2', register: 'cain-57', works: []
    },
    'john-reed': {
      name: 'John Reed', title: 'Two buildings apart', year: 1897, number: '11682 A & B', label: [1295, 1510],
      text: 'The boarding house sits on the edge of the mill site. The shaft house stands roughly a fifth of a mile to the east, beside the incline. The survey covers nine lodes and the mill site.',
      alt: 'Two small rectangles locate the boarding house and the shaft house on the John Reed survey.',
      register: 'cain-85', scene: 'plan', sceneName: 'Compare the positions in 3D',
      works: [['Boarding house', 992, 1191, 'boarding'], ['Shaft house', 1297, 1326, 'shaft']]
    },
    'upper-arkansas': {
      name: 'Upper Arkansas', title: 'Across the road', year: 1882, number: '1939', label: [1790, 2145],
      text: 'The surveyor traced the Arkansas River across this placer. Up by the tunnel he drew two buildings on opposite sides of the road. The smaller label reads “Office.”',
      alt: 'The road, a tunnel and two small buildings marked on the Upper Arkansas survey.',
      article: 'LDH18820212.2.4', register: 'cain-57', works: [['Tunnel', 2005, 1621], ['Office', 2037, 1678]]
    },
    triune: {
      name: 'Triune', title: 'A shared boundary', year: 1882, number: '1938', label: [2680, 1155],
      text: 'Follow the road down to the narrow southern corner. The entrance to a tunnel lies close to the line where the Triune and Upper Arkansas placers meet.',
      alt: 'A cut and a tunnel beside the road at the south end of Triune.',
      article: 'LDH18820212.2.4', register: 'cain-57', works: [['Tunnel', 2350, 1876], ['Cut', 2876, 1439]]
    },
    'tip-top': {
      name: 'Tip Top', title: 'Two tunnels, two shafts', year: 1882, number: '2531', label: [2910, 2010],
      text: 'Beyond the edge of the Section 13 sheet, a long strip runs almost due east. The Tip Top survey records two tunnels at its western end and two shafts farther along the lode.',
      alt: 'Surveyor’s symbols for two tunnels and two shafts on the Tip Top Lode.',
      article: 'LDH18820818.2.18', register: 'cain-60', works: [['Tunnel', 2810, 1815], ['Tunnel', 2890, 1825], ['Shaft', 2975, 1816], ['Discovery shaft', 3071, 1812]]
    }
  };
  const keys = Object.keys(claims);
  const root = document.querySelector('.district .atlas');
  const find = s => root.querySelector(s);
  const board = find('.atlas-window'), split = find('.wipe'), selector = find('select');
  const layers = root.querySelectorAll('.ground,.paper-layer,.ink-layer');
  const labels = [];
  let selected, detail, focus, zoom = 1, k, width, height, fraction = 0.625;
  const centre = {x:1750, y:1480};
  const clamp = (n, min, max) => Math.min(max, Math.max(min, n));
  const points = new Map();

  function addPin(key, name, x, y, point) {
    const pin = document.createElement('button');
    pin.className = point ? 'landmark' : 'map-name';
    const label = document.createElement('span');
    label.textContent = name;
    pin.append(label);
    pin.setAttribute('aria-label', point ? claims[key].name + ' · ' + name : name);
    pin.addEventListener('click', () => {
      if (point) {
        if (k < .5 || Math.abs((x-centre.x)*k) > width*.34 || Math.abs((y-centre.y)*k)>height*.33) {
          zoom = clamp(.5 * zoom / k,zoom,10);
          centre.x = x;
          centre.y = y;
        }
        select(key, point);
      } else select(key);
    });
    labels.push({key,x,y,pin,point});
    find('.atlas-pins').append(pin);
  }
  for (const [key, item] of Object.entries(claims)) {
    addPin(key, item.name, ...item.label);
    for (const point of item.works) addPin(key, point[0], point[1], point[2], point);
  }

  function select(key, point, centerItem = false, updateUrl = true) {
    if (!Object.hasOwn(claims,key)) key = keys[0];
    const item = claims[key];
    selected = key;
    detail = point;
    selector.value = key;
    const print = find('.file-print');
    print.href = 'photos.html?open=1#survey-' + (item.sheet || key);
    print.classList.toggle('western-detail', key === 'great-western');
    print.querySelector('img').src = item.sheet ? 'assets/surveys/' + item.sheet + '.webp' : 'assets/atlas/' + key + '.webp';
    print.querySelector('img').alt = item.alt;
    find('.file-body .fact-label').textContent = (item.year || 'Section 13') + ' · Survey ' + item.number;
    find('.file-body h2').textContent = point ? point[0] + ' · ' + item.name : item.title;
    find('.file-note').textContent = item.text;
    const links = find('.file-links');
    links.replaceChildren();
    function link(label, href) {
      const a = document.createElement('a');
      a.href = href;
      a.textContent = label;
      a.className = 'arrow';
      links.append(a);
    }
    link(item.sheet ? 'Inspect the Section 13 sheet' : 'Inspect the original survey', print.href);
    link('Read the claim history', 'claims.html#' + key);
    link('See the 1906 directory entry', 'photos.html?open=1#' + item.register);
    if (item.scene) link(point?.[3] ? 'See this building in 3D' : item.sceneName, 'reconstruction.html?view=' + (point?.[3] || item.scene) + '&evidence=1');
    if (item.article) link('Read the newspaper notice', 'library.html#id=' + item.article);
    else link('Read the engineer’s report', 'reconstruction.html#john-reed');
    for (const path of root.querySelectorAll('[data-claim]')) path.classList.toggle('chosen', path.dataset.claim === key);
    if (centerItem && zoom > 1) [centre.x,centre.y] = item.label;
    if (updateUrl && location.protocol !== 'file:' && location.hash !== '#' + key && (location.hash || key !== keys[0])) {
      history.replaceState(null, '', '#' + key);
    }
    draw();
  }
  function cut(value) {
    fraction = clamp(value, 0, 1);
    root.style.setProperty('--cut', 100 * fraction + '%');
    for (const {pin,x,point} of labels) {
      if (!point || pin.hidden) continue;
      const screen = (x-centre.x)*k+width/2;
      const gap = width*fraction-screen;
      pin.classList.toggle('left-label',screen>width-120 || (screen>120 && gap>0 && gap<118));
    }
    const pct = Math.round(100 * fraction);
    split.setAttribute('aria-valuenow',pct);
    split.setAttribute('aria-valuetext',pct + '% historical, ' + (100-pct) + '% modern');
    find('.sheet-limit').hidden = (2620 - centre.x)*k + width/2 > width*fraction - 128;
  }
  function draw() {
    width = board.clientWidth;
    height = board.clientHeight;
    if (!width || !height) return;
    k = zoom * Math.max(width/3800, height/2980, Math.min(width/3310, height/2520));
    centre.x = clamp(centre.x, width/(2*k), 3800-width/(2*k));
    centre.y = clamp(centre.y, height/(2*k), 2980-height/(2*k));
    board.style.setProperty("--pen", 1/k + "px");
    const left = width/2 - centre.x*k, top = height/2 - centre.y*k;
    for (const plane of layers) plane.style.transform = 'translate('+left+'px,'+top+'px) scale('+k+')';
    board.classList.toggle('detailed',k >= 0.68);
    // Let a tap on a dense cluster reveal its individual workings. Never
    // place two invisible hit areas on top of one another at phone widths.
    const shown = [];
    for (const {pin, x, y, key, point} of labels) {
      const px = left + x*k, py = top + y*k;
      // The two lodes are close together. Lift the label off the line at
      // overview scales and leave a leader pointing to the Great Western.
      const lift = key === 'great-western' && !point && k < .4;
      pin.classList.toggle('with-leader',lift);
      const show = point ? 'works' : 'tracts';
      const active = point ? detail === point : selected === key;
      pin.hidden = px < 0 || py < (lift ? 62 : 12) || px > width || py > height-12 ||
        find('[data-show="' + show + '"]').getAttribute('aria-pressed') === 'false';
      if (point && !pin.hidden) {
        pin.hidden = shown.some(([a,b])=>Math.abs(px-a)<20 && Math.abs(py-b)<20);
        if (!pin.hidden) shown.push([px,py]);
      }
      pin.style.left = px+'px';
      pin.style.top = py+'px';
      pin.setAttribute('aria-pressed',String(active));
      pin.classList.toggle('active',active);
    }
    const dist = [500,250,100,50,25,10,5].find(d => k*d <= 92) || 5;
    const scale = find('.scale-bar');
    scale.textContent = dist+' m';
    scale.style.setProperty('--distance', (k*dist)+'px');
    find('[data-zoom=in]').disabled = zoom >= 10;
    find('[data-zoom=out]').disabled = zoom <= 1;
    cut(fraction);
  }
  function changeZoom(factor, dx=0, dy=0) {
    const next = clamp(zoom*factor,1,10);
    centre.x += dx*(1 - zoom/next)/k;
    centre.y += dy*(1 - zoom/next)/k;
    zoom = next;
    if (zoom === 1) {
      centre.x = 1750;
      centre.y = 1480;
      if (detail) { select(selected); return; }
    }
    draw();
  }
  for (const button of root.querySelectorAll('[data-step]')) {
    button.addEventListener('click',() => select(keys[(keys.indexOf(selected)+Number(button.dataset.step)+keys.length)%keys.length],null,true));
  }
  selector.addEventListener('change',() => select(selector.value,null,true));
  for (const button of root.querySelectorAll('[data-show]')) {
    button.addEventListener('click',() => {
      const on = button.getAttribute('aria-pressed') !== 'true';
      button.setAttribute('aria-pressed',String(on));
      if (button.dataset.show !== 'works') find('.'+button.dataset.show).style.display = on ? '' : 'none';
      draw();
    });
  }
  for (const button of root.querySelectorAll('[data-base]')) {
    button.addEventListener('click',() => {
      for (const b of root.querySelectorAll('[data-base]')) b.setAttribute('aria-pressed',String(button===b));
      for (const img of root.querySelectorAll('.ground img')) img.hidden = !img.src.endsWith('/'+button.dataset.base+'.webp');
      if (fraction > .85) cut(.625);
    });
  }
  for (const button of root.querySelectorAll('[data-zoom]')) {
    button.addEventListener('click', () => changeZoom({in:1.6,out:1/1.6,all:0}[button.dataset.zoom]));
  }
  board.addEventListener('keydown', event => {
    const key = event.key;
    if (event.target === split) {
      const steps = {ArrowLeft:-.05,ArrowRight:.05,ArrowDown:-.05,ArrowUp:.05,Home:-1,End:1};
      if (!Object.hasOwn(steps,key)) return;
      cut(fraction + steps[key]);
    } else {
      if (key==='Home') changeZoom(0);
      else if (['+','=','-'].includes(key)) changeZoom(key==='-'?1/1.6:1.6);
      else if (key.startsWith('Arrow')) {
        const d=75/k;
        centre.x+=({ArrowLeft:-d,ArrowRight:d}[key]||0);
        centre.y+=({ArrowUp:-d,ArrowDown:d}[key]||0);
        draw();
      } else return;
    }
    event.preventDefault();
  });
  // Drag a single pointer to pan, or use the distance between two touches to zoom.
  const separation = () => {
    const [a,b] = points.values();
    return Math.hypot(a.x-b.x,a.y-b.y);
  };
  board.addEventListener('pointerdown', e => {
    if (e.button || e.target.closest('button') || points.size>=2) return;
    if (!points.size) focus = {split:split.contains(e.target), claim:e.target.dataset.claim, moved:false};
    points.set(e.pointerId,{x:e.clientX,y:e.clientY});
    board.setPointerCapture(e.pointerId);
    if (focus.split) split.focus({preventScroll:true});
    else board.classList.add('dragging');
  });
  board.addEventListener('pointermove', e => {
    const last=points.get(e.pointerId);
    if (!last) return;
    const dx=e.clientX-last.x,dy=e.clientY-last.y;
    const previous=points.size===2 ? separation() : 0;
    if (Math.hypot(dx,dy)<3 && !focus.moved) return;
    focus.moved=true;
    points.set(e.pointerId,{x:e.clientX,y:e.clientY});
    if (focus.split) cut((e.clientX-board.getBoundingClientRect().left)/width);
    else if (previous) {
      const bounds=board.getBoundingClientRect();
      const [a,b] = points.values();
      changeZoom(separation()/previous,(a.x+b.x-width)/2-bounds.left,(a.y+b.y-height)/2-bounds.top);
    } else {
      centre.x-=dx/k;
      centre.y-=dy/k;
      draw();
    }
  });
  function release(e) {
    if (!points.delete(e.pointerId) || points.size) return;
    board.classList.remove('dragging');
    if (e.type==='pointerup' && focus.claim && !focus.moved) select(focus.claim);
    focus=null;
  }
  for (const name of ['pointerup','pointercancel','lostpointercapture']) board.addEventListener(name,release);
  window.addEventListener('hashchange',() => {
    if (keys.includes(location.hash.slice(1))) select(location.hash.slice(1),null,true);
  });
  root.hidden=false;
  select(location.hash.slice(1),null,false,false);
  new ResizeObserver(draw).observe(board);
})();
