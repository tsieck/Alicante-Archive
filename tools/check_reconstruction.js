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

  // Each pin is a projection of a fixed point in the scene. Its screen
  // coordinates let us detect a camera reset without exposing renderer internals.
  const position = (key='buildings') => page.locator('[data-jump='+key+']').evaluate(async pin => {
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
    return [parseFloat(pin.style.left),parseFloat(pin.style.top)];
  });
  const distance = (a,b) => Math.hypot(a[0]-b[0],a[1]-b[1]);
  const same = async (expected,step,key='buildings') => {
    // Resizing can cross a layout, ResizeObserver and render frame boundary.
    await page.waitForFunction(([x,y,name])=>{
      const pin=document.querySelector('[data-jump='+name+']');
      return Math.hypot(parseFloat(pin.style.left)-x,parseFloat(pin.style.top)-y)<.1;
    },[...expected,key],{timeout:2000});
    const actual = await position(key);
    if (!(distance(expected,actual)<.1)) throw Error('Camera moved during ' + step);
  };
  const mineView = async name => {
    await page.locator('[data-view='+name+'][aria-pressed=true]').waitFor({state:'visible',timeout:4000});
    await page.locator('[data-note='+name+']').waitFor({state:'visible',timeout:2000});
    const query = new URL(page.url()).searchParams;
    if (url.protocol!=='file:' && (query.get('view')!==name || query.get('season')==='winter'))
      throw Error('Incorrect 1897 link for '+name);
    if (await page.locator('#winter:visible, #weather-motion:visible, #trace:visible, .ride:visible, [data-view=ride]:visible, [data-view=overlook]:visible').count())
      throw Error('Town controls visible in the 1897 '+name+' view');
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
  await click('.grade-plot button:last-of-type');
  if (!(await page.locator('.grade-detail p').innerText()).includes('160 feet in 1.2 miles'))
    throw Error('Missing elevation gain on the approach to Fremont Pass');
  await same(zoomed,'reading the railroad profile');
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
  await click('#mine-toggle');
  await mineView('mine');
  await click('[data-period=town]');
  await page.locator('#winter[aria-checked=true]').waitFor({state:'visible',timeout:2000});
  await same(zoomed,'return from 1897');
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

  // A postal study is a pair of town cameras, with both sources in view.
  url.search = '?view=loop';
  await page.goto(url.href);
  await canvas.waitFor({state:'visible',timeout:5000});
  const checkPost = async (name, winter=false, fallback=false) => {
    const params = new URL(page.url()).searchParams;
    if (url.protocol!=='file:' && (params.get('view')!==name || params.has('season')!==winter))
      throw Error('Incorrect postal URL: '+page.url());
    for (const selector of ['.post-key', '[data-note='+name+']', '.post-study [data-view='+name+'][aria-pressed=true]'])
      await page.locator(selector).waitFor({state:'visible',timeout:2500});
    for (const img of await page.locator('.post-study img').all())
      await img.evaluate(el=>el.decode());
    if (fallback) {
      const still=page.locator('.still');
      await still.evaluate(el=>el.decode());
      if (await still.getAttribute('src')!=='assets/model/'+(winter?'winter-':'')+name+'.webp')
        throw Error('Wrong postal fallback at '+name);
    } else if (!await canvas.isVisible()) throw Error('Lost postal model at '+name);
  };
  await checkPost('loop');
  await click('[data-view=post]');
  await checkPost('post');
  await click('#winter');
  await click('[data-view=loop]');
  await checkPost('loop',true);
  for (const mode of ['compare','photo','model']) {
    await click('button[data-mode='+mode+']');
    if (await page.locator('.post-study').isVisible() !== (mode==='model'))
      throw Error('Postal reference panel in wrong mode');
  }
  await click('#mine-toggle');
  await mineView('mine');
  await click('[data-period=town]');
  await checkPost('loop',true);
  await click('#show-evidence');
  await page.locator('#evidence-key').waitFor({state:'visible'});
  if (!(await page.locator('#evidence-key').innerText()).includes('inside the loop'))
    throw Error('Missing postal evidence');
  await click('#show-evidence');
  await canvas.dispatchEvent('webglcontextlost',{cancelable:true});
  for (const winter of [true,false]) {
    if (!winter) await click('#winter');
    for (const name of ['post','loop']) {
      await click('[data-view='+name+']');
      await checkPost(name,winter,true);
    }
  }
  // A direct link should start in 1897 even when the previous tour was snowbound.
  url.search = '?view=mine';
  await page.goto(url.href);
  await canvas.waitFor({state:'visible',timeout:5000});
  await mineView('mine');
  const yard = await position('shaft');
  await canvas.press('ArrowRight');
  const rotated = await position('shaft');
  if (!(distance(rotated,yard)>1)) throw Error('Mine orbit did not move the shaft pin');
  for (const mode of ['compare','photo','model']) await click('button[data-mode='+mode+']');
  await mineView('mine');
  await same(rotated,'mine comparison and return','shaft');
  await canvas.press('Home');
  await same(yard,'mine reset','shaft');
  await click('[data-period=cabin]');
  await mineView('cabin');
  await click('#show-evidence');
  await page.locator('.evidence-marks span:visible').first().waitFor();
  if (!await page.locator('#evidence-key').getByText(/survey labels a cabin/).isVisible())
    throw Error('Lost cabin evidence');
  if (url.protocol!=='file:' && new URL(page.url()).searchParams.get('evidence')!=='1')
    throw Error('Evidence button did not generate a shareable link');
  await click('[data-period=mine]');
  await click('[data-view=plan]');
  await page.locator('.baseline').waitFor({state:'visible'});
  await click('#show-evidence');
  const stops = ['shaft','boarding','bunk','plan','mine'];
  for (const name of stops) {
    await click('[data-view='+name+']');
    await mineView(name);
    if (!await canvas.isVisible()) throw Error('Lost the 3D model at '+name);
  }

  // Exercise all six surveyed stops after the browser loses its WebGL context.
  await canvas.dispatchEvent('webglcontextlost', {cancelable:true});
  for (const name of [...stops,'cabin']) {
    await click('[data-view='+name+']');
    await mineView(name);
    const still = page.locator('.still');
    await still.waitFor({state:'visible',timeout:2000});
    await still.evaluate(img => img.decode());
    if ((await still.getAttribute('src'))!=='assets/model/'+name+'.webp')
      throw Error('Wrong fallback for '+name);
  }
  await click('#show-evidence');
  if (!await page.locator('#evidence-key').isVisible() || await page.locator('.evidence-marks').isVisible())
    throw Error('Still views should retain the key without projecting markers');
  await click('#visit-grades');
  await page.locator('.still').evaluate(img=>img.decode());
  if (!(await page.locator('.still').getAttribute('src')).endsWith('grades.webp'))
    throw Error('The railroad profile did not open the fallback track view');
  // Read the census and take the chapter link back to a live mine on a small phone.
  await page.setViewportSize({width:320,height:700});
  await page.goto(new URL('buffehr.html#minturn',url).href);
  for (const title of ['Birthplaces','Occupations','Names']) {
    const button=page.getByRole('button',{name:title,exact:true});
    await button.click({timeout:3000});
    await page.waitForFunction(name=>document.querySelector('.reader-bar [aria-pressed=true]').textContent===name,
      title,{timeout:2000});
  }
  if (await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth))
    throw Error('Family chapter exceeds the phone width');
  await click('.next-yard .text-link');
  await canvas.waitFor({state:'visible',timeout:5000});
  await mineView('mine');
  for (const view of ['mine','plan']) {
    await click('[data-view='+view+']');
    for (const pin of ['shaft','boarding','bunk'])
      await page.locator('[data-jump='+pin+']').waitFor({state:'visible',timeout:2000});
  }
  await click('[data-jump=boarding]');
  await mineView('boarding');
  await page.goto(url.href.split('?')[0]+'?view=cabin&season=winter&evidence=1');
  await mineView('cabin');
  await page.locator('#evidence-key').waitFor({state:'visible'});
  if (await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth))
    throw Error('Cabin evidence exceeds the phone width');
  const profile = page.locator('.grade-plot button');
  const results = ['17 feet lower','17 feet in 5.2 miles','987 feet in 6.6 miles','160 feet in 1.2 miles'];
  for (const [i,phrase] of results.entries()) {
    await profile.nth(i).click({timeout:3000});
    if ((await profile.nth(i).getAttribute('aria-pressed'))!=='true' ||
        !(await page.locator('.grade-detail p').innerText()).includes(phrase))
      throw Error('Missing railroad measurement: '+phrase);
  }
  await page.keyboard.press('ArrowLeft');
  if (!await profile.nth(2).evaluate(b=>b===document.activeElement && b.getAttribute('aria-pressed')==='true'))
    throw Error('Profile selection failed by keyboard');
  await click('#visit-grades');
  await page.locator('[data-view=grades][aria-pressed=true]').waitFor({state:'visible',timeout:2000});
  await click('[data-view=ride]');
  for (const [key,grade] of [['Home','2.8%'],['End','2.5%']]) {
    await page.locator('.ride input').press(key);
    await page.waitForFunction(value=>document.querySelector('.ride span').textContent.includes(value),
      grade,{timeout:2000});
  }
  await page.setViewportSize({width:1300,height:900});
  await page.goto(url.href);
  return 'Camera, seasons, comparison, nine vehicles, 1895 grades and profile, post office, cabin and mine in 3D and stills, evidence mode, census controls and mobile mine pins passed.';
}
