// Frame dimensions are the center on the sheet (%), zoom, and optional clockwise rotation.
for (const group of document.querySelectorAll('.claim-controls')) {
  const sheet = group.closest('figure').querySelector('img');
  function showDetail(selected) {
    const [x, y, zoom, turn = 0] = selected.dataset.frame.split(' ').map(Number);
    sheet.style.transform = zoom ? `rotate(${turn}deg) scale(${zoom}) translate(${50 - x}%, ${50 - y}%)` : 'none';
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
