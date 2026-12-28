const photo = document.querySelector('.focal');
const focusGroup = document.querySelector('.focus-controls');
const focusNote = document.querySelector('.focus-note');
const captions = {
  full: focusNote.textContent,
  shed: 'The long roof on the left protected a stretch of track from snow. The book attributes it to the Rio Grande. The library leaves the railroad identification open.',
  town: 'At the end of the shed, look for the two-story building and its smaller neighbors. The library description identifies a hotel, storefronts, and a house.',
};
focusGroup.hidden = false;
for (const button of focusGroup.children) {
  button.addEventListener('click', () => {
    for (const item of focusGroup.children) item.setAttribute('aria-pressed', String(item === button));
    photo.dataset.focus = button.dataset.focus;
    focusNote.textContent = captions[button.dataset.focus];
  });
}

const catalog = [...document.querySelectorAll('[data-topics]')];
const filters = [...document.querySelectorAll('.categories button')];
const related = [...document.querySelectorAll('[data-related]')];
let visible = catalog;

function filterBy(type) {
  if (!filters.some(button => button.dataset.type === type)) type = 'all';
  const match = topics => type === 'all' || topics.split(' ').includes(type);
  for (const item of catalog) item.hidden = !match(item.dataset.topics);
  for (const group of related) group.hidden = !match(group.dataset.related);
  document.querySelector('.other-images').hidden = related.every(group => group.hidden);
  for (const button of filters) button.setAttribute('aria-pressed', String(button.dataset.type === type));
  visible = catalog.filter(item => !item.hidden);
  document.querySelector('.gallery-count').textContent = visible.length + ' items';
}

function readFilter() {
  filterBy(new URL(location.href).searchParams.get('type'));
  // Honor links to named items from older editions of the archive.
  const target = document.getElementById(location.hash.slice(1));
  if (target?.closest('[data-topics][hidden]')) {
    filterBy('all');
    target.scrollIntoView();
  }
}
for (const button of filters) {
  button.addEventListener('click', () => {
    const type = button.dataset.type;
    filterBy(type);
    const url = new URL(location.href);
    url.hash = '';
    url.searchParams.delete('open');
    if (type === 'all') url.searchParams.delete('type');
    else url.searchParams.set('type', type);
    if (location.href !== url.href && location.protocol !== 'file:') history.pushState(null, '', url);
  });
}
document.querySelector('.catalog-bar').hidden = false;
readFilter();
const viewer = document.querySelector('#viewer');
window.addEventListener('popstate', () => {
  if (viewer.open) viewer.close();
  readFilter();
});

const frame = viewer.querySelector('.view-image');
const canvas = frame.querySelector('.canvas');
const image = canvas.querySelector('img');
const marker = canvas.querySelector('.marker');
const entry = viewer.querySelector('.entry');
const fit = viewer.querySelector('.fit');
const more = viewer.querySelector('.in');
const less = viewer.querySelector('.out');
const statusText = frame.querySelector('.status');
const pages = viewer.querySelector('.pages');
const selector = pages.querySelector('select');
let current, region, scale, drag;
let loading = false;
let sheetWidth, sheetHeight;

function minScale() {
  return Math.min(frame.clientWidth / sheetWidth, frame.clientHeight / sheetHeight);
}

// Image coordinates stay relative to the original sheet while zooming.
function sizeAt(size, x = .5, y = .5) {
  if (loading || !viewer.open || !image.naturalWidth) return;
  const min = minScale();
  const max = Math.max(2, min * 3);
  scale = Math.max(min, Math.min(size, max));
  canvas.style.width = scale * sheetWidth + 'px';
  frame.scrollLeft = canvas.offsetWidth * x - frame.clientWidth / 2;
  frame.scrollTop = canvas.offsetHeight * y - frame.clientHeight / 2;
  canvas.classList.toggle('enlarged', scale > min);
  less.disabled = scale <= min;
  more.disabled = scale >= max;
}

function zoom(factor) {
  const x = (frame.scrollLeft + frame.clientWidth / 2) / frame.scrollWidth;
  const y = (frame.scrollTop + frame.clientHeight / 2) / frame.scrollHeight;
  sizeAt(scale * factor, x, y);
}

function setEntry(active) {
  marker.hidden = !active;
  entry.setAttribute('aria-pressed', String(active));
  entry.textContent = active ? 'Hide mark' : 'Show entry';
  if (!active) return;
  const [x, y, w, h] = region;
  marker.style.left = x * 100 + '%';
  marker.style.top = y * 100 + '%';
  marker.style.width = w * 100 + '%';
  marker.style.height = h * 100 + '%';
  sizeAt(.92 * Math.min(frame.clientWidth / (sheetWidth * w),
    frame.clientHeight / (sheetHeight * h)), x + w / 2, y + h / 2);
}

function resetView() {
  setEntry(false);
  sizeAt(0);
}

function sheet(index) {
  const item = visible[current];
  const link = item.querySelectorAll('.viewer-link,.sheets a')[index];
  const credit = item.querySelector('.credit');
  viewer.querySelector('.view-source').href = link.dataset.source || credit.href;
  selector.selectedIndex = index;
  pages.querySelector('.back').disabled = index === 0;
  pages.querySelector('.forward').disabled = index === selector.length - 1;
  region = link.dataset.region ? link.dataset.region.split(' ').map(n => Number(n) / 100) : null;
  entry.hidden = !region;
  setEntry(false);
  loading = true;
  canvas.hidden = true;
  canvas.classList.toggle('turned', link.dataset.turn === '90');
  statusText.hidden = false;
  statusText.textContent = 'Loading image…';
  for (const control of [fit, more, less, entry]) control.disabled = true;
  const url = selector.value;
  viewer.querySelector('.original').href = url;
  image.alt = index ? viewer.querySelector('#view-title').textContent + ', ' +
    selector.selectedOptions[0].textContent : link.querySelector('img').alt;
  image.src = url;
}

