// Keep the original rows continuous from names to occupations, even on a phone.
(() => {
  const frame = document.getElementById('sheet-view');
  const bar = document.querySelector('.reader-bar');
  const buttons = Array.from(bar.querySelectorAll('button'));
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const offset = button => Math.min(frame.scrollWidth - frame.clientWidth,
    Math.max(0, frame.scrollWidth * Number(button.dataset.column) - frame.clientWidth / 2));

  let selected = buttons[0];
  function markColumn() {
    const distance = button => Math.abs(frame.scrollLeft - offset(button));
    selected = buttons.reduce((a,b) => distance(a) < distance(b) ? a : b);
    for (const button of buttons) button.setAttribute('aria-pressed', String(button === selected));
  }
  for (const button of buttons) {
    button.onclick = () => frame.scrollTo({left: offset(button), behavior: reduced.matches ? 'auto' : 'smooth'});
  }
  frame.addEventListener('scroll', markColumn, {passive:true});
  new ResizeObserver(() => {
    frame.scrollLeft = offset(selected);
    markColumn();
  }).observe(frame);
  bar.hidden = false;
})();
