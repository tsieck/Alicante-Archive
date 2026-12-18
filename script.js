const menu = document.querySelector('.more');
const toggle = document.querySelector('.nav-toggle');
const primary = document.querySelector('.site-nav');

function setMenu(open) {
  primary.classList.toggle('open', open);
  toggle.setAttribute('aria-expanded', String(open));
  menu.open = open;
}

toggle.hidden = false;
toggle.addEventListener('click', () => setMenu(!primary.classList.contains('open')));
document.addEventListener('keydown', event => {
  if (event.key !== 'Escape') return;
  if (menu.open && !primary.classList.contains("open")) {
    menu.open = false;
    menu.querySelector('summary').focus();
  } else if (primary.classList.contains('open')) {
    setMenu(false);
    toggle.focus();
  }
});
function dismiss(event) {
  if (!primary.classList.contains("open") && !menu.contains(event.target)) menu.open = false;
  if (!primary.contains(event.target) && !toggle.contains(event.target)) setMenu(false);
}
document.addEventListener('click', dismiss);
document.addEventListener('focusin', dismiss);
window.addEventListener('pageshow', () => setMenu(false));
matchMedia('(max-width: 1023px)').addEventListener('change', () => setMenu(false));
document.querySelector('[data-print]')?.addEventListener('click', () => window.print());

const reports = document.querySelector('.report-tabs');
if (reports) {
  function selectReport(active) {
    for (const button of reports.children) {
      button.setAttribute('aria-pressed', String(button === active));
      document.getElementById(button.getAttribute('aria-controls')).hidden = button !== active;
    }
  }
  reports.hidden = false;
  selectReport(reports.firstElementChild);
  reports.addEventListener('click', event => {
    const target = event.target.closest('button');
    if (target) selectReport(target);
  });
}

const highlights = document.querySelector('#highlightGrid');
if (highlights) {
  for (const [index, item] of window.ALICANTE_HIGHLIGHTS.entries()) {
    const row = document.querySelector('#highlight-row').content.cloneNode(true);
    row.querySelector('a').href = item.href;
    row.querySelector('.folio').textContent = String(index + 1).padStart(2, '0');
    row.querySelector('time').textContent = item.date;
    row.querySelector('cite').textContent = item.newspaper;
    row.querySelector('h2').textContent = item.headline;
    row.querySelector('p').textContent = item.intro || item.why;
    highlights.append(row);
  }
}
