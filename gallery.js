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

const plates = Array.from(document.querySelectorAll('.viewer-link'));
const viewer = document.querySelector('#viewer');
const frame = viewer.querySelector('.view-image');
const displayed = frame.querySelector('img');
const zoomButton = viewer.querySelector('.zoom');
let current = 0;

function zoom(active) {
  frame.classList.toggle('zoomed', active);
  zoomButton.setAttribute('aria-pressed', String(active));
  zoomButton.textContent = active ? 'Fit image' : 'Zoom in';
  frame.scrollTo((frame.scrollWidth - frame.clientWidth) / 2, (frame.scrollHeight - frame.clientHeight) / 2);
}

function change(index) {
  current = (index + plates.length) % plates.length;
  const link = plates[current];
  displayed.alt = link.querySelector('img').alt;
  displayed.src = link.href;
  viewer.querySelector('#view-title').textContent = link.dataset.title;
  viewer.querySelector('.view-caption p').textContent = link.dataset.description;
  viewer.querySelector('#view-index').textContent = (current + 1) + ' / ' + plates.length;
  zoom(false);
}

plates.forEach((link, index) => link.addEventListener('click', event => {
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  event.preventDefault();
  change(index);
  viewer.showModal();
}));
viewer.querySelector('.prev').addEventListener('click', () => change(current - 1));
viewer.querySelector('.next').addEventListener('click', () => change(current + 1));
viewer.querySelector('.close').addEventListener('click', () => viewer.close());
viewer.addEventListener('click', event => { if (event.target === viewer) viewer.close(); });
viewer.addEventListener('keydown', event => {
  if (frame.classList.contains('zoomed')) return;
  if (event.key === 'ArrowLeft') change(current - 1);
  if (event.key === 'ArrowRight') change(current + 1);
});
for (const control of [displayed, zoomButton]) {
  control.addEventListener('click', () => zoom(!frame.classList.contains('zoomed')));
}
