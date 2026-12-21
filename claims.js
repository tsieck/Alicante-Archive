// Each frame is a center point on the original sheet (in percent) and its magnification.
for (const group of document.querySelectorAll('.claim-controls')) {
  const sheet = group.closest('figure').querySelector('img');
  function showDetail(selected) {
    const [x, y, zoom] = selected.dataset.frame.split(' ').map(Number);
    sheet.style.transform = zoom ? `scale(${zoom}) translate(${50 - x}%, ${50 - y}%)` : 'none';
    for (const button of group.children) {
      button.setAttribute('aria-pressed', String(button === selected));
    }
  }
  for (const button of group.children) {
    button.addEventListener('click', () => showDetail(button));
  }
  showDetail(group.firstElementChild);
  group.hidden = false;
}
