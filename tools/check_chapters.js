// Run with playwright-cli run-code --filename=tools/check_chapters.js on the home page.
async page => {
  const base = new URL('.', page.url());
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('response', r => {
    if (r.status() >= 400 && r.url().startsWith(base.origin)) errors.push(r.url());
  });
  const assert = (ok, message) => { if (!ok) throw Error(message); };
  const find = selector => page.locator(selector);
  const visit = path => page.goto(new URL(path, base).href);
  await page.emulateMedia({reducedMotion:'reduce'});
  page.setDefaultTimeout(8000);
  const widths = [320,390,740,768,1024,1366,1600];
  for (const path of ['index.html','after-alicante.html','wortman.html','timeline.html','sources.html','stories.html','post-office.html','library.html']) {
    await visit(path);
    await page.evaluate(async () => {
      await document.fonts.ready;
      // The postal dialog only receives an image source when a visitor opens a scan.
      await Promise.all([...document.querySelectorAll('img[src]')].map(i => {i.loading = 'eager'; return i.decode();}));
    });
    for (const width of widths) {
      await page.setViewportSize({width, height:780});
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), path+' overflows at '+width);
    }
  }
  for (const width of [320, 1024, 1440]) {
    await page.setViewportSize({width,height:690});
    await visit('index.html');
    await find(width < 1024 ? '.nav-toggle' : '.more summary').click();
    await find('.site-nav [href="after-alicante.html"]').click();
    await find('.after-cover .text-link').click();
    assert(page.url().endsWith('#roster'), 'Missing roster comparison');
    await find('.after-comparison figure:last-child .after-detail').click();
    await find('#viewer[open] .canvas').waitFor();
    assert(await find('#viewer img').evaluate(img => img.src.endsWith('blue-river-1923.webp')), 'Wrong edition');
    await page.keyboard.press('Escape');
    await visit('wortman.html');
    await find('.register-book summary').click();
    assert(await find('.register-book tbody tr').count() === 11, 'Missing pay register year');
    assert(await find('.register-book .gap-year th').textContent() === '1899', 'Wrong gap between offices');
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'Register overflow at '+width);
    await find('.register-book summary').click();
    await find('label[for="address"]').click();
    await page.keyboard.press('ArrowRight');
    assert(await find('#postmark').isChecked(), 'Postmark selector');
    assert(await find('.envelope-view img').evaluate(i => getComputedStyle(i).transform !== 'none'), 'Missing enlargement');
    await find('.envelope-view').click();
    await find('#viewer[open] .canvas').waitFor();
    assert(await find('#viewer img').evaluate(img => img.src.endsWith('wortman-1906.jpg')), 'Wrong envelope');
    await page.keyboard.press('Escape');
  }
  for (const [section, file] of [
    ['#collector', 'applications-1901.png'],
    ['#patents', 'car-1907.png'],
    ['#family', 'census-1910.jpg'],
    ['#frisco', 'frisco-1920.webp']
  ]) {
    await visit('wortman.html');
    await find('.wortman-index [href="'+section+'"]').click();
    await find(section+' figure a').first().click();
    await find('#viewer[open] .canvas').waitFor();
    assert(await find('#viewer img').evaluate((img, file) => img.src.endsWith(file), file), 'Wrong scan for '+section);
    if (section === '#collector') {
      assert(await find('#viewer .view-source').evaluate(a => a.hash === '#page=147'), 'Missing November source');
      await find('#viewer .entry').click();
      await find('#viewer .marker').waitFor();
      await find('#viewer .back').click();
      await find('#viewer .canvas').waitFor();
      assert(await find('#viewer img').evaluate(img => img.src.endsWith('members-1901.png')), 'Missing December roll');
      assert(await find('#viewer .view-source').evaluate(a => a.hash === '#page=249'), 'Missing December source');
    }
    await page.keyboard.press('Escape');
  }
  for (const [fragment, target] of [
    ['', 'sources.html'],
    ['#wedding', 'stories.html#snowbound'],
    ['#wortman-map', 'wortman.html#missing-map'],
    ['#post-office', 'post-office.html#office-site'],
    ['#robinson', 'post-office.html#robinson']
  ]) {
    await visit('research.html' + fragment);
    const destination = new URL(target, base);
    await page.waitForURL(destination.href);
    if (destination.hash) await find(destination.hash).waitFor();
  }
  await find('#climax-books').waitFor();
  await find('#postmarks').waitFor();
  await visit('after-alicante.html#district');
  await find('#district a[href="wortman.html#missing-map"]').click();
  await find('#missing-map').waitFor();
  await visit('library.html#id=LDH18811204.2.2');
  const opened = find('.catalog-record[open]');
  await opened.waitFor();
  assert((await opened.locator('.record-text').textContent()).includes('[1937?]'), 'Proposed number missing');
  for (const version of ['cleanText','rawOcr']) {
    await opened.locator('[data-version="'+version+'"]').click();
    assert(!(await opened.locator('.record-text').textContent()).includes('[1937?]'), 'Editorial reading leaked into '+version);
  }
  await opened.locator('.record-index a').click();
  await find('#great-western').waitFor();
  await find('#great-western .claim-entry').click();
  await find('#register a[href$="#cain-57"]').first().click();
  await find('#viewer[open] .canvas.turned').waitFor();
  await find('#viewer .entry').click();
  const mark = await find('#viewer .marker').boundingBox();
  const scan = await find('#viewer img').boundingBox();
  assert(scan.width > scan.height && mark.width > mark.height * 10, 'Check sideways Cain table');
  await page.keyboard.press('Escape');
  await visit('index.html');
  await find('.earlier-discoveries summary').click();
  assert(await find('.earlier-discoveries article:visible').count() === 3, 'Missing earlier discoveries');
  assert(!errors.length, errors.join('\n'));
  return 'Chapter links, gallery, keyboard, readings and layouts passed at '+widths.join(', ')+' px.';
}
