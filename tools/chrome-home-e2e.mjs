#!/usr/bin/env node
/* Home guard: proves in a real (headless) Chrome that the dashboard keeps its soul —
   site cards, one-click close / stash / dedupe, undo, restore — and loads nothing from
   the network. Run through tools/run-chrome-e2e.mjs, which provides a disposable
   profile and sets TAB_OUT_CDP_ORIGIN, TAB_OUT_EXTENSION_ID, TAB_OUT_TEST_LOCALE.
   Each numbered check matches design.md §5. */
import assert from 'node:assert/strict';
import { verifyCardMotion } from './chrome-card-motion.mjs';
import { createServer } from 'node:http';
import { attachTarget, connectPage } from './chrome-test-client.mjs';

const origin = process.env.TAB_OUT_CDP_ORIGIN;
const extensionId = process.env.TAB_OUT_EXTENSION_ID;
const locale = process.env.TAB_OUT_TEST_LOCALE || 'en-US';
assert.ok(origin && extensionId, 'run through tools/run-chrome-e2e.mjs');
const dashboardUrl = `chrome-extension://${extensionId}/index.html`;
const XSS_TITLE = '<img src=x id=pwn>';

// Fixture pages: http://<site>.localhost:<port>/<path>, titled "<site> /<path>".
const server = createServer((request, response) => {
  const host = (request.headers.host || '').split('.')[0];
  const title = request.url === '/xss' ? XSS_TITLE : `${host} ${request.url}`;
  response.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
  response.end(`<title>${title.replace(/</g, '&lt;')}</title><main>fixture</main>`);
});
await new Promise(done => server.listen(0, '127.0.0.1', done));
const port = server.address().port;
const url = (site, path) => `http://${site}.localhost:${port}/${path}`;
// 5 sites, 15 tabs, 3 exact duplicates (docs ×2, news ×1)
const FIXTURE = [
  url('docs', 'guide'), url('docs', 'api'), url('docs', 'api'), url('docs', 'faq'), url('docs', 'faq'),
  url('news', 'today'), url('news', 'today'), url('news', 'tech'),
  url('mail', 'inbox'), url('mail', 'thread-1'),
  url('shop', 'cart'), url('shop', 'item-1'), url('shop', 'item-2'),
  url('video', 'watch-1'), url('video', 'watch-2'),
];

const page = await connectPage(origin, dashboardUrl);
const { send, evaluate, waitFor, click, screenshot } = page;
const requests = [];
const dialogs = [];
page.on('Network.requestWillBeSent', ({ request }) => requests.push(request.url));
page.on('Page.javascriptDialogOpening', ({ message }) => {
  dialogs.push(message);
  send('Page.handleJavaScriptDialog', { accept: true }).catch(() => {});
});
await send('Network.enable');

const pause = ms => new Promise(done => setTimeout(done, ms));
const pass = label => process.stdout.write(`PASS ${label} [${locale}]\n`);
const storage = key => evaluate(`chrome.storage.local.get(${JSON.stringify(key)}).then(state => state[${JSON.stringify(key)}])`);
const fixtureTabs = () => evaluate(`chrome.tabs.query({}).then(tabs => tabs.filter(tab => (tab.url || tab.pendingUrl || '').includes('.localhost:${port}/')).map(tab => ({ id: tab.id, url: tab.url || tab.pendingUrl, windowId: tab.windowId, pinned: tab.pinned })))`);
const countSite = async site => (await fixtureTabs()).filter(tab => tab.url.startsWith(`http://${site}.localhost`)).length;
const card = site => `.mission-card[data-domain-id="domain-${site}-localhost"]`;
async function reloadDashboard(minCards = 5) {
  await send('Page.reload');
  await pause(300);
  await waitFor(`document.querySelectorAll('#openTabsMissions .mission-card').length >= ${minCards}`, `${minCards} site cards`);
  await evaluate('document.fonts.ready');
  await pause(300);
}
async function waitForSite(site, count) {
  await waitFor(`chrome.tabs.query({}).then(tabs => tabs.filter(tab => (tab.url || tab.pendingUrl || '').startsWith('http://${site}.localhost')).length === ${count})`, `${site} has ${count} tabs`);
}
// Row buttons only appear while the row is hovered, so move the mouse onto the
// row first, then onto the button, and press it there — like a person would.
async function hoverClick(rowSelector, buttonSelector) {
  const center = selector => evaluate(`(() => { const rect = document.querySelector(${JSON.stringify(selector)}).getBoundingClientRect();
    return { x: rect.x + rect.width / 2, y: rect.y + rect.height / 2 }; })()`);
  await evaluate(`document.querySelector(${JSON.stringify(rowSelector)}).scrollIntoView({ block: 'center' })`);
  const row = await center(rowSelector);
  await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x: row.x, y: row.y });
  await pause(150);
  const { x, y } = await center(buttonSelector);
  await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y });
  assert.equal(await evaluate(`document.elementFromPoint(${x}, ${y})?.closest(${JSON.stringify(buttonSelector)}) !== null`), true, `${buttonSelector} is not under the mouse`);
  await send('Input.dispatchMouseEvent', { type: 'mousePressed', x, y, button: 'left', clickCount: 1 });
  await send('Input.dispatchMouseEvent', { type: 'mouseReleased', x, y, button: 'left', clickCount: 1 });
}
const undoOffered = () => evaluate(`getComputedStyle(document.getElementById('toastAction')).display !== 'none'
  && document.getElementById('toast').classList.contains('visible')`);
async function undo() {
  await click('#toastAction');
  await waitFor(`document.getElementById('toastText').textContent.length > 0`, 'undo toast');
}

