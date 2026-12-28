// Run with playwright-cli run-code --filename=tools/check_district.js on map.html.
async page => {
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('response', r => { if (r.status() >= 400 && r.url().startsWith(base.origin)) errors.push(r.url()); });
  const base = new URL('map.html',page.url());
  const assert = (x, note) => { if (!x) throw Error(note); };
  const el = s => page.locator(s);
  const press = s => el(s).click();
  page.setDefaultTimeout(5500);
  await page.emulateMedia({reducedMotion:'reduce'});
  await page.goto(base.href);
  const regions = ['alicante','great-western','john-reed','upper-arkansas','triune','tip-top'];
  const widths = [320,390,620,768,1024,1280,1600];
  for (const width of widths) {
    await page.setViewportSize({width,height:870});
    await page.evaluate(async () => {
      await document.fonts.ready;
      await Promise.all([...document.querySelectorAll('.district img')].map(img => img.decode()));
    });
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'Overflow at '+width);
    for (const [i,slug] of regions.entries()) {
      const pin = el('.map-name').nth(i);
      await pin.click();
      assert(await el('.claim-picker select').inputValue() === slug, 'Selection failed '+slug);
      const sheet = slug === 'great-western' ? 'section-13' : slug;
      assert(await el('.file-print').getAttribute('href') === 'photos.html?open=1#survey-'+sheet, 'Wrong plate '+slug);
      await el('.file-print img').evaluate(img=>img.decode());
    }
  }
  await page.setViewportSize({width:390,height:850});
  await press('.landmark[aria-label="Alicante · Cabin"]');
  assert(await el('.file-body h2').textContent()==='Cabin · Alicante','Cabin pin at phone width');
  await press('[data-zoom=all]');
  await page.setViewportSize({width:1600,height:870});
  await el('select').selectOption('tip-top');
  await press('[data-step="1"]');
  assert(await el('select').inputValue()==='alicante','Claim wrap');
  await press('[data-claim="great-western"]');
  assert(await el('select').inputValue()==='great-western','Great Western boundary');
  assert(await el('.file-links a[href$="#cain-57"]').isVisible(),'Great Western register');
  assert(await el('.landmark[aria-label^="Great Western"]').count()===0,'Undocumented working');
  const split = el('.wipe');
  await split.press('Home');
  assert(await split.getAttribute('aria-valuenow')==='0','Modern image');
  await split.press('End');
  assert(await split.getAttribute('aria-valuenow')==='100','Survey image');
  await press('[data-base="satellite"]');
  assert(await el('.ground img[src*=satellite]').isVisible(),'Satellite');
  const box = await split.boundingBox();
  const x = box.x + box.width/2, y = box.y + box.height/2;
  await page.mouse.move(x,y);
  await page.mouse.down();
  await page.mouse.move(x+100,y,{steps:8});
  await page.mouse.up();
  assert(Number(await split.getAttribute('aria-valuenow')) > 64,'Dragging divider');
  for (const [layer,selector] of [['tracts','.map-name'],['works','.landmark'],['streams','.streams path'],['rail','.rail path']]) {
    await press('[data-show='+layer+']');
    assert(await el(selector).first().isHidden(),layer+' stayed on');
    await press('[data-show='+layer+']');
    assert(await el(selector).first().isVisible(),layer+' stayed off');
  }
  await press('.landmark[aria-label="Alicante · Cabin"]');
  assert(await el('.file-links a[href*="view=cabin"]').isVisible(),'Cabin deep link');
  await press('[data-zoom=all]');
  await press('[data-zoom=in]');
  await el('.atlas-window').press('ArrowLeft');
  await el('.atlas-window').press('Home');
  await press('[data-map-target=kokomo]');
  assert(await el('#mapDetails h2').textContent()==='Kokomo','Regional stops');
  await page.goto(new URL('map.html#john-reed',base).href);
  assert(await el('.claim-picker select').inputValue()==='john-reed','Deep link');
  await press('.file-print');
  await el('#viewer[open] img').evaluate(i=>i.decode());
  assert((await el('#viewer img').getAttribute('src')).endsWith('/john-reed.webp'),'Wrong open sheet');
  await page.keyboard.press('Escape');
  await page.waitForURL(url=>!url.searchParams.has('open'));
  assert(await el('#viewer').isHidden(),'Gallery did not close');
  await page.goto(new URL('map.html#great-western',base).href);
  assert(await el('.claim-picker select').inputValue()==='great-western','Great Western deep link');
  await press('.file-links a[href="claims.html#great-western"]');
  await el('#great-western img').evaluate(i=>i.decode());
  await press('#great-western button:nth-child(2)');
  assert(await el('#great-western button[aria-pressed=true]').textContent()==='Number','Great Western label');
  await press('#great-western button:last-child');
  assert(await el('#great-western img').evaluate(i=>i.style.transform)==='none','Full sheet');
  await press('#great-western .claim-entry');
  assert(await el('#register tbody tr').count()===regions.length,'Missing mineral entry');
  assert(await el('#register td').filter({hasText:'No Patent'}).count()===2,'Placer status');
  for (const width of widths) {
    await page.setViewportSize({width,height:870});
    await page.evaluate(()=>document.fonts.ready);
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),'Claim overflow at '+width);
  }
  for (const scan of [47,57,60,85]) {
    await el('#register a[href$="#cain-'+scan+'"]').first().click();
    await el('#viewer[open] img').evaluate(i=>i.decode());
    assert((await el('#viewer img').getAttribute('src')).endsWith('/cain/'+scan+'.png'),'Wrong directory scan '+scan);
    await page.goto(new URL('claims.html#register',base).href);
  }
  assert(errors.length===0,errors.join('\n'));
  return {widths,regions,errors};
}
