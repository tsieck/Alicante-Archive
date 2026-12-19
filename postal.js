// Keep each scan as an ordinary image link in browsers without modal dialogs.
(() => {
  const reader = document.querySelector('#postal-reader');
  if (!reader.showModal) return;
  const stage = reader.querySelector('.scan-stage');
  const image = stage.querySelector('img');
  const zoomIn = reader.querySelector('#scan-in');
  const zoomOut = reader.querySelector('#scan-out');
  let sheet, reverse, width, height, scale, drag;

  function fit() {
    return Math.min(stage.clientWidth / width, stage.clientHeight / height);
  }

  // Zoom about a point on the source page, including when the smaller
  // dimension of the image is centered rather than scrolled.
  function show(size, x, y) {
    const minimum = fit();
    scale = Math.max(minimum, Math.min(size, 2));
    image.style.width = width * scale + 'px';
    image.style.height = height * scale + 'px';
    stage.scrollLeft = x * scale - stage.clientWidth / 2;
    stage.scrollTop = y * scale - stage.clientHeight / 2;
    stage.classList.toggle('pannable', scale > minimum);
    zoomOut.disabled = scale <= minimum;
    zoomIn.disabled = scale >= 2;
  }

  function zoom(factor) {
    const x = stage.scrollWidth > stage.clientWidth ? (stage.scrollLeft + stage.clientWidth / 2) / scale : width / 2;
    const y = stage.scrollHeight > stage.clientHeight ? (stage.scrollTop + stage.clientHeight / 2) / scale : height / 2;
    show(scale * factor, x, y);
  }

  function turn(link, otherSide) {
    sheet = link;
    reverse = otherSide;
    const plate = link.querySelector('img');
    width = Number(plate.getAttribute('width'));
    height = Number(plate.getAttribute('height'));
    image.alt = plate.alt;
    image.src = link.href;
    reader.querySelector('#scan-title').textContent = link.dataset.title;
    reader.querySelector('#original-scan').href = link.href;
    if (!reader.open) reader.showModal();
    show(fit(), width / 2, height / 2);
  }

  for (const plate of document.querySelectorAll('a.scan')) {
    const captionLink = plate.closest('figure')?.querySelector('figcaption > a');
    for (const link of [plate, captionLink].filter(Boolean)) {
      link.setAttribute('aria-haspopup', 'dialog');
      link.addEventListener('click', event => {
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        turn(plate, document.getElementById(plate.dataset.reverse));
      });
    }
  }
  reader.querySelector('#scan-close').addEventListener('click', () => reader.close());
  reader.querySelector('#turn-sheet').addEventListener('click', () => turn(reverse, sheet));
  reader.querySelector('#fit-scan').addEventListener('click', () => show(fit(), width / 2, height / 2));
  reader.querySelector('#scan-detail').addEventListener('click', () => {
    const style = getComputedStyle(sheet);
    const [x, y, w, h] = ['--x', '--y', '--w', '--h'].map(key => Number(style.getPropertyValue(key)));
    // Keep the handwriting readable on narrow phones. Longer lines may pan.
    show(Math.max(.45, Math.min(stage.clientWidth / w, stage.clientHeight / h)), x + w / 2, y + h / 2);
  });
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