try {
  await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });

  await waitFor(`document.getElementById('settingsTrigger')?.title`, 'dashboard initialized');
  assert.equal(await evaluate('document.title'), 'Tabode');
  assert.equal(await evaluate('chrome.runtime.getManifest().name'), 'Tabode');
  assert.equal(await evaluate('chrome.action.getTitle({})'), 'Tabode');
  await click('#settingsTrigger');
  assert.equal(await evaluate(`document.getElementById('settingsDialog').open`), true, 'Settings opens on an empty dashboard');
  const zh = locale === 'zh-CN';
  const binding = await evaluate(`chrome.commands.getAll().then(list => list.find(item => item.name === 'open-search').shortcut)`);
  assert.ok(binding, 'the clean profile registered the search command');
  assert.deepEqual(await evaluate(`[document.getElementById('searchShortcut').textContent,
    document.getElementById('searchShortcutValue').textContent, document.getElementById('searchShortcut').hidden]`),
    [binding, binding, false], 'Settings and Search display the actual binding');
  const version = await evaluate('chrome.runtime.getManifest().version');
  assert.equal(await evaluate(`document.getElementById('aboutTitle').innerText`), zh ? '关于 Tabode' : 'About Tabode');
  assert.equal(await evaluate(`document.getElementById('aboutVersion').innerText`), (zh ? '版本 ' : 'Version ') + version);
  assert.deepEqual(await evaluate(`Array.from(document.querySelectorAll('#settingsDialog dd'), item => item.innerText)`),
    ['TinggengYan', 'Zara Zhang', 'MIT']);
  assert.ok(await evaluate(`(() => {
    const source = document.getElementById('aboutOriginal');
    return source.href === 'https://github.com/zarazhangrui/tab-out' && source.target === '_blank'
      && source.relList.contains('noopener') && source.relList.contains('noreferrer');
  })()`), 'the original author links to the upstream project in a new tab');
  await click('#settingsDone');
  assert.doesNotMatch(await evaluate('document.body.innerText'), /TinggengYan|Zara Zhang/);
  assert.equal(await evaluate(`document.querySelector('.page-footer') === null`), true);
  assert.equal(await evaluate(`document.getElementById('shortcutsSidebar').offsetHeight === innerHeight`), true);
  assert.equal(await evaluate(`parseFloat(getComputedStyle(document.querySelector('.side-column')).maxHeight) === innerHeight - 48`), true);
  pass('22 Settings shows the installed version and credits without reserving footer space');

  // ---- Fixture: 15 tabs in this window, 3 saved-for-later, 1 stash record ----
  const savedAt = new Date().toISOString();
  await evaluate(`chrome.storage.local.set(${JSON.stringify({
    deferred: [0, 1, 2].map(index => ({ id: `d${index}`, url: url('blog', `post-${index}`), title: `Read later ${index + 1}`, savedAt, completed: false, dismissed: false })),
    collectedGroupsV3: [{ id: 'seed', savedAt, name: 'Seed stash', tabs: [{ url: url('seed', 'a'), title: 'Seed A' }] }],
  })})`);
  await evaluate(`(async () => { const current = await chrome.tabs.getCurrent();
    for (const url of ${JSON.stringify(FIXTURE)}) await chrome.tabs.create({ url, windowId: current.windowId, active: false }); })()`);
  await waitFor(`chrome.tabs.query({}).then(tabs => tabs.filter(tab => tab.status === 'complete' && tab.url.includes('.localhost:${port}/')).length === ${FIXTURE.length})`, 'fixture tabs loaded', 20000);
  requests.length = 0;
  await reloadDashboard();
  await screenshot('01-home-1440');

  // 1. first card top
  const firstTop = await evaluate(`document.querySelector('#openTabsMissions .mission-card').getBoundingClientRect().top`);
  assert.ok(firstTop <= 100, `first card top is ${firstTop}px`);
  pass(`1 first card top ${Math.round(firstTop)}px <= 100px`);

  // 2. always-visible controls on the first screen
  const controls = await evaluate(`[...document.querySelectorAll('button, a, summary, input')].filter(element => {
    const rect = element.getBoundingClientRect(); const style = getComputedStyle(element);
    return rect.width > 0 && rect.height > 0 && style.visibility !== 'hidden' && style.display !== 'none'
      && rect.top < innerHeight && rect.bottom > 0 && rect.left < innerWidth && rect.right > 0;
  }).length`);
  assert.ok(controls <= 32, `${controls} visible controls`);
  pass(`2 ${controls} visible controls <= 32`);

  // 3. card buttons stay on one row (1440 and 1366), no menus inside cards
  const oneRow = `[...document.querySelectorAll('#openTabsMissions .actions')].every(row => {
    const tops = [...row.children].map(button => Math.round(button.getBoundingClientRect().top));
    return tops.length > 0 && tops.every(top => top === tops[0]) && row.scrollWidth <= row.clientWidth + 1;
  }) && !document.querySelector('#openTabsMissions details')`;
  assert.equal(await evaluate(oneRow), true, 'card buttons on one row at 1440');
  await send('Emulation.setDeviceMetricsOverride', { width: 1366, height: 900, deviceScaleFactor: 1, mobile: false });
  await pause(400);
  assert.equal(await evaluate(oneRow), true, 'card buttons on one row at 1366');
  await screenshot('02-home-1366');
  await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
  await pause(300);
  pass('3 card buttons on one row at 1440 and 1366');

  // 8. nothing but extension and data: resources were requested by the dashboard
  const external = requests.filter(request => !request.startsWith('chrome-extension://') && !request.startsWith('data:'));
  assert.deepEqual(external, [], 'dashboard made network requests');
  pass(`8 ${requests.length} requests, all chrome-extension:// or data:`);

  await verifyCardMotion({ page, card, waitForSite, undo, fixtureTabs, reloadDashboard, url, pass });

  // 4 + global dedupe: one click closes the 3 extra copies; undo brings them back
  assert.equal((await fixtureTabs()).length, 15);
  await click('[data-action="dedup-all"]');
  await waitFor(`chrome.tabs.query({}).then(tabs => tabs.filter(tab => tab.url.includes('.localhost:${port}/')).length === 12)`, '12 tabs after dedupe');
  await undo();
  await waitFor(`chrome.tabs.query({}).then(tabs => tabs.filter(tab => (tab.url || tab.pendingUrl || '').includes('.localhost:${port}/')).length === 15)`, '15 tabs after undo');
  pass('4 global dedupe in 1 click, undone');

  // 4 + site dedupe
  await reloadDashboard();
  await click(`${card('docs')} [data-action="dedup-keep-one"]`);
  await waitForSite('docs', 3);
  pass('4 site dedupe in 1 click');

  // 4 + 5. close a site in one click, then undo back into the same window
  await reloadDashboard();
  const newsBefore = (await fixtureTabs()).filter(tab => tab.url.startsWith('http://news.localhost'));
  await click(`${card('news')} [data-action="close-domain-tabs"]`);
  await waitForSite('news', 0);
  assert.equal(dialogs.length, 0, 'closing a site must not ask');
  await undo();
  await waitForSite('news', 3);
  const newsAfter = (await fixtureTabs()).filter(tab => tab.url.startsWith('http://news.localhost'));
  assert.deepEqual(newsAfter.map(tab => tab.url).sort(), newsBefore.map(tab => tab.url).sort());
  assert.ok(newsAfter.every(tab => tab.windowId === newsBefore[0].windowId), 'undo reopens in the original window');
  pass('5 close site in 1 click, undo restores the same URLs in the same window');

  // 4 + 6. stash a site in one click; a pinned page stays open and out of the record; undo removes the record
  const cart = (await fixtureTabs()).find(tab => tab.url === url('shop', 'cart'));
  await evaluate(`chrome.tabs.update(${cart.id}, { pinned: true })`);
  await reloadDashboard();
  const stashBefore = (await storage('collectedGroupsV3')).length;
  await click(`${card('shop')} [data-action="collect-domain-tabs"]`);
  await waitForSite('shop', 1);
  const stashed = await storage('collectedGroupsV3');
  assert.equal(stashed.length, stashBefore + 1);
  assert.deepEqual(stashed[0].tabs.map(tab => tab.url).sort(), [url('shop', 'item-1'), url('shop', 'item-2')]);
  assert.equal(stashed[0].name, 'Shop Localhost', 'a site stash is named after the site');
  assert.equal((await fixtureTabs()).find(tab => tab.url === url('shop', 'cart'))?.pinned, true, 'pinned page stays open');
  await undo();
  await waitForSite('shop', 3);
  assert.equal((await storage('collectedGroupsV3')).length, stashBefore, 'undo deletes the new stash record');
  await evaluate(`chrome.tabs.update(${cart.id}, { pinned: false })`);
  pass('6 stash site in 1 click (pinned stays), undo reopens and deletes the record');

  // 4 + 7. restore a whole record in one click (record disappears), then restore a single page
  await reloadDashboard();
  await click(`${card('video')} [data-action="collect-domain-tabs"]`);
  await waitForSite('video', 0);
  const videoRecord = (await storage('collectedGroupsV3'))[0];
  await waitFor(`document.querySelector('[data-action="restore-group"][data-group-id="${videoRecord.id}"]')`, 'stash record rendered');
  await click(`[data-action="restore-group"][data-group-id="${videoRecord.id}"]`);
  await waitForSite('video', 2);
  assert.equal((await storage('collectedGroupsV3')).some(record => record.id === videoRecord.id), false, 'restored record is removed');

  await reloadDashboard();
  await click(`${card('mail')} [data-action="collect-domain-tabs"]`);
  await waitForSite('mail', 0);
  const mailRecord = (await storage('collectedGroupsV3'))[0];
  await click(`.tab-group-header[data-group-id="${mailRecord.id}"]`);
  await click(`.tab-group-tab[data-group-id="${mailRecord.id}"][data-tab-idx="0"]`);
  await waitForSite('mail', 1);
  const mailLeft = (await storage('collectedGroupsV3')).find(record => record.id === mailRecord.id);
  assert.equal(mailLeft.tabs.length, 1, 'single restore removes that page from the record');
  await click(`[data-action="restore-group"][data-group-id="${mailRecord.id}"]`);
  await waitForSite('mail', 2);
  pass('7 restore-all removes the record; single restore removes one page');

  // 4. stash everything in one click, then undo
  await reloadDashboard();
  await click('[data-action="collect-all-tabs"]');
  await waitFor(`chrome.tabs.query({}).then(tabs => tabs.filter(tab => tab.url.includes('.localhost:${port}/')).length === 0)`, 'all fixture tabs stashed');
  await undo();
  await waitFor(`chrome.tabs.query({}).then(tabs => tabs.filter(tab => (tab.url || tab.pendingUrl || '').includes('.localhost:${port}/')).length === 13)`, 'stash-all undone');
  pass('4 stash all in 1 click, undone');

  // close all: confirms only the first time, undo restores
  await reloadDashboard();
  await click('[data-action="close-all-open-tabs"]');
  await waitFor(`chrome.tabs.query({}).then(tabs => tabs.filter(tab => tab.url.includes('.localhost:${port}/')).length === 0)`, 'all closed');
  assert.equal(dialogs.length, 1, 'close-all asks once the first time');
  await undo();
  await waitFor(`chrome.tabs.query({}).then(tabs => tabs.filter(tab => (tab.url || tab.pendingUrl || '').includes('.localhost:${port}/')).length === 13)`, 'close-all undone');
  await reloadDashboard();
  await click('[data-action="close-all-open-tabs"]');
  await waitFor(`chrome.tabs.query({}).then(tabs => tabs.filter(tab => tab.url.includes('.localhost:${port}/')).length === 0)`, 'all closed again');
  assert.equal(dialogs.length, 1, 'close-all does not ask a second time');
  await undo();
  await waitFor(`chrome.tabs.query({}).then(tabs => tabs.filter(tab => (tab.url || tab.pendingUrl || '').includes('.localhost:${port}/')).length === 13)`, 'close-all undone again');
  pass('4 close all: one confirm ever, undo restores');

  // 9. a page title containing markup is shown as text
  await evaluate(`chrome.tabs.create({ url: ${JSON.stringify(url('evil', 'xss'))}, active: false })`);
  await waitFor(`chrome.tabs.query({}).then(tabs => tabs.some(tab => tab.title === ${JSON.stringify(XSS_TITLE)}))`, 'xss fixture loaded');
  await reloadDashboard();
  assert.equal(await evaluate(`document.getElementById('pwn') === null`), true, 'title markup was parsed into an element');
  assert.equal(await evaluate(`document.getElementById('openTabsMissions').textContent.includes(${JSON.stringify(XSS_TITLE)})`), true);
  pass('9 markup in a tab title renders as text');
  await screenshot('03-after-actions');

  // 10. v2.3 projects become stash records once; old key untouched; no duplicates on re-run
  const workspaces = [
    { id: 'w1', name: 'Payments', entries: [{ id: 'e1', url: url('pay', 'a'), title: 'Pay A' }] },
    { id: 'w2', name: '', entries: [{ id: 'e2', url: url('docs', 'old'), title: 'Old doc' }] },
  ];
  await evaluate(`chrome.storage.local.set({ workspacesV2: ${JSON.stringify(workspaces)} }).then(() => chrome.storage.local.remove('soulMigrationV1'))`);
  const before = (await storage('collectedGroupsV3')).length;
  await reloadDashboard();
  await waitFor(`chrome.storage.local.get('soulMigrationV1').then(state => Boolean(state.soulMigrationV1))`, 'migration flag');
  const migrated = await storage('collectedGroupsV3');
  assert.equal(migrated.length, before + 2);
  assert.deepEqual(migrated.filter(record => record.sourceId?.startsWith('workspace:')).map(record => record.sourceId).sort(), ['workspace:w1', 'workspace:w2']);
  assert.deepEqual(await storage('workspacesV2'), workspaces, 'workspacesV2 untouched');
  await evaluate(`chrome.storage.local.remove('soulMigrationV1')`);
  await reloadDashboard();
  await waitFor(`chrome.storage.local.get('soulMigrationV1').then(state => Boolean(state.soulMigrationV1))`, 'migration flag again');
  assert.equal((await storage('collectedGroupsV3')).length, before + 2, 'second migration adds nothing');
  pass('10 v2.3 projects migrated once into stash records');
  await screenshot('04-migrated');

  // 11. a page that cannot be reopened stays in its stash record instead of being lost
  await evaluate(`chrome.storage.local.get('collectedGroupsV3').then(({ collectedGroupsV3 }) => chrome.storage.local.set({ collectedGroupsV3: [
    { id: 'mixed', savedAt: new Date().toISOString(), name: 'Mixed', tabs: [{ url: ${JSON.stringify(url('ok', 'page'))}, title: 'OK' }, { url: 'javascript:void(0)', title: 'Broken' }] },
    ...collectedGroupsV3] }))`);
  await reloadDashboard();
  await click('[data-action="restore-group"][data-group-id="mixed"]');
  await waitForSite('ok', 1);
  await pause(300);
  const mixed = (await storage('collectedGroupsV3')).find(record => record.id === 'mixed');
  assert.deepEqual(mixed?.tabs.map(tab => tab.url), ['javascript:void(0)'], 'unopenable page stays in the record');
  pass('11 restore keeps pages that could not be opened');

  // 12. saving a pinned page for later closes nothing, so it must not take over the undo:
  //     the toast keeps describing the previous close, and undo still reverts that close.
  await reloadDashboard();
  await click(`${card('mail')} [data-action="close-domain-tabs"]`);
  await waitForSite('mail', 0);
  // Chrome updates its tab list before the dashboard finishes verifying the close.
  await waitFor(`document.querySelector('#toast.visible #toastAction')?.getClientRects().length
    && document.getElementById('toastText').textContent.length > 0`, 'mail close offers undo');
  const mailToast = await evaluate(`document.getElementById('toastText').textContent`);
  const tech = (await fixtureTabs()).find(tab => tab.url === url('news', 'tech'));
  await evaluate(`chrome.tabs.update(${tech.id}, { pinned: true })`);
  const techChip = `${card('news')} .page-chip[data-tab-url="${url('news', 'tech')}"]`;
  await hoverClick(techChip, `${techChip} [data-action="defer-single-tab"]`);
  await waitFor(`chrome.storage.local.get('deferred').then(({ deferred }) => deferred.some(item => item.url === ${JSON.stringify(url('news', 'tech'))}))`, 'pinned page saved for later');
  await pause(300);
  assert.equal(await evaluate(`document.getElementById('toastText').textContent`), mailToast, 'toast still describes the previous close');
  assert.equal((await fixtureTabs()).some(tab => tab.id === tech.id), true, 'pinned page stays open');
  assert.equal(await evaluate(`Boolean(document.querySelector(${JSON.stringify(techChip)}))`), true, 'its row stays on the card');
  await undo();
  await waitForSite('mail', 2);
  assert.equal((await storage('deferred')).some(item => item.url === url('news', 'tech')), true, 'undo of the close keeps the saved item');
  await evaluate(`chrome.tabs.update(${tech.id}, { pinned: false })`);
  pass('12 saving a pinned page for later leaves the previous undo intact');

  // 13. a double click on "close all" keeps the undo available and closes once
  await reloadDashboard();
  const openBefore = (await fixtureTabs()).length;
  // A real double click: the second press lands ~150ms later, while the cards are still animating out.
  await evaluate(`document.querySelector('[data-action="close-all-open-tabs"]').click()`);
  await pause(150);
  await evaluate(`document.querySelector('[data-action="close-all-open-tabs"]')?.click()`);
  await waitFor(`chrome.tabs.query({}).then(tabs => tabs.filter(tab => tab.url.includes('.localhost:${port}/')).length === 0)`, 'all closed by double click');
  await pause(1000); // long enough for the live refresh that follows our own closes
  assert.equal(await undoOffered(), true, 'undo is still offered after a double click');
  assert.equal(await evaluate(`Boolean(document.querySelector('#openTabsMissions .missions-empty-state')?.getClientRects().length)`), true,
    'the "inbox zero" state stays on screen after closing everything');
  await undo();
  await waitFor(`chrome.tabs.query({}).then(tabs => tabs.filter(tab => (tab.url || tab.pendingUrl || '').includes('.localhost:${port}/')).length === ${openBefore})`, 'double-click close-all undone');
  pass('13 double-clicking close all keeps one undo for everything');

  // 14. pages opened, retitled or closed in another window show up without a reload,
  //     and the re-render keeps an expanded card expanded and the keyboard focus in place
  await reloadDashboard();
  const live = Array.from({ length: 10 }, (_, index) => url('live', `p${index}`));
  const liveWindow = await evaluate(`chrome.windows.create({ url: ${JSON.stringify(live)}, focused: false }).then(win => win.id)`);
  const liveChips = `${card('live')} .page-chip[data-action="focus-tab"]`;
  await waitFor(`document.querySelectorAll(${JSON.stringify(liveChips)}).length === 10`, 'pages opened in another window appear');
  await waitFor(`document.querySelector(${JSON.stringify(card('live'))}).textContent.includes('live /p0')`, 'their titles arrive');
  await click(`${card('live')} [data-action="expand-chips"]`);
  await evaluate(`document.querySelector(${JSON.stringify(`${liveChips}[data-tab-url="${live[0]}"]`)}).focus()`);
  await evaluate(`chrome.tabs.create({ windowId: ${liveWindow}, url: ${JSON.stringify(url('live', 'p10'))}, active: false })`);
  await waitFor(`document.querySelectorAll(${JSON.stringify(liveChips)}).length === 11`, 'one more page in that window appears');
  assert.equal(await evaluate(`document.querySelector(${JSON.stringify(`${card('live')} .page-chips-overflow`)}).style.display`), 'contents', 'expanded card stays expanded');
  assert.equal(await evaluate(`document.activeElement?.dataset.tabUrl`), live[0], 'keyboard focus stays on the same page');
  await evaluate(`chrome.windows.remove(${liveWindow})`);
  await waitFor(`!document.querySelector(${JSON.stringify(card('live'))})`, 'closing that window removes its card');
  pass('14 tabs changed in another window appear without a reload');

  // 15. a long stash cannot push "saved for later" off the first screen: saved for later sits
  //     on top, every stash record is one compact row, and its buttons appear on hover
  const bulk = Array.from({ length: 12 }, (_, index) => ({ id: `bulk${index}`, name: `Project ${index + 1}`,
    savedAt: new Date(Date.now() - index * 86400000).toISOString(),
    tabs: Array.from({ length: 5 }, (_, page) => ({ url: url('bulk', `${index}-${page}`), title: `Page ${page + 1}` })) }));
  await evaluate(`chrome.storage.local.get('collectedGroupsV3').then(({ collectedGroupsV3 }) =>
    chrome.storage.local.set({ collectedGroupsV3: [...${JSON.stringify(bulk)}, ...collectedGroupsV3] }))`);
  await reloadDashboard();
  const bulkRow = '#tabGroupsList .tab-group-card[data-group-id="bulk0"]';
  const side = await evaluate(`(() => {
    const saved = [...document.querySelectorAll('#deferredList .deferred-item')];
    const rows = [...document.querySelectorAll('#tabGroupsList .tab-group-card')];
    const row = document.querySelector(${JSON.stringify(bulkRow)});
    return {
      savedAbove: document.getElementById('deferredTitle').getBoundingClientRect().top < document.getElementById('tabGroupsTitle').getBoundingClientRect().top,
      savedCount: saved.length,
      savedOnScreen: saved.every(item => item.getBoundingClientRect().bottom <= innerHeight),
      tallestRow: Math.max(...rows.map(item => item.getBoundingClientRect().height)),
      buttonOpacity: getComputedStyle(row.querySelector('.tab-group-actions')).opacity,
      meta: row.querySelector('.tab-group-count').textContent,
    };
  })()`);
  assert.equal(side.savedAbove, true, 'saved for later sits above the stash');
  assert.ok(side.savedCount > 0 && side.savedOnScreen, 'every saved-for-later item is on the first screen');
  assert.ok(side.tallestRow <= 56, `stash records are compact rows (tallest ${side.tallestRow}px)`);
  assert.equal(side.buttonOpacity, '0', 'record buttons stay hidden until hover');
  assert.doesNotMatch(side.meta, /\d:\d\d/, `a named record shows the date without the time: ${side.meta}`);
  await hoverClick(bulkRow, `${bulkRow} [data-action="restore-group"]`);
  await waitForSite('bulk', 5);
  pass('15 saved for later stays on the first screen above a long stash');

  const keepRow = '.tab-group-card[data-group-id="bulk2"]';
  await click(keepRow + ' .tab-group-header');
  await evaluate(`window.expandedStash = document.querySelector('${keepRow}')`);
  await hoverClick('.tab-group-card[data-group-id="bulk1"]', '[data-action="delete-group"][data-group-id="bulk1"]');
  await waitFor(`!document.querySelector('#tabGroupsList .tab-group-card[data-group-id="bulk1"]')`, 'deleted stash row removed');
  assert.equal(await evaluate(`window.expandedStash.isConnected && window.expandedStash.classList.contains('expanded')`), true);
  pass('28 deleting one stash record leaves other expanded records in place');

  // 16. search: the header button opens one overlay over open tabs, saved for later and the
  //     stash. Enter switches to a tab, opens a stashed page (taking it out of its record) or shows
  //     a record; "N more" expands a group; bookmarks and history wait until the user turns them on.
  const quokkaTab = url('quokka', 'open');
  const quokkaPage = url('quokkapage', 'one');
  await evaluate(`chrome.storage.local.get(['deferred', 'collectedGroupsV3']).then(state => chrome.storage.local.set({
    deferred: [...state.deferred, { id: 'dq', url: ${JSON.stringify(url('blog', 'quokka'))}, title: 'Quokka reading 错误处理', savedAt: new Date().toISOString(), completed: false, dismissed: false }],
    collectedGroupsV3: [{ id: 'zoo', name: 'Quokka trip', savedAt: new Date().toISOString(), tabs: [
      { url: ${JSON.stringify(quokkaPage)}, title: 'Quokka facts' },
      { url: ${JSON.stringify(url('other', 'two'))}, title: 'Unrelated page' },
      { url: ${JSON.stringify(url('evil', 'stashed'))}, title: ${JSON.stringify(XSS_TITLE + ' quokka')} },
    ] }, ...state.collectedGroupsV3],
  }))`);
  const quokkaTabId = await evaluate(`chrome.tabs.create({ url: ${JSON.stringify(quokkaTab)}, active: false }).then(tab => tab.id)`);
  await waitForSite('quokka', 1);
  await reloadDashboard();
  requests.length = 0;
  const key = async (keyName, code, keyCode, text) => {
    await send('Input.dispatchKeyEvent', { type: 'keyDown', key: keyName, code, windowsVirtualKeyCode: keyCode, ...(text ? { text } : {}) });
    await send('Input.dispatchKeyEvent', { type: 'keyUp', key: keyName, code, windowsVirtualKeyCode: keyCode });
  };
  const overlayOpen = `!document.getElementById('searchOverlay').hidden && document.activeElement?.id === 'searchInput'`;
  const groupsShown = () => evaluate(`[...document.querySelectorAll('#searchResults [data-search-group]')].map(group => group.dataset.searchGroup)`);
  const typeQuery = async text => {
    await evaluate(`(() => { const input = document.getElementById('searchInput'); input.value = ''; input.dispatchEvent(new Event('input')); })()`);
    await send('Input.insertText', { text });
  };
  const openByButton = async () => {
    await click('#searchTrigger');
    await waitFor(overlayOpen, 'the search button opens the overlay');
    await waitFor(`!document.getElementById('searchGrant').hidden`, 'sources loaded');
  };

  await openByButton();
  assert.ok((await evaluate(`document.getElementById('searchMessage').textContent`)).length > 0, 'an empty search shows a hint');
  await click('.search-esc');
  assert.equal(await evaluate(`document.activeElement?.id`), 'searchInput', 'a click inside the panel keeps the keyboard in the box');
  await key('Escape', 'Escape', 27);
  await waitFor(`document.getElementById('searchOverlay').hidden`, 'esc closes the overlay');
  assert.equal(await evaluate(`document.activeElement?.id`), 'searchTrigger', 'focus returns to the search button');
  await evaluate(`document.activeElement.blur()`);
  await key('/', 'Slash', 191, '/');
  assert.equal(await evaluate(`document.getElementById('searchOverlay').hidden`), true, 'slash no longer opens search');
  await openByButton();
  await key('/', 'Slash', 191, '/');
  assert.equal(await evaluate(`document.getElementById('searchInput').value`), '/', 'slash is regular input');
  await key('Backspace', 'Backspace', 8);

  // a Chinese input method: pinyin being composed is not searched, esc only cancels the
  // composition, and the committed word is searched
  await send('Input.imeSetComposition', { text: 'cuo wu', selectionStart: 6, selectionEnd: 6 });
  await pause(300);
  assert.equal(await evaluate(`document.querySelector('#searchMessage .search-none') === null`), true, 'pinyin being composed is not searched');
  await key('Escape', 'Escape', 27);
  await pause(200);
  assert.equal(await evaluate(`document.getElementById('searchOverlay').hidden`), false, 'esc while composing leaves the overlay open');
  await send('Input.insertText', { text: '错误' });
  await waitFor(`document.querySelector('[data-search-group="saved"]') !== null`, 'the committed word is searched');

  await typeQuery('quokka');
  await waitFor(`document.querySelectorAll('#searchResults [data-search-group]').length === 3`, 'three groups');
  assert.deepEqual(await groupsShown(), ['tabs', 'saved', 'stash'], 'groups in order; bookmarks and history wait for permission');
  assert.deepEqual(await evaluate(`[...document.querySelectorAll('[data-search-group="stash"] [data-search-kind]')].map(row => row.dataset.searchKind)`),
    ['record', 'stashPage', 'stashPage'], 'the record by its name, then its matching pages');
  assert.equal(await evaluate(`document.getElementById('pwn') === null`), true, 'title markup in a result was parsed into an element');
  assert.equal(await evaluate(`document.getElementById('searchResults').textContent.includes(${JSON.stringify(XSS_TITLE)})`), true);
  assert.equal(await evaluate(`document.getElementById('searchGrant').hidden`), false, 'the grant card offers bookmarks and history');
  await screenshot('16-search');
  await key('Enter', 'Enter', 13);
  await waitFor(`chrome.tabs.get(${quokkaTabId}).then(tab => tab.active)`, 'Enter on an open tab switches to it');
  assert.equal(await evaluate(`document.getElementById('searchOverlay').hidden`), true);

  await openByButton();
  await typeQuery('quokka facts');
  await waitFor(`document.querySelector('#searchResults [data-search-kind]')?.dataset.searchKind === 'stashPage'`, 'one stashed page');
  // The record changes behind the open overlay: a page is inserted in front of the one we found.
  const inserted = url('other', 'zero');
  await evaluate(`chrome.storage.local.get('collectedGroupsV3').then(({ collectedGroupsV3 }) => chrome.storage.local.set({
    collectedGroupsV3: collectedGroupsV3.map(record => record.id === 'zoo' ? { ...record, tabs: [{ url: ${JSON.stringify(inserted)}, title: 'Inserted first' }, ...record.tabs] } : record) }))`);
  await key('Enter', 'Enter', 13);
  await waitForSite('quokkapage', 1);
  await waitFor(`chrome.storage.local.get('collectedGroupsV3').then(({ collectedGroupsV3 }) =>
    !collectedGroupsV3.find(record => record.id === 'zoo').tabs.some(page => page.url === ${JSON.stringify(quokkaPage)}))`, 'the opened page leaves its record');
  assert.deepEqual(await evaluate(`chrome.storage.local.get('collectedGroupsV3').then(({ collectedGroupsV3 }) =>
    collectedGroupsV3.find(record => record.id === 'zoo').tabs.map(page => page.title))`), ['Inserted first', 'Unrelated page', XSS_TITLE + ' quokka'],
    'only that page leaves the record, even after the record changed');

  await openByButton();
  await typeQuery('quokka trip');
  await waitFor(`document.querySelector('#searchResults [data-search-kind]')?.dataset.searchKind === 'record'`, 'the record');
  await key('Enter', 'Enter', 13);
  await waitFor(`document.querySelector('.tab-group-card[data-group-id="zoo"]')?.classList.contains('expanded')`, 'Enter on a record shows it in the stash');
  assert.equal(await evaluate(`document.getElementById('searchOverlay').hidden`), true);

  await openByButton();
  await typeQuery('localhost');
  await waitFor(`document.querySelector('[data-search-group="tabs"] .search-more') !== null`, 'a long group folds into "N more"');
  for (let step = 0; step < 3; step++) await key('ArrowDown', 'ArrowDown', 40);
  assert.equal(await evaluate(`document.querySelector('.search-row.is-selected')?.dataset.searchKind`), 'more', 'arrow keys walk down to "N more"');
  await key('Enter', 'Enter', 13);
  await waitFor(`document.querySelectorAll('[data-search-group="tabs"] [data-search-kind="tab"]').length > 3`, 'Enter on "N more" shows the whole group');
  assert.equal(await evaluate(`document.querySelector('.search-row.is-selected')?.dataset.searchKind`), 'tab', 'the next result takes its place');

  await typeQuery('zzzz-nothing');
  await waitFor(`document.querySelector('#searchMessage .search-none') !== null`, 'nothing found says what was searched');
  assert.equal(await evaluate(`document.querySelectorAll('#searchResults [data-search-kind]').length`), 0);
  await key('Escape', 'Escape', 27);
  await waitFor(`document.getElementById('searchOverlay').hidden`, 'esc closes the overlay');

  // a drag that starts in the box and ends on the dimmed page keeps the overlay; a click there closes it
  await openByButton();
  const box = await evaluate(`(() => { const r = document.getElementById('searchInput').getBoundingClientRect(); return { x: r.x + 20, y: r.y + r.height / 2 }; })()`);
  const backdrop = { x: 30, y: 880 };
  assert.equal(await evaluate(`document.elementFromPoint(${backdrop.x}, ${backdrop.y})?.id`), 'searchOverlay');
  await send('Input.dispatchMouseEvent', { type: 'mousePressed', ...box, button: 'left', clickCount: 1 });
  await send('Input.dispatchMouseEvent', { type: 'mouseMoved', ...backdrop, button: 'left' });
  await send('Input.dispatchMouseEvent', { type: 'mouseReleased', ...backdrop, button: 'left', clickCount: 1 });
  await pause(200);
  assert.equal(await evaluate(`document.getElementById('searchOverlay').hidden`), false, 'a drag out of the box keeps the overlay open');
  await send('Input.dispatchMouseEvent', { type: 'mousePressed', ...backdrop, button: 'left', clickCount: 1 });
  await send('Input.dispatchMouseEvent', { type: 'mouseReleased', ...backdrop, button: 'left', clickCount: 1 });
  await waitFor(`document.getElementById('searchOverlay').hidden`, 'a click on the dimmed page closes the overlay');

  // a tab moved to another window after the overlay opened: Enter still switches to it, with no error
  const wanderUrl = url('wander', 'tab');
  const firstWindow = await evaluate(`chrome.windows.create({ url: ${JSON.stringify(wanderUrl)}, focused: false }).then(win => win.id)`);
  await waitForSite('wander', 1);
  await openByButton();
  await typeQuery('wander');
  await waitFor(`document.querySelector('#searchResults [data-search-kind]')?.dataset.searchKind === 'tab'`, 'the tab to move');
  const wanderId = await evaluate(`chrome.tabs.query({}).then(tabs => tabs.find(tab => (tab.url || tab.pendingUrl) === ${JSON.stringify(wanderUrl)}).id)`);
  await evaluate(`chrome.windows.create({ tabId: ${wanderId}, focused: false })`);
  await waitFor(`chrome.windows.getAll().then(all => !all.some(win => win.id === ${firstWindow}))`, 'its first window closes with its last tab');
  await evaluate(`document.getElementById('toast').classList.remove('visible')`);
  await key('Enter', 'Enter', 13);
  await waitFor(`chrome.tabs.get(${wanderId}).then(tab => tab.active)`, 'Enter switches to the moved tab');
  await pause(300);
  assert.equal(await evaluate(`document.getElementById('toast').classList.contains('visible')`), false, 'no "could not open" after switching to a moved tab');
  // Headless Chrome remembers the moved tab's window as last focused even
  // after Page.bringToFront. Close this fixture before testing user input.
  await evaluate(`chrome.tabs.remove(${wanderId})`);

  // while the overlay is still loading, nothing from the previous opening is offered
  await evaluate(`(() => { const original = chrome.permissions.contains.bind(chrome.permissions);
    globalThis.__restoreContains = () => Object.defineProperty(chrome.permissions, 'contains', { configurable: true, writable: true, value: original });
    Object.defineProperty(chrome.permissions, 'contains', { configurable: true, writable: true,
      value: (...args) => new Promise(resolve => setTimeout(() => resolve(original(...args)), 1500)) }); })()`);
  await click('#searchTrigger');
  await waitFor(overlayOpen, 'overlay open while its sources load');
  await send('Input.insertText', { text: 'quokka' });
  await pause(300);
  assert.equal(await evaluate(`document.querySelectorAll('#searchResults [data-search-kind]').length`), 0, 'nothing from the previous opening while loading');
  await waitFor(`document.querySelectorAll('#searchResults [data-search-kind]').length > 0`, 'results once loaded', 5000);
  await evaluate(`globalThis.__restoreContains()`);

  // Chrome refuses the permission request (here: a manifest older than the page, as after an
  // update that was not reloaded): the grant card says so instead of doing nothing
  await evaluate(`Object.defineProperty(chrome.permissions, 'request', { configurable: true, writable: true,
    value: () => Promise.reject(new Error('Only permissions specified in the manifest may be requested.')) })`);
  await click('#searchGrantBtn');
  await waitFor(`!document.getElementById('searchGrantError').hidden`, 'a refused request is explained on the grant card');
  assert.match(await evaluate(`document.getElementById('searchGrantError').textContent`), /Only permissions specified in the manifest/);
  assert.equal(await evaluate(`document.activeElement?.id`), 'searchInput', 'the keyboard goes back to the box');
  await key('Escape', 'Escape', 27);
  await waitFor(`document.getElementById('searchOverlay').hidden`, 'esc closes the overlay');
  await click('#searchTrigger');
  await waitFor(`!document.getElementById('searchGrant').hidden`, 'sources loaded');
  assert.equal(await evaluate(`document.getElementById('searchGrantError').hidden`), true, 'the next opening starts without the old error');
  assert.equal(await evaluate(`document.getElementById('searchGranted').hidden`), true, 'nothing to turn off before it is turned on');
  await key('Escape', 'Escape', 27);
  await waitFor(`document.getElementById('searchOverlay').hidden`, 'esc closes the overlay');
  const outside = requests.filter(request => !/^(chrome-extension|data):/.test(request));
  assert.deepEqual(outside, [], 'search loaded nothing from the network');
  pass('16 search finds open tabs, saved for later and the stash; Enter acts on the result');

  // Appearance has a dedicated Settings entry and applies before the dashboard paints.
  const systemAppearance = value => send('Emulation.setEmulatedMedia', {
    features: [{ name: 'prefers-color-scheme', value }],
  });
  const renderedTheme = `document.documentElement.dataset.theme`;
  const colorScheme = `getComputedStyle(document.documentElement).colorScheme`;
  const checkHeadings = async color => {
    const headings = await evaluate(`['openTabsSectionTitle', 'deferredTitle', 'tabGroupsTitle'].map(id => {
      const s = getComputedStyle(document.getElementById(id));
      return { id, family: s.fontFamily, style: s.fontStyle, size: s.fontSize, weight: s.fontWeight, color: s.color };
    })`);
    const chinese = locale === 'zh-CN';
    for (const heading of headings) {
      assert.match(heading.family, chinese ? /Songti SC/ : /Newsreader/, heading.id);
      assert.equal(heading.style, chinese ? 'normal' : 'italic', heading.id);
      assert.equal(heading.size, '18px', heading.id);
      assert.equal(heading.weight, '400', heading.id);
      assert.equal(heading.color, color, heading.id);
    }
  };
  await systemAppearance('dark');
  await waitFor(`${renderedTheme} === 'dark'`, 'the dashboard follows a system change');
  await checkHeadings('rgb(185, 171, 159)');
  assert.equal(await evaluate(colorScheme), 'dark');
  assert.equal(await evaluate(`getComputedStyle(document.body).backgroundColor`), 'rgb(27, 24, 22)');
  await evaluate(`document.querySelector('.side-column').scrollTop = 0; document.activeElement.blur()`);
  await screenshot('19-dark-home');

  await openByButton();
  await typeQuery('quokka');
  await waitFor(`document.querySelector('.search-row mark')`, 'a highlighted search match');
  assert.equal(await evaluate(`getComputedStyle(document.getElementById('searchPanel')).backgroundColor`), 'rgb(40, 35, 31)');
  await screenshot('19-dark-search');
  await key('Escape', 'Escape', 27);
  const openSettings = async () => {
    await click('#settingsTrigger');
    await waitFor(`document.getElementById('settingsDialog').open`, 'Settings dialog opens');
    assert.equal(await evaluate(`document.activeElement.id`), 'themeSelect', 'focus starts on Appearance');
  };

  await send('Emulation.setDeviceMetricsOverride', { width: 400, height: 760, deviceScaleFactor: 1, mobile: false });
  await openSettings();
  assert.ok(await evaluate(`(() => {
    const dialog = document.getElementById('settingsDialog');
    const panel = dialog.getBoundingClientRect();
    const appearance = document.getElementById('themeSelect').getBoundingClientRect();
    const about = document.querySelector('.settings-about').getBoundingClientRect();
    return panel.left >= 0 && panel.right <= innerWidth && appearance.width > 0 && appearance.right <= panel.right
      && about.height > 0 && about.bottom <= panel.bottom && dialog.scrollWidth <= dialog.clientWidth;
  })()`), 'Appearance and About fit on narrow windows');
  await screenshot('19-dark-settings-narrow');
  await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 900, deviceScaleFactor: 1, mobile: false });
  assert.equal(await evaluate(`document.getElementById('settingsTrigger').title`), locale === 'zh-CN' ? '设置' : 'Settings');
  assert.equal(await evaluate(`document.getElementById('themeSelect').value`), 'system');
  await screenshot('19-dark-settings');
  await key('Tab', 'Tab', 9);
  assert.equal(await evaluate(`document.activeElement.id`), 'editSearchShortcut', 'Tab reaches the search shortcut editor');
  await key('Tab', 'Tab', 9);
  assert.equal(await evaluate(`document.activeElement.id`), 'aboutOriginal', 'Tab reaches the original project');
  await key('Tab', 'Tab', 9);
  assert.equal(await evaluate(`document.activeElement.id`), 'settingsDone', 'Tab reaches Done');

  await page.fill('#themeSelect', 'light');
  assert.equal(await evaluate(colorScheme), 'light', 'an explicit light choice overrides the system');
  await click('#settingsDone');
  await waitFor(`!document.getElementById('settingsDialog').open && document.activeElement.id === 'settingsTrigger'`, 'Done closes Settings and returns focus');
  await reloadDashboard(1);
  assert.equal(await evaluate(colorScheme), 'light', 'the explicit choice survives reload');
  await openSettings();
  assert.equal(await evaluate(`document.getElementById('themeSelect').value`), 'light');
  await screenshot('22-about-light');
  await systemAppearance('light');
  await page.fill('#themeSelect', 'dark');
  assert.equal(await evaluate(colorScheme), 'dark', 'an explicit dark choice overrides the system');
  await key('Escape', 'Escape', 27);
  await waitFor(`!document.getElementById('settingsDialog').open`, 'Escape closes Settings');
  await click('#shortcutAddBtn');
  await waitFor(`document.getElementById('shortcutDialogOverlay').style.display !== 'none'`, 'the shortcut dialog opens');
  assert.equal(await evaluate(`getComputedStyle(document.querySelector('.shortcut-dialog')).backgroundColor`), 'rgb(40, 35, 31)');
  await screenshot('19-dark-shortcut-dialog');
  await click('#dialogCancel');
  await openSettings();
  await page.fill('#themeSelect', 'system');
  assert.equal(await evaluate(colorScheme), 'light', 'system mode re-enables automatic appearance');
  await click('#settingsDone');
  await checkHeadings('rgb(68, 62, 56)');
  pass('21 section headings use locale-specific typography and theme colors');
  assert.deepEqual(requests.filter(request => !/^(chrome-extension|data):/.test(request)), [], 'changing themes loads nothing from the network');
  pass('19 appearance follows the system, overrides persist, and dashboard and dialogs use the dark palette');

  // 20. Reorder shortcuts by dragging the icon, via the menu and by keyboard.
  const shortcuts = ['mail', 'docs', 'news'].map(id => ({ id, name: id, url: url(id, 'start') }));
  await evaluate(`chrome.storage.local.set({ shortcuts: ${JSON.stringify(shortcuts)} })`);
  await reloadDashboard(1);
  const shortcutOrder = `Array.from(document.querySelectorAll('.shortcut-item'), a => a.dataset.shortcutId).join(',')`;
  const checkOrder = async ids => {
    await waitFor(`${shortcutOrder} === '${ids}'`, 'shortcut order ' + ids);
    assert.deepEqual(await storage('shortcuts'), ids.split(',').map(id => shortcuts.find(s => s.id === id)));
  };
  const iconPoint = id => evaluate(`(() => {
    const r = document.querySelector('[data-shortcut-id="${id}"] .shortcut-favicon').getBoundingClientRect();
    return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
  })()`);
  const mouse = (type, point, button = 'left') => send('Input.dispatchMouseEvent', {
    type, ...point, button, buttons: type === 'mouseReleased' ? 0 : button === 'right' ? 2 : 1, clickCount: 1,
  });
  const dragShortcut = async (from, to, edge, cancel = false) => {
    const start = await iconPoint(from);
    const end = await iconPoint(to);
    await mouse('mousePressed', start);
    await mouse('mouseMoved', { x: start.x, y: start.y + Math.sign(end.y - start.y) * 12 });
    await mouse('mouseMoved', end);
    await mouse('mouseMoved', end);
    await waitFor(`document.querySelector('[data-shortcut-id="${to}"][data-insert="${edge}"]')`, 'insertion marker');
    if (cancel) {
      end.x += 160;
      await mouse('mouseMoved', end);
    }
    await mouse('mouseReleased', end);
    await waitFor(`!document.querySelector('.shortcut-item.dragging, .shortcut-item[data-insert]')`, 'drag cleaned up');
  };
  const shortcutMenu = async id => {
    const point = await iconPoint(id);
    await mouse('mousePressed', point, 'right');
    await mouse('mouseReleased', point, 'right');
    await waitFor(`document.getElementById('shortcutCtxMenu').offsetHeight > 0`, 'shortcut menu opens');
  };
  await checkOrder('mail,docs,news');
  await dragShortcut('mail', 'news', 'after');
  await checkOrder('docs,news,mail');
  await dragShortcut('mail', 'docs', 'before', true);
  await checkOrder('docs,news,mail');
  await dragShortcut('news', 'docs', 'before');
  await checkOrder('news,docs,mail');
  await shortcutMenu('news');
  assert.equal(await evaluate(`document.getElementById('ctxMoveUp').disabled`), true);
  assert.equal(await evaluate(`document.getElementById('ctxMoveDown').textContent`), locale === 'zh-CN' ? '下移' : 'Move down');
  await screenshot('20-shortcut-menu');
  await click('#ctxMoveDown');
  await checkOrder('docs,news,mail');
  await shortcutMenu('mail');
  assert.equal(await evaluate(`document.getElementById('ctxMoveDown').disabled`), true);
  await click('#ctxMoveUp');
  await checkOrder('docs,mail,news');
  assert.equal(await evaluate('document.activeElement.dataset.shortcutId'), 'mail');
  for (const type of ['keyDown', 'keyUp']) {
    await send('Input.dispatchKeyEvent', { type, modifiers: 1, key: 'ArrowDown', code: 'ArrowDown', windowsVirtualKeyCode: 40 });
  }
  await checkOrder('docs,news,mail');
  await reloadDashboard(1);
  await checkOrder('docs,news,mail');
  await shortcutMenu('mail');
  await click('#ctxEdit');
  assert.equal(await evaluate(`document.getElementById('dialogUrl').value`), shortcuts[0].url);
  await click('#dialogCancel');
  await shortcutMenu('news');
  await click('#ctxDelete');
  await checkOrder('docs,mail');
  pass('20 shortcut drag, cancellation, menu, keyboard, persistence and edit/delete targets');

  // Read an old backup, then intercept the download in this disposable profile.
  const legacyBackup = JSON.stringify({ version: 3, shortcuts });
  await evaluate(`importConfig(new File([${JSON.stringify(legacyBackup)}], 'tab-out.config'))`);
  await checkOrder('mail,docs,news');
  const exported = await evaluate(`(async () => {
    let download;
    document.addEventListener('click', event => {
      event.preventDefault();
      download = event.target;
    }, { once: true, capture: true });
    await exportConfig();
    const backup = await (await fetch(download.href)).json();
    return { name: download.download, version: backup.version, shortcuts: backup.shortcuts };
  })()`);
  assert.deepEqual(exported, { name: 'tabode.config', version: 3, shortcuts });
  assert.match(await evaluate(`document.getElementById('shortcutExportBtn').title`), /tabode\.config/);
  pass('23 Tabode keeps the Chrome identity, imports tab-out.config and exports tabode.config');

  // 17. The browser search shortcut reuses the dashboard, with focus in the search box.
  // Chrome cannot press a command for a test, so call the same handler.
  const targets = async () => (await fetch(`${origin}/json/list`)).json();
  let worker = null;
  for (let attempt = 0; attempt < 50 && !worker; attempt++) {
    worker = (await targets()).find(target => target.type === 'service_worker' && target.url === `chrome-extension://${extensionId}/background.js`);
    // A tab event wakes a service worker that went idle.
    if (!worker) { await evaluate(`chrome.tabs.create({ url: 'about:blank', active: false }).then(tab => chrome.tabs.remove(tab.id))`); await pause(100); }
  }
  assert.ok(worker, 'the service worker is running');
  const background = await attachTarget(worker.webSocketDebuggerUrl);
  const searchFocused = `document.querySelector('#searchOverlay:not([hidden])') && document.activeElement?.id === 'searchInput'`;
  const tabGone = id => `chrome.tabs.get(${id}).then(() => false, () => true)`;
  try {
    const dashboard = await evaluate('chrome.tabs.getCurrent()');
    const start = await evaluate('performance.timeOrigin');
    const web = await evaluate(`chrome.tabs.query({ windowId: ${dashboard.windowId} }).then(tabs => tabs.find(tab => tab.url.startsWith('http://')))`);
    assert.ok(web, 'a web tab in the dashboard window');
    await evaluate(`chrome.tabs.update(${web.id}, { active: true })`);
    const tabCount = await evaluate('chrome.tabs.query({}).then(tabs => tabs.length)');
    await background.evaluate(`openSearchFromShortcut(${JSON.stringify(web)})`);
    await waitFor(searchFocused, 'search open on the existing dashboard');
    await waitFor(`document.querySelectorAll('#openTabsMissions .mission-card').length > 0`, 'dashboard rendered behind search');
    assert.equal(await evaluate(searchFocused), true, 'rendering the dashboard keeps search focused');
    assert.equal(await evaluate('location.search'), '', 'reloading does not reopen search');
    assert.equal(await evaluate('chrome.tabs.getCurrent().then(tab => tab.active)'), true, 'the existing dashboard is active');
    assert.equal(await evaluate('chrome.tabs.query({}).then(tabs => tabs.length)'), tabCount, 'search creates no extra tab');
    assert.equal(await evaluate('performance.timeOrigin'), start, 'returning from a web page preserves the document');
    await send('Page.bringToFront');
    await typeQuery('quokka');
    await background.evaluate(`openSearchFromShortcut(${JSON.stringify(dashboard)})`);
    assert.equal(await evaluate('performance.timeOrigin'), start, 'repeating the shortcut does not navigate');
    assert.equal(await evaluate('document.getElementById("searchInput").value'), 'quokka', 'repeated shortcut preserves the query');
    await key('Escape', 'Escape', 27);
    await waitFor('document.querySelector("#searchOverlay").hidden');
    await background.evaluate(`openSearchFromShortcut(${JSON.stringify(dashboard)})`);
    await waitFor(searchFocused);
    assert.equal(await evaluate('performance.timeOrigin'), start, 'opening from the active home preserves the document');
    pass('17 browser shortcut opens and refocuses search without reloading the existing Tabode tab');

    // 18. New Tab reuses the page in the same window and across windows.
    await page.fill('#searchInput', 'quokka');
    await evaluate(`chrome.tabs.update(${web.id}, { active: true })`);
    await waitFor(`chrome.windows.getLastFocused().then(w => w.focused && w.id === ${dashboard.windowId})`, 'manual New Tab starts in the foreground');
    const duplicate = await evaluate(`chrome.tabs.create({ windowId: ${dashboard.windowId} }).then(tab => tab.id)`);
    await waitFor(tabGone(duplicate), 'the extra New Tab in the same window is gone');
    assert.equal(await evaluate('chrome.tabs.getCurrent().then(tab => tab.active)'), true);
    assert.equal(await evaluate(`document.getElementById('searchInput').value`), 'quokka', 'reusing the dashboard does not reload it');

    // Headless Chrome can report both windows focused at once. Observe the
    // actual request to focus the dashboard's window as well as its active tab.
    await background.evaluate(`(() => {
      const updateWindow = chrome.windows.update.bind(chrome.windows);
      globalThis.focusRequests = [];
      chrome.windows.update = (id, changes) => {
        if (changes.focused) focusRequests.push(id);
        return updateWindow(id, changes);
      };
    })()`);
    const taskWindow = await evaluate(`chrome.windows.create({ url: 'about:blank', focused: true })`);
    const otherWindow = await evaluate(`chrome.windows.create({ url: ${JSON.stringify(url('second-window', 'keep'))}, focused: true })`);
    const otherTabId = otherWindow.tabs[0].id;
    await waitFor(`chrome.windows.getLastFocused().then(w => w.focused && w.id === ${otherWindow.id})`, 'the task window is in the background');
    const taskTab = await evaluate(`chrome.tabs.create({ windowId: ${taskWindow.id}, active: true })`);
    const taskIntact = `chrome.tabs.get(${taskTab.id}).then(t => t.active && t.status === 'complete' && t.url === 'chrome://newtab/')`;
    await waitFor(taskIntact, 'a selected background New Tab loads');
    await background.evaluate('homeOperations');
    assert.deepEqual(await background.evaluate('focusRequests'), [], 'the background tab does not request focus');
    assert.ok(await evaluate(taskIntact), 'the task tab is neither closed nor overwritten');
    await evaluate('renderOpenTabs()');
    assert.equal(await evaluate(`getComputedStyle(document.getElementById('tabOutDupeBanner')).display`), 'none');

    const extras = await evaluate(`Promise.all(Array.from({ length: 3 }, () => chrome.tabs.create({ windowId: ${otherWindow.id} }))).then(tabs => tabs.map(tab => tab.id))`);
    await waitFor(`Promise.all([${extras.map(tabGone).join(',')}]).then(results => results.every(Boolean))`, 'all extra New Tabs in the other window are gone');
    assert.ok(await background.evaluate(`focusRequests.includes(${dashboard.windowId})`), 'the dashboard window is brought to the front');
    assert.equal(await evaluate('chrome.tabs.getCurrent().then(tab => tab.active)'), true, 'the dashboard remains active');
    assert.equal(await evaluate(`chrome.tabs.get(${otherTabId}).then(tab => tab.windowId)`), otherWindow.id, 'the ordinary tab stays open');
    assert.ok(await evaluate(taskIntact), 'manual reuse also leaves the background task alone');
    await evaluate(`chrome.windows.remove(${taskWindow.id})`);
    pass('24 selected background New Tabs do not steal focus or participate in duplicate cleanup');

    const emptyWindow = await evaluate('chrome.windows.create({ focused: true })');
    await waitFor(`chrome.tabs.query({ windowId: ${emptyWindow.id} }).then(tabs => tabs.length === 1 && tabs[0].url === 'about:blank')`, 'a new window stays open with a blank tab');

    await background.evaluate(`chrome.tabs.remove(${dashboard.id})`);
    await background.evaluate(`chrome.windows.update(${otherWindow.id}, { focused: true })`);
    const fresh = await background.evaluate(`chrome.tabs.create({ windowId: ${otherWindow.id} })`);
    await background.waitFor(`chrome.tabs.get(${fresh.id}).then(tab => tab.status === 'complete' && tab.url === 'chrome://newtab/')`, 'a new dashboard can open after the previous one closes');
    const current = await background.evaluate(`chrome.tabs.get(${fresh.id})`);
    const freshTarget = (await targets()).find(target => target.type === 'page' && target.url === 'chrome://newtab/');
    assert.ok(freshTarget, 'the new dashboard opened');
    const freshPage = await attachTarget(freshTarget.webSocketDebuggerUrl);
    try {
      const native = await freshPage.evaluate('({start:performance.timeOrigin, focused:document.hasFocus()})');
      await background.evaluate(`openSearchFromShortcut(${JSON.stringify(current)})`);
      // With the omnibox selected, activeElement alone is a false positive.
      await freshPage.waitFor(`document.hasFocus() && ${searchFocused}`, 'the new tab has keyboard focus in Search');
      assert.equal(await freshPage.evaluate('chrome.tabs.getCurrent().then(tab => tab.id)'), fresh.id, 'search stays in the same tab');
      const searchStart = await freshPage.evaluate('performance.timeOrigin');
      if (native.focused) assert.equal(searchStart, native.start, 'a focused new tab keeps the document');
      await freshPage.send('Input.insertText', { text: 'folders/notes' });
      const active = await background.evaluate(`chrome.tabs.get(${fresh.id})`);
      await background.evaluate(`openSearchFromShortcut(${JSON.stringify(active)})`);
      assert.equal(await freshPage.evaluate('performance.timeOrigin'), searchStart);
      assert.equal(await freshPage.evaluate('document.activeElement.value'), 'folders/notes');
      pass('40 new tab accepts typing, including slash, and repeated commands preserve input');
    } finally {
      freshPage.close();
    }
    pass('18 New Tab reuses Tabode across windows and can reopen it after it closes');
  } finally {
    background.close();
  }

  process.stdout.write(`PASS home guard [${locale}]\n`);
} finally {
  page.close();
  server.close();
  // Chrome can leave speculative connections open after the last fixture tab closes.
  server.closeAllConnections();
}
