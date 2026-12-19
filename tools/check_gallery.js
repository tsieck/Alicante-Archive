async page => {
  page.setDefaultTimeout(12000);
  await page.emulateMedia({reducedMotion:'reduce'});
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('response', r => { if (r.status() >= 400) errors.push(r.status() + ' ' + r.url()); });
  const assert = (value, message) => { if (!value) throw new Error(message); };
  const find = selector => page.locator(selector);
  const click = selector => find(selector).click();
  const waitImage = async () => {
    await find('#viewer .canvas').waitFor({state:'visible'});
    return find('#viewer img').evaluate(async img => {
      await img.decode();
      return img.currentSrc;
    });
  };
  const base = new URL('photos.html', page.url()).href;
  await page.goto(base);
  const items = await find('[data-topics]').evaluateAll(nodes => nodes.map(item => ({
    id: item.id, topics: item.dataset.topics.split(' '),
    scans: [...item.querySelectorAll('.viewer-link,.sheets a')].map(a => a.href),
    entry: item.querySelector('.viewer-link').hasAttribute('data-region')
  })));
  assert(items.length > 0, 'Gallery missing');
  for (const width of [320,390,620,768,1024,1360]) {
    await page.setViewportSize({width, height:850});
    await page.evaluate(() => document.fonts.ready);
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'Overflow at ' + width);
  }
  await find('.viewer-link img').evaluateAll(images => Promise.all(images.map(i => {
    i.loading = 'eager';
    return i.decode();
  })));
  await page.setViewportSize({width:320,height:680});
  const counts = {};
  for (const type of ['photographs','maps','people','mining','post-office','all']) {
    await click('[data-type="' + type + '"]');
    const expected = items.filter(item => type === 'all' || item.topics.includes(type)).map(item => item.id);
    const actual = await find('[data-topics]:visible').evaluateAll(nodes => nodes.map(n => n.id));
    assert(actual.length && actual.join() === expected.join(), 'Filter error for ' + type);
    assert(await find('.gallery-count').textContent() === actual.length + ' items', 'Wrong count');
    counts[type] = actual.length;
  }
  await page.goto(base + '?type=post-office#wortman');
  await click('#wortman .viewer-link');
  await waitImage();
  await click('#viewer .entry');
  await click('#viewer .in');
  await click('#viewer .out');
  await click('#viewer .fit');
  assert(await find('#viewer .marker').isHidden(), 'Fit should clear the mark');
  assert(await find('#viewer').evaluate(v => v.scrollWidth <= v.clientWidth), 'Mobile viewer overflow');
  await page.keyboard.press('ArrowRight');
  assert((await waitImage()).endsWith('wortman-note-1899.jpg'), 'Missing reverse of Wortman application');
  await page.keyboard.press('Escape');
  await click('#wortman-note .viewer-link');
  await waitImage();
  await click('#viewer .close');
  await click('[data-type="all"]');
  await page.setViewportSize({width:1280,height:855});
  await click('#collection .viewer-link');
  let scans = 0, entries = 0;
  for (const item of items) {
    for (const [i, url] of item.scans.entries()) {
      if (i) await click('#viewer .forward');
      assert(await waitImage() === url, 'Unexpected image for ' + item.id);
      assert(await find('#viewer .original').evaluate(a => a.href) === url, 'Wrong original link');
      scans++;
      if (!i && item.entry) {
        await click('#viewer .entry');
        const box = await find('#viewer .marker').boundingBox();
        const frame = await find('#viewer .view-image').boundingBox();
        assert(box && box.x >= frame.x - 1 && box.y >= frame.y - 1 &&
          box.x + box.width <= frame.x + frame.width + 1 &&
          box.y + box.height <= frame.y + frame.height + 1, 'Entry outside viewer for ' + item.id);
        entries++;
      }
    }
    await click('#viewer .next');
  }
  assert(await waitImage() === items[0].scans[0], 'Wrap to first item');
  await click('#viewer .close');
  assert(!errors.length, errors.join('\n'));
  return {counts, scans, entries};
}
