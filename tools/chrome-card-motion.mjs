// Run inside the existing isolated home fixture, before it closes duplicates.
// Watch the original nodes through both the exit and the delayed onRemoved refresh.
import assert from 'node:assert/strict';
import { writeFile } from 'node:fs/promises';
import { join } from 'node:path';

function startTrace() {
  const nodes = [...document.querySelectorAll('#openTabsMissions .mission-card')];
  const frames = [];
  const sample = ms => {
    const cards = {};
    for (const node of nodes) {
      if (!node.isConnected) continue;
      const rect = node.getBoundingClientRect();
      const name = node.dataset.domainId?.split('-')[1];
      if (name) cards[name] = [rect.x, rect.y, Number(getComputedStyle(node).opacity)];
    }
    frames.push({ ms, cards });
  };
  sample(0);
  window.cardTrace = { frames };
  document.addEventListener('click', event => {
    const start = performance.now();
    window.cardTrace.press = { clientX: event.clientX, clientY: event.clientY };
    function frame() {
      const ms = Math.round(performance.now() - start);
      sample(ms);
      if (ms < 1650) requestAnimationFrame(frame);
      else window.cardTrace.done = true;
    }
    requestAnimationFrame(frame);
  }, { capture: true, once: true });
}

export async function verifyCardMotion({ page, card, waitForSite, undo, fixtureTabs, reloadDashboard, url, pass }) {
  const { click, evaluate, waitFor, screenshot, send } = page;
  const close = site => card(site) + ' [data-action="close-domain-tabs"]';
  const inGrid = site => '#openTabsMissions ' + card(site);
  const pos = site => evaluate(`(() => {
    const r = document.querySelector('${inGrid(site)}').getBoundingClientRect();
    return [r.x, r.y];
  })()`);
  await evaluate('(' + startTrace.toString() + ')()');
  await click(close('news'));
  await waitFor(`!document.querySelector('${inGrid('news')}')`, 'News leaves the grid');
  // The next pointer press in a double click can hit the card that just moved up.
  await evaluate(`document.querySelector('${close('shop')}').dispatchEvent(new MouseEvent('click',
    { bubbles: true, detail: 2, ...window.cardTrace.press }))`);
  await waitFor('window.cardTrace.done', 'observe the delayed browser refresh');
  const frames = await evaluate('window.cardTrace.frames');
  if (process.env.TAB_OUT_E2E_SCREENSHOT_DIR) {
    await writeFile(join(process.env.TAB_OUT_E2E_SCREENSHOT_DIR, 'card-motion.json'), JSON.stringify(frames));
  }
  await waitForSite('shop', 3);
  const before = frames[0].cards;
  const after = frames.at(-1).cards;
  assert.equal(before.news[0], before.shop[0], 'News and Shop occupy the same column');
  for (const { ms, cards } of frames) {
    for (const site of ['docs', 'mail', 'shop', 'video']) {
      assert.equal(cards[site]?.[2], 1, site + ' remains mounted and opaque at ' + ms + 'ms');
      assert.ok(Math.abs(cards[site][0] - before[site][0]) <= 1, site + ' stays in its column');
      if (site !== 'shop') assert.ok(Math.abs(cards[site][1] - before[site][1]) <= 1, site + ' stays in its row');
    }
  }
  assert.ok(Math.abs(after.shop[1] - before.news[1]) <= 1, 'Shop fills the gap');
  assert.ok(frames.some(({ cards }) => cards.shop[1] < before.shop[1] - 1 && cards.shop[1] > after.shop[1] + 1),
    'Shop moves through an intermediate position');
  await screenshot('25-site-closed');
  await undo();
  await waitForSite('news', 3);
  await waitFor(`document.querySelector('${inGrid('news')}')`, 'News restored');
  assert.deepEqual(await pos('news'), before.news.slice(0, 2), 'undo returns News to its column and row');
  pass('25 stable neighbours, one upward slide, double-click protection and in-place undo');

  // Closing the unpinned part of a site keeps the actual card in place.
  const pinned = (await fixtureTabs()).find(tab => tab.url.includes('mail.localhost'));
  await evaluate(`chrome.tabs.update(${pinned.id}, { pinned: true })`);
  await reloadDashboard();
  await evaluate(`window.mailCard = document.querySelector('${inGrid('mail')}')`);
  await click(close('mail'));
  await waitForSite('mail', 1);
  await waitFor('window.mailCard.querySelectorAll(".page-chip").length === 1', 'one pinned tab on original card');
  assert.equal(await evaluate('window.mailCard.isConnected'), true);
  await evaluate(`document.querySelector('${close('mail')}').click()`);
  await waitFor('!actionInProgress', 'all-pinned close completes');
  await undo();
  await waitForSite('mail', 2);
  await evaluate(`chrome.tabs.update(${pinned.id}, { pinned: false })`);
  pass('26 a pinned survivor keeps its card and a no-op close preserves Undo');

  // A changed column count releases the old layout. No motion is needed to close in one column.
  await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] });
  const resize = width => send('Emulation.setDeviceMetricsOverride', { width, height: 900, deviceScaleFactor: 1, mobile: false });
  await resize(420);
  await waitFor(`!document.querySelector('#openTabsMissions.stable-columns') &&
    matchMedia('(prefers-reduced-motion: reduce)').matches`, 'reflow to one column with reduced motion');
  assert.equal((await pos('news'))[0], (await pos('docs'))[0]);
  await click(close('news'));
  await waitFor(`!document.querySelector('${inGrid('news')}')`, 'News closes with reduced motion');
  assert.deepEqual(await evaluate(`document.getElementById('openTabsMissions').getAnimations({ subtree: true })
    .map(a => [a.effect.target.className, a.transitionProperty || a.animationName || a.playState])`), []);
  assert.equal(await evaluate(`document.querySelectorAll('.mission-card[inert]').length`), 0);
  await undo();
  await waitForSite('news', 3);
  await send('Emulation.setEmulatedMedia', { features: [] });
  pass('27 one-column reflow and reduced-motion close');

  const tall = Array.from({ length: 15 }, (_, index) => url('alpha', 'entry-' + index));
  await evaluate(`(async () => {
    for (const url of ${JSON.stringify(tall)}) await chrome.tabs.create({ url, active: false });
  })()`);
  await reloadDashboard(6);
  await click(card('alpha') + ' [data-action="expand-chips"]');
  await evaluate(`document.querySelector('${close('alpha')}').scrollIntoView({ block: 'center' })`);
  assert.ok((await pos('alpha'))[1] < 0, 'the expanded card begins above the viewport');
  await click(close('alpha'));
  await waitFor(`!document.querySelector('${inGrid('alpha')}')`, 'expanded site closes');
  const docsTop = (await pos('docs'))[1];
  assert.ok(docsTop >= 0 && docsTop < 900, 'the next site stays visible after a tall card closes');
  await resize(1440);
  await reloadDashboard();
  pass('30 closing a tall group in a narrow window keeps the next site in view');

  // Do not wait for animations between successful closes. Even when both
  // neighbouring columns empty out, the remaining site stays put.
  const original = await fixtureTabs();
  const video = await pos('video');
  for (const site of ['docs', 'news', 'shop', 'mail', 'video']) {
    const [x, y] = await pos('video');
    assert.ok(Math.abs(x - video[0]) <= 1 && Math.abs(y - video[1]) <= 1, 'Video remains anchored before closing ' + site);
    await evaluate(`document.querySelector('${close(site)}').click()`);
    await waitFor(`!actionInProgress && !document.querySelector('${inGrid(site)}')`, site + ' closed');
  }
  assert.equal(await evaluate(`Boolean(document.querySelector('.missions-empty-state'))`), true);
  await evaluate(`document.getElementById('toastAction').click()`);
  await waitFor(`!actionInProgress && document.querySelector('${inGrid('video')}')`, 'last site restored');
  const restored = await pos('video');
  assert.ok(Math.abs(restored[0] - video[0]) <= 1 && Math.abs(restored[1] - video[1]) <= 1, 'last card returned to its slot');
  await waitForSite('video', 2);
  assert.equal((await fixtureTabs()).length, 2, 'only the last close is undone');
  const others = original.filter(tab => !tab.url.includes('video.localhost'));
  await evaluate(`(async () => {
    for (const tab of ${JSON.stringify(others)}) await chrome.tabs.create({ url: tab.url, windowId: tab.windowId, active: false });
  })()`);
  await reloadDashboard();
  pass('29 repeated group closes preserve the final column, empty state and immediate undo');
}
