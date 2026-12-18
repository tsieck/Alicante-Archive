// Run with playwright-cli run-code on a local copy of reconstruction.html.
async page => {
  const url = new URL(page.url());
  if (!url.pathname.endsWith('/reconstruction.html')) throw Error('Open reconstruction.html first');
  url.search = url.hash = '';
  await page.setViewportSize({width: 1300, height: 900});
  await page.emulateMedia({reducedMotion: 'reduce'});
  await page.goto(url.href);
  const click = selector => page.locator(selector).click({timeout: 4000});
  const canvas = page.locator('canvas');
  await canvas.waitFor({state:'visible', timeout:5000});

  // The building pin is a projection of a fixed point in the scene. Its screen
  // coordinates let us detect a camera reset without exposing renderer internals.
  const position = () => page.locator('[data-jump="buildings"]').evaluate(async pin => {
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    return [parseFloat(pin.style.left),parseFloat(pin.style.top)];
  });
  const distance = (a,b) => Math.hypot(a[0]-b[0],a[1]-b[1]);
  const same = async (expected,step) => {
    // Resizing can cross a layout, ResizeObserver and render frame boundary.
    await page.waitForFunction(([x,y])=>{
      const pin=document.querySelector('[data-jump="buildings"]');
      return Math.hypot(parseFloat(pin.style.left)-x,parseFloat(pin.style.top)-y)<.1;
    },expected,{timeout:2000});
    const actual = await position();
    if (!(distance(expected,actual)<.1)) throw Error('Camera moved during ' + step);
  };

  const home = await position();
  const {x,y} = await canvas.boundingBox();
  await page.mouse.move(x+287,y+222);
  await page.mouse.down();
  await page.mouse.move(x+416,y+243,{steps:14});
  const dragged = await position();
  await page.mouse.up();
  if (distance(home,dragged)<5) throw Error('Drag did not rotate the scene');
  await same(dragged,'pointer release');
  await click('[aria-label="Zoom in"]');
  const zoomed = await position();
  if (distance(zoomed,dragged)<1) throw Error('Zoom did not persist');
  await click('#winter');
  await same(zoomed,'winter switch');
  await click('#expand');
  await page.keyboard.press('Escape');
  await same(zoomed,'expand and return');
  await page.setViewportSize({width:1024,height:740});
  await position();
  await page.setViewportSize({width:1300,height:900});
  await same(zoomed,'resize');
  for (const mode of ['compare','photo','model']) await click('button[data-mode='+mode+']');
  await same(zoomed,'photograph and return');
  await click('#reset');
  await same(home,'reset');
  await click('[data-view=ride]');
  for (let i=0;i<9;i++) {
    const label = i<7 ? 'Engine '+(i+1)+' of 7' : 'Coach '+(i-6)+' of 2';
    await page.locator('.ride input').evaluate((slider,n)=>{
      slider.value = String(Math.round((n+.47)*1000/9));
      slider.dispatchEvent(new Event('input'));
    },i);
    await page.waitForFunction(name=>document.querySelector('.ride span').textContent===name,
      label,{timeout:2500});
  }
  return 'Orbit, zoom, seasons, expansion, resize, comparison, reset and nine vehicles passed.';
}
