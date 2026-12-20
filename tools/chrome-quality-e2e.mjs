// A real browser profile with disposable forms. Never use personal tab data.
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { attachTarget, connectPage } from './chrome-test-client.mjs';

const { TAB_OUT_CDP_ORIGIN: origin, TAB_OUT_EXTENSION_ID: id, TAB_OUT_TEST_LOCALE: locale } = process.env;
const server = createServer((req, res) => {
  res.writeHead(200, { 'content-type': 'text/html; charset=utf-8' });
  res.end('<title>Project notes · Chapter 12 · A practical guide to careful editing</title><textarea></textarea>');
});
await new Promise(done => server.listen(0, '127.0.0.1', done));
const base = `http://work.localhost:${server.address().port}`;
const dashboard = await connectPage(origin, `chrome-extension://${id}/index.html`);
const { evaluate, waitFor, click, screenshot, send } = dashboard;
const pause = ms => new Promise(resolve => setTimeout(resolve, ms));
const key = async (key, code, windowsVirtualKeyCode) => {
  for (const type of ['keyDown', 'keyUp']) await send('Input.dispatchKeyEvent', { type, key, code, windowsVirtualKeyCode });
};
const hover = async selector => {
  const { x, y } = await evaluate(`(() => {
    const el = document.querySelector('${selector}');
    el.scrollIntoView({block:'center'});
    const rect = el.getBoundingClientRect();
    return { x:rect.left + rect.width/2, y:rect.top + rect.height/2 };
  })()`);
  await send('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y });
  await pause(100);
  return { x, y };
};
const press = async (point, count) => {
  for (const type of ['mousePressed', 'mouseReleased']) {
    await send('Input.dispatchMouseEvent', { ...point, type, button: 'left', clickCount: count });
  }
};
const count = n => waitFor(`chrome.tabs.query({}).then(tabs => tabs.filter(t => t.url === '${base}/draft').length === ${n})`);
const copies = () => evaluate(`chrome.tabs.query({}).then(tabs => tabs.filter(t => t.url === '${base}/draft'))`);
const get = key => evaluate(`chrome.storage.local.get('${key}').then(s => s.${key} || [])`);
const chip = `.page-chip[data-tab-url="${base}/draft"]`;
const form = async value => {
  const targets = await (await fetch(origin + '/json/list')).json();
  const target = targets.find(t => t.url === base + '/draft');
  const tab = await attachTarget(target.webSocketDebuggerUrl);
  await tab.waitFor('document.querySelector("textarea")');
  await tab.evaluate(`document.querySelector("textarea").value = "${value}"`);
  return tab;
};
const pick = async (action = 'close') => {
  await waitFor(`document.querySelector('${chip} .chip-dupe-badge') && !actionInProgress`);
  await hover(chip);
  await click(chip + ' .chip-' + action);
  await waitFor('document.querySelector("#copyDialog").open && !actionInProgress');
};
const pass = label => console.log(`PASS ${label} [${locale}]`);
const groups = ['Alpha', 'Beta'].map((name, n) => ({
  id: name, name: 'Research', savedAt: '2026-01-01T10:0' + n + ':00Z',
  tabs: [1, 2, 3].map(i => ({ url: base + '/' + name + i, title: name + ' ' + i })),
}));
const links = async () => (await get('collectedGroupsV3')).find(g => g.id === 'Alpha')?.tabs;
const group = '#tabGroupsList .tab-group-card[data-group-id="Alpha"]';
const ready = () => waitFor('!actionInProgress && !document.querySelector(".closing")');
let first, second;
try {
  await waitFor('document.querySelector(".first-visit")');
  await screenshot('initial');
  assert.ok(await evaluate('document.getElementById("aboutPrivacy").textContent.length > 20'));
  const a = await evaluate(`chrome.tabs.create({url:'${base}/draft',active:false})`);
  await count(1);
  first = await form('old price');
  await evaluate(`chrome.windows.create({url:['${base}/draft','${base}/other'],focused:false})`);
  await count(2);
  const b = (await copies()).find(t => t.id !== a.id);
  const targets = await (await fetch(origin + '/json/list')).json();
  for (const target of targets.filter(t => t.url === base + '/draft')) {
    const tab = await attachTarget(target.webSocketDebuggerUrl);
    await tab.waitFor('document.querySelector("textarea")');
    if (await tab.evaluate('document.querySelector("textarea").value')) { tab.close(); continue; }
    second = tab;
    await tab.evaluate('document.querySelector("textarea").value = "new price"');
  }
  await pick();
  assert.equal(await evaluate('document.activeElement.dataset.pick'), 'cancel');
  const row = tab => `#copyDialog [data-id="${tab.id}"]`;
  await screenshot('duplicate-close');
  await click(row(b) + ' [data-pick="view"]');
  await waitFor(`chrome.tabs.get(${b.id}).then(t => t.active)`);
  await send('Page.bringToFront');
  await ready();
  assert.ok(await evaluate(`document.querySelector('${row(b)}').classList.contains('viewed')`));
  await click(row(a) + ' [data-pick="one"]');
  await count(1);
  await ready();
  assert.equal((await copies())[0].id, b.id);
  assert.equal(await second.evaluate('document.querySelector("textarea").value'), 'new price');
  await click('#toastAction');
  await count(2);
  pass('31 cross-window close preserves the other draft and tab id, view marks the exact copy');
  await pick('save');
  await screenshot('duplicate-save');
  await key('Escape', 'Escape', 27);
  assert.equal((await get('deferred')).length, 0);
  await pick('save');
  const recreated = (await copies()).find(t => t.id !== b.id);
  await click(row(recreated) + ' [data-pick="one"]');
  await count(1);
  await ready();
  assert.equal((await get('deferred')).length, 1);
  assert.equal(await second.evaluate('document.querySelector("textarea").value'), 'new price');
  await click('#toastAction');
  await count(2);
  await ready();
  assert.equal((await get('deferred')).length, 0);
  await pick();
  await evaluate(`chrome.tabs.update(${b.id},{pinned:true})`);
  await waitFor(`!document.querySelector('${row(b)} [data-pick="one"]') && document.querySelector('#copyDialog [role=status]')`);
  assert.equal(await evaluate('!!document.querySelector("#copyDialog [data-pick=all]")'), false);
  await click('#copyDialog [data-pick=cancel]');
  await evaluate(`chrome.tabs.update(${b.id},{pinned:false})`);
  await pause(450);
  await pick('save');
  await click('#copyDialog [data-pick=all]');
  await count(0);
  await ready();
  assert.equal((await get('deferred')).length, 1);
  await click('#toastAction');
  await count(2);
  await ready();
  pass('32 save one, cancel, pin during choice, save all once and reopen');
  // Move both copies into the dashboard window. Preserve a real draft while
  // exercising each action, then navigate away while the picker is still open.
  for (const copy of await copies()) {
    if (copy.windowId !== a.windowId) await evaluate(`chrome.tabs.move(${copy.id}, {windowId:${a.windowId},index:-1})`);
  }
  const [check, other] = await copies();
  assert.equal(check.windowId, a.windowId);
  assert.equal(other.windowId, a.windowId);
  await evaluate(`chrome.tabs.update(${other.id}, {url:'${base}/elsewhere'})`);
  await count(1);
  const survivor = await form('same window draft');
  try {
    await evaluate(`chrome.tabs.update(${other.id}, {url:'${base}/draft'})`);
    await count(2);
    for (const action of ['close', 'save']) {
      await pick(action);
      const remove = (await copies()).find(t => t.id !== check.id);
      await click(row(remove) + ' [data-pick="one"]');
      await count(1);
      await ready();
      assert.equal((await copies())[0].id, check.id);
      assert.equal(await survivor.evaluate('document.querySelector("textarea").value'), 'same window draft');
      await click('#toastAction');
      await count(2);
      await ready();
    }
    await pick();
    const changed = (await copies()).find(t => t.id !== check.id);
    await evaluate(`chrome.tabs.update(${changed.id}, {url:'${base}/elsewhere'})`);
    await waitFor(`!document.querySelector('${row(changed)}') && document.querySelector('#copyDialog [role=status]')`);
    await click('#copyDialog [data-pick=cancel]');
    assert.equal(await survivor.evaluate('document.querySelector("textarea").value'), 'same window draft');
    await evaluate(`chrome.tabs.update(${changed.id}, {url:'${base}/draft'})`);
    await count(2);
  } finally { survivor.close(); }
  pass('39 same-window draft survives close and save, navigating a copy invalidates the choice');
  await evaluate(`chrome.storage.local.set({collectedGroupsV3:${JSON.stringify(groups)}})`);
  await send('Page.reload');
  await waitFor(`document.querySelector('${group} .tab-group-date')?.textContent.includes('Alpha 1')`);
  await click(group + ' .tab-group-header');
  const del = group + ' [data-action="remove-group-tab"]';
  const point = await hover(del);
  await press(point, 1);
  await pause(245);
  await press(point, 2);
  await ready();
  assert.deepEqual(await links(), groups[0].tabs.slice(1));
  await click('#deleteUndo');
  await ready();
  assert.deepEqual(await links(), groups[0].tabs);
  await hover(group);
  await click(group + ' [data-action="delete-group"]');
  await ready();
  assert.equal(await links(), undefined);
  await pick();
  await click('#copyDialog [data-pick=all]');
  await count(0);
  await ready();
  await screenshot('independent-undo');
  await click('#deleteUndo');
  await ready();
  assert.deepEqual(await links(), groups[0].tabs);
  await count(0);
  await click('#toastAction');
  await count(2);
  await ready();
  await send('Page.reload');
  await waitFor(`document.querySelector('${group}')`);
  assert.deepEqual(await links(), groups[0].tabs);
  pass('33 real double click, exact row undo, group undo after close, independent reopen, persistence');
  await evaluate(`Promise.all(Array.from({length:11},(_,i)=>chrome.tabs.create({url:'${base.replace('work.', 'kb.')}/page'+i,active:false})))`);
  await waitFor('document.querySelector(".page-chip-overflow")?.innerText.includes("3")');
  await pause(400);
  await send('Page.bringToFront');
  await evaluate(`document.querySelectorAll('[data-domain-id=domain-kb-localhost].mission-card .page-chip')[7].focus()`);
  for (const action of ['defer-single-tab', 'close-single-tab', 'expand-chips']) {
    await key('Tab', 'Tab', 9);
    assert.equal(await evaluate('document.activeElement.dataset.action'), action);
  }
  await key(' ', 'Space', 32);
  await waitFor('document.activeElement.closest(".page-chips-overflow")');
  assert.equal(await evaluate('document.activeElement.dataset.action'), 'focus-tab');
  pass('34 keyboard can expand and continue from the ninth title');
  // The selected result must show the entire title even with the action visible.
  for (const width of [360, 420]) {
    await send('Emulation.setDeviceMetricsOverride', { width, height: 720, deviceScaleFactor: 1, mobile: false });
    await click('#searchTrigger');
    await dashboard.fill('#searchInput', 'Project');
    await waitFor('document.querySelector(".search-row.is-selected .search-title")');
    assert.ok(await evaluate(`(() => {
      const title = document.querySelector('.search-row.is-selected .search-title');
      return title.scrollWidth <= title.clientWidth && document.documentElement.scrollWidth <= innerWidth;
    })()`), 'search fits ' + width);
    await screenshot('search-' + width);
    await key('Escape', 'Escape', 27);
  }
  await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });
  pass('35 narrow results reveal the selected title');
  const singleUrl = base + '/one';
  const singleChip = `.page-chip[data-tab-url="${singleUrl}"]`;
  const single = await evaluate(`chrome.tabs.create({url:'${singleUrl}',active:false})`);
  await waitFor(`document.querySelector('${singleChip}')`);
  await hover(singleChip);
  await hover(singleChip + ' .chip-save');
  await screenshot('save-action');
  await evaluate(`window.realSave = saveTabForLater; saveTabForLater = async () => { throw Error('test failure'); }`);
  await click(singleChip + ' .chip-save');
  await ready();
  assert.equal((await evaluate(`chrome.tabs.get(${single.id})`)).url, singleUrl);
  assert.equal((await get('deferred')).length, 0);
  await evaluate('saveTabForLater = window.realSave');
  await pause(450);
  await hover(singleChip);
  await click(singleChip + ' .chip-save');
  await waitFor(`chrome.storage.local.get('deferred').then(s => s.deferred?.length === 1)`);
  await ready();
  assert.equal(await evaluate(`chrome.tabs.query({}).then(ts=>ts.some(t=>t.id===${single.id}))`), false);
  assert.equal(await evaluate('document.getElementById("copyDialog").open'), false);
  await click('#toastAction');
  await ready();
  assert.equal((await get('deferred')).length, 0);
  pass('36 one-click save & close, no close on failed save, undo removes only the new entry');
  const protectedUrl = base + '/protected';
  const guarded = await evaluate(`chrome.tabs.create({url:'${protectedUrl}',active:false})`);
  const protectedChip = `.page-chip[data-tab-url="${protectedUrl}"]`;
  await waitFor(`document.querySelector('${protectedChip}')`);
  const guardTarget = (await (await fetch(origin + '/json/list')).json()).find(t => t.url === protectedUrl);
  const guard = await attachTarget(guardTarget.webSocketDebuggerUrl);
  let allowExit = false;
  try {
    await guard.send('Page.enable');
    let cancelled = false;
    guard.on('Page.javascriptDialogOpening', async ({ type }) => {
      if (type === 'beforeunload' && !allowExit) cancelled = true;
      if (allowExit) await pause(2200);
      await guard.send('Page.handleJavaScriptDialog', { accept: allowExit }).catch(() => {});
    });
    await guard.send('Page.bringToFront');
    await guard.evaluate('window.onbeforeunload = e => { e.preventDefault(); e.returnValue = "stay"; }; document.querySelector("textarea").focus()');
    await guard.send('Input.dispatchKeyEvent', { type: 'keyDown', key: 'a', code: 'KeyA', text: 'a' });
    await guard.send('Input.dispatchKeyEvent', { type: 'keyUp', key: 'a', code: 'KeyA' });
    await send('Page.bringToFront');
    await pause(350);
    await hover(protectedChip);
    await click(protectedChip + ' .chip-close');
    await ready();
    assert.equal(cancelled, true);
    assert.equal((await evaluate(`chrome.tabs.get(${guarded.id})`)).url, protectedUrl);
    assert.equal(await evaluate('!!document.querySelector("#toast.visible.has-action")'), false);
    assert.ok(await evaluate(`!!document.querySelector('${protectedChip}')`));
    pass('37 cancelling beforeunload leaves the page open and does not report a close');
    allowExit = true;
    await send('Page.bringToFront');
    await hover(protectedChip);
    await click(protectedChip + ' .chip-save');
    await waitFor(`chrome.tabs.query({}).then(tabs => !tabs.some(t => t.id === ${guarded.id}))`, 'accepted delayed exit');
    await waitFor('document.querySelector("#toast.visible.has-action")', 'reopen after delayed exit', 3500);
    await click('#toastAction');
    await ready();
    assert.equal(await evaluate(`chrome.tabs.query({}).then(tabs => tabs.filter(t => t.url === '${protectedUrl}').length)`), 1);
    assert.equal((await get('deferred')).length, 0);
    pass('38 confirming a slow exit still allows reopening the page and undoing its save');
  } finally {
    if (!allowExit) await guard.evaluate('window.onbeforeunload = null').catch(() => {});
    guard.close();
  }
} catch (error) {
  await screenshot('failure');
  throw error;
} finally {
  first?.close();
  second?.close();
  dashboard.close();
  server.close();
  server.closeAllConnections();
}
