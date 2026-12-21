// Keep each scan as an ordinary image link in browsers without modal dialogs.
(() => {
  const reader = document.querySelector('#postal-reader');
  if (!reader.showModal) return;
  const stage = reader.querySelector('.scan-stage');
  const image = stage.querySelector('img');
  const zoomIn = reader.querySelector('#scan-in');
  const zoomOut = reader.querySelector('#scan-out');
  const mark = reader.querySelector('#mark-order');
  const highlight = reader.querySelector('.order-highlight');
  let sheet, reverse, width, height, scale, drag;

  function fit() {
    return Math.min(stage.clientWidth / width, stage.clientHeight / height);
  }

  // Zoom about a point on the source page, including when the smaller
  // dimension of the image is centered rather than scrolled.
  function show(size, x, y) {
    const minimum = fit();
    const maximum = Math.max(2, minimum * 3);
    scale = Math.max(minimum, Math.min(size, maximum));
    image.style.width = width * scale + 'px';
    image.style.height = height * scale + 'px';
    stage.scrollLeft = x * scale - stage.clientWidth / 2;
    stage.scrollTop = y * scale - stage.clientHeight / 2;
    stage.classList.toggle('pannable', scale > minimum);
    zoomOut.disabled = scale <= minimum;
    zoomIn.disabled = scale >= maximum;
  }

  function zoom(factor) {
    const x = stage.scrollWidth > stage.clientWidth ? (stage.scrollLeft + stage.clientWidth / 2) / scale : width / 2;
    const y = stage.scrollHeight > stage.clientHeight ? (stage.scrollTop + stage.clientHeight / 2) / scale : height / 2;
    show(scale * factor, x, y);
  }

  function turn(link, otherSide, focus = false) {
    sheet = link;
    reverse = otherSide;
    const plate = link.querySelector('img');
    // A bulletin preview is a small clipping. Only load the full page on demand.
    [width, height] = link.dataset.page ? link.dataset.page.split(' ').map(Number)
      : [Number(plate.getAttribute('width')), Number(plate.getAttribute('height'))];
    reader.querySelector('#turn-sheet').hidden = !reverse;
    // The highlight follows the bulletin as it scales. The source file stays unmarked.
    mark.hidden = !link.dataset.window;
    highlight.hidden = mark.hidden;
    if (!mark.hidden) {
      const [x, y, w, h] = link.dataset.window.split(' ').map(Number);
      highlight.style.left = x / width * 100 + '%';
      highlight.style.top = y / height * 100 + '%';
      highlight.style.width = w / width * 100 + '%';
      highlight.style.height = h / height * 100 + '%';
      mark.setAttribute('aria-pressed', 'true');
    }
    image.alt = plate.alt;
    image.src = link.href;
    reader.querySelector('#scan-title').textContent = link.dataset.title;
    reader.querySelector('#original-scan').href = link.href;
    if (!reader.open) reader.showModal();
    if (sheet.dataset.window || focus) detail();
    else show(fit(), width / 2, height / 2);
  }

  for (const plate of document.querySelectorAll('a.scan, a.order-page')) {
    const captionLink = plate.closest('figure')?.querySelector('figcaption > a');
    for (const link of [plate, captionLink].filter(Boolean)) {
      if (link.href !== plate.href) continue;
      link.setAttribute('aria-haspopup', 'dialog');
      link.addEventListener('click', event => {
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        turn(plate, plate.dataset.reverse && document.getElementById(plate.dataset.reverse),
          link === captionLink && !!plate.dataset.focus);
      });
    }
  }
  reader.querySelector('#scan-close').addEventListener('click', () => reader.close());
  reader.querySelector('#turn-sheet').addEventListener('click', () => turn(reverse, sheet));
  mark.addEventListener('click', () => {
    highlight.hidden = !highlight.hidden;
    mark.setAttribute('aria-pressed', String(!highlight.hidden));
  });
  reader.querySelector('#fit-scan').addEventListener('click', () => show(fit(), width / 2, height / 2));
  function detail() {
    const style = getComputedStyle(sheet);
    const area = sheet.dataset.window || sheet.dataset.focus;
    const [x, y, w, h] = area ? area.split(' ').map(Number)
      : ['--x', '--y', '--w', '--h'].map(key => Number(style.getPropertyValue(key)));
    // Keep the handwriting readable on narrow phones. Longer lines may pan.
    const size = Math.min(stage.clientWidth / w, stage.clientHeight / h);
    show(sheet.dataset.window ? Math.min(1.15, size * .9) : Math.max(.45, size), x + w / 2, y + h / 2);
  }
  reader.querySelector('#scan-detail').addEventListener('click', detail);
  zoomIn.addEventListener('click', () => zoom(1.5));
  zoomOut.addEventListener('click', () => zoom(1 / 1.5));
  window.addEventListener('resize', () => { if (reader.open) show(fit(), width / 2, height / 2); });

  // Leave touch scrolling and keyboard navigation to the browser.
  stage.addEventListener('pointerdown', event => {
    if (event.pointerType !== 'mouse' || event.button !== 0 || event.target !== image || scale <= fit()) return;
    stage.setPointerCapture(event.pointerId);
    stage.classList.add('dragging');
    drag = { x: event.clientX + stage.scrollLeft, y: event.clientY + stage.scrollTop };
  });
  stage.addEventListener('pointermove', event => {
    if (!drag) return;
    stage.scrollLeft = drag.x - event.clientX;
    stage.scrollTop = drag.y - event.clientY;
  });
  stage.addEventListener('lostpointercapture', () => {
    stage.classList.remove('dragging');
    drag = null;
  });
})();