image.addEventListener('load', () => {
  // Cain's tables run sideways. Keep entry coordinates in reading order.
  const turned = canvas.classList.contains('turned');
  sheetWidth = turned ? image.naturalHeight : image.naturalWidth;
  sheetHeight = turned ? image.naturalWidth : image.naturalHeight;
  canvas.style.aspectRatio = sheetWidth + ' / ' + sheetHeight;
  image.style.width = turned ? (100 * sheetHeight / sheetWidth) + '%' : '';
  loading = false;
  statusText.hidden = true;
  canvas.hidden = false;
  fit.disabled = entry.disabled = false;
  resetView();
});
image.addEventListener('error', () => {
  statusText.textContent = 'This scan could not be loaded. The source link is below.';
});

function change(index, firstSheet = 0) {
  current = (index + visible.length) % visible.length;
  const item = visible[current];
  const link = item.querySelector('.viewer-link');
  const credit = item.querySelector('.credit');
  viewer.querySelector('#view-index').textContent = (current + 1) + ' / ' + visible.length;
  viewer.querySelector('#view-title').textContent = item.querySelector('h2,h3').textContent;
  viewer.querySelector('.view-description').textContent = item.querySelector('.description').textContent;
  const source = viewer.querySelector('.view-source');
  source.textContent = credit.textContent;
  source.parentElement.parentElement.scrollTop = 0;
  selector.replaceChildren(new Option(link.dataset.sheet || 'Full image', link.href));
  for (const page of item.querySelectorAll('.sheets a')) selector.add(new Option(page.textContent, page.href));
  pages.hidden = selector.length === 1;
  sheet(firstSheet < selector.length ? firstSheet : 0);
}

if (viewer.showModal) {
  for (const list of document.querySelectorAll('.sheets')) list.hidden = true;
  for (const item of catalog) {
    const link = item.querySelector('.viewer-link');
    link.setAttribute('aria-haspopup', 'dialog');
    link.addEventListener('click', event => {
      if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      change(visible.indexOf(item));
      viewer.showModal();
    });
  }
  // Chapter links number sheets from one in the same order as the page selector.
  const incoming = new URL(location.href);
  const pageNumber = Number(incoming.searchParams.get('open'));
  if (Number.isInteger(pageNumber) && pageNumber > 0) {
    const item = visible.find(el => el.id === location.hash.slice(1));
    if (item) {
      const trigger = item.querySelector('.viewer-link');
      trigger.focus({preventScroll: true});
      change(visible.indexOf(item), pageNumber - 1);
      viewer.showModal();
      viewer.addEventListener('close', () => {
        if (location.href !== incoming.href || location.protocol === 'file:') return;
        incoming.searchParams.delete('open');
        history.replaceState(null, '', incoming);
        item.scrollIntoView({block: 'center'});
      }, {once: true});
    }
  }
}

selector.addEventListener('change', () => sheet(selector.selectedIndex));
pages.querySelector('.back').addEventListener('click', () => sheet(selector.selectedIndex - 1));
pages.querySelector('.forward').addEventListener('click', () => sheet(selector.selectedIndex + 1));
viewer.querySelector('.prev').addEventListener('click', () => change(current - 1));
viewer.querySelector('.next').addEventListener('click', () => change(current + 1));
viewer.querySelector('.close').addEventListener('click', () => viewer.close());
viewer.addEventListener('click', event => { if (event.target === viewer) viewer.close(); });
entry.addEventListener('click', () => setEntry(marker.hidden));
fit.addEventListener('click', resetView);
more.addEventListener('click', () => zoom(1.6));
less.addEventListener('click', () => zoom(1/1.6));
viewer.addEventListener('keydown', event => {
  if (event.target === selector || event.ctrlKey || event.metaKey || event.altKey) return;
  if (event.key === '+' || event.key === '=') zoom(1.6);
  if (event.key === '-') zoom(1/1.6);
  if (event.key === '0') resetView();
  if (event.target === frame && canvas.classList.contains('enlarged')) return;
  if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
    event.preventDefault();
    change(current + (event.key === 'ArrowLeft' ? -1 : 1));
  }
});
new ResizeObserver(() => {
  if (viewer.open && !loading) {
    if (marker.hidden) resetView();
    else setEntry(true);
  }
}).observe(frame);

// Touch users scroll natively. A mouse can drag the enlarged sheet.
image.addEventListener('pointerdown', event => {
  if (event.pointerType !== 'mouse' || event.button !== 0 || less.disabled) return;
  image.setPointerCapture(event.pointerId);
  drag = { x: event.clientX + frame.scrollLeft, y: event.clientY + frame.scrollTop };
  canvas.classList.add('dragging');
});
image.addEventListener('pointermove', event => {
  if (!drag) return;
  frame.scrollLeft = drag.x - event.clientX;
  frame.scrollTop = drag.y - event.clientY;
});
image.addEventListener('lostpointercapture', () => {
  drag = null;
  canvas.classList.remove('dragging');
});
image.addEventListener('click', event => {
  if (!less.disabled) return;
  const bounds = image.getBoundingClientRect();
  sizeAt(scale * 2.5, (event.clientX - bounds.left) / bounds.width, (event.clientY - bounds.top) / bounds.height);
});
