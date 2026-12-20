'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { runInNewContext } = require('node:vm');
const { setImmediate } = require('node:timers/promises');

const worker = readFileSync(require.resolve('../../extension/background.js'), 'utf8');
const newTab = 'chrome://newtab/';
const getURL = path => 'chrome-extension://tabode/' + path;
const home = getURL('index.html');
const search = home + '?search';
const web = 'https://example.test/';

// A window keeps its selected tab even when another app has focus. Send real
// worker events and record only changes requested by the extension.
function browser() {
  const tabs = new Map();
  const session = {};
  const events = [];
  const writes = [];
  const messages = [];
  let onSearch = tabId => ({ tabId });
  const warnings = [];
  let focused, lastFocused, alsoFocused;
  const windowInfo = id => ({ id, focused: id === focused || id === alsoFocused, type: 'normal', state: 'normal' });
  const inWindow = id => [...tabs.values()].filter(tab => tab.windowId === id);

  function event() {
    const listeners = [];
    events.push(listeners);
    return {
      addListener(fn) { listeners.push(fn); },
      emit(...args) { for (const fn of listeners) fn(...args); },
    };
  }

  function focus(id, other) {
    focused = id;
    alsoFocused = other;
    if (id != null) lastFocused = id;
    chrome.windows.onFocusChanged.emit(id ?? -1);
  }

  function select(tab) {
    for (const item of inWindow(tab.windowId)) item.active = item.id === tab.id;
    chrome.tabs.onActivated.emit({ tabId: tab.id, windowId: tab.windowId });
  }

  // The page also registers when the search shortcut loads index.html?search.
  function loaded(tab) {
    const url = tab.url === newTab ? home : tab.url;
    if (url === home || url === search) {
      chrome.runtime.onMessage.emit({ type: 'tab-out-home-ready' }, { frameId: 0, url, tab: { ...tab } });
    }
  }

  function open(id, windowId, url = newTab) {
    const tab = {
      id, windowId, url, index: inWindow(windowId).length, active: true,
      incognito: false, pinned: false, status: 'complete',
    };
    tabs.set(id, tab);
    chrome.tabs.onCreated.emit({ ...tab });
    select(tab);
    loaded(tab);
    return { ...tab };
  }

  const chrome = {
    action: { setBadgeText() {}, setBadgeBackgroundColor() {} },
    commands: { onCommand: event() },
    storage: { session: {
      async get(keys) {
        const names = keys == null ? Object.keys(session) : [keys].flat();
        return structuredClone(Object.fromEntries(names.filter(key => key in session).map(key => [key, session[key]])));
      },
      async set(items) { Object.assign(session, structuredClone(items)); },
      async remove(keys) { for (const key of [keys].flat()) delete session[key]; },
    } },
    runtime: {
      onInstalled: event(), onStartup: event(), onMessage: event(),
      getURL,
      async sendMessage({ type, tabId }) {
        messages.push([type, tabId]);
        return onSearch(tabId);
      },
      async getContexts() {
        return [...tabs.values()].filter(tab => [newTab, home, search].includes(tab.url))
          .map(tab => ({ tabId: tab.id, windowId: tab.windowId, documentUrl: tab.url === newTab ? home : tab.url }));
      },
    },
    windows: {
      WINDOW_ID_NONE: -1, onFocusChanged: event(),
      async get(id) { return windowInfo(id); },
      async getLastFocused() { return windowInfo(lastFocused); },
      async getAll() { return [...new Set([...tabs.values()].map(tab => tab.windowId))].map(windowInfo); },
      async update(id, changes) {
        writes.push(['windows.update', id, { ...changes }]);
        if (changes.focused && id !== focused) focus(id);
        return windowInfo(id);
      },
    },
    tabs: {
      onCreated: event(), onRemoved: event(), onUpdated: event(), onActivated: event(),
      async get(id) {
        if (!tabs.has(id)) throw new Error(`No tab with id: ${id}`);
        return { ...tabs.get(id) };
      },
      async query({ windowId, active }) {
        const matches = windowId == null ? [...tabs.values()] : inWindow(windowId);
        return matches.filter(tab => active == null || tab.active === active).map(tab => ({ ...tab }));
      },
      async update(id, changes) {
        writes.push(['tabs.update', id, { ...changes }]);
        const tab = tabs.get(id);
        if (changes.active && !tab.active) select(tab);
        Object.assign(tab, changes);
        if (changes.url) {
          chrome.tabs.onUpdated.emit(id, { url: changes.url }, { ...tab });
          loaded(tab);
        }
        return { ...tab };
      },
      async remove(id) {
        writes.push(['tabs.remove', id]);
        const tab = tabs.get(id);
        tabs.delete(id);
        const remaining = inWindow(tab.windowId);
        if (tab.active && remaining.length) select(remaining[0]);
        chrome.tabs.onRemoved.emit(id, { windowId: tab.windowId, isWindowClosing: !remaining.length });
      },
      async create(options) {
        writes.push(['tabs.create', { ...options }]);
        return open(100 + tabs.size, options.windowId ?? lastFocused, options.url);
      },
    },
  };
  function restart() {
    // Suspension discards the worker and its listeners, but leaves tabs and session storage intact.
    for (const listeners of events) listeners.length = 0;
    runInNewContext(worker, { chrome, console: { warn: (...args) => warnings.push(args) } });
  }
  restart();
  return {
    focus, open, restart, writes, inWindow, messages,
    respond(fn) { onSearch = fn; },
    get focused() { return focused; },
    tab: id => tabs.get(id),
    search(id) { chrome.commands.onCommand.emit('open-search', { ...tabs.get(id) }); },
    navigate(id) {
      const tab = tabs.get(id);
      tab.pendingUrl = web;
      chrome.tabs.onUpdated.emit(id, { status: 'loading' }, { ...tab });
    },
    async settle() {
      // The fake APIs resolve immediately. Drain all queued promise callbacks.
      await setImmediate();
      assert.deepEqual(warnings, []);
    },
  };
}

async function withHome({ active = false } = {}) {
  const b = browser();
  b.focus(1);
  b.open(11, 1);
  await b.settle();
  if (!active) {
    b.open(12, 1, web);
    await b.settle();
  }
  return b;
}

for (const hidden of [true, false]) {
  for (const active of [true, false]) {
    const state = `${hidden ? 'hidden' : 'visible'} app with ${active ? 'home' : 'a web page'} selected`;
    test(`an unfocused New Tab makes no changes in a ${state}`, async () => {
      const b = await withHome({ active });
      if (hidden) b.focus(null);
      b.open(21, 2);
      await b.settle();
      assert.deepEqual(b.writes, []);
      assert.equal(b.tab(active ? 11 : 12).active, true);
      assert.equal(b.tab(21).url, newTab);
    });
  }
}

test('when two windows report focus, a New Tab outside the last focused one stays untouched', async () => {
  const b = await withHome();
  b.focus(1, 2);
  b.open(21, 2);
  await b.settle();
  assert.deepEqual(b.writes, []);
});

test('without a previous home, a background task stays untouched even when the user invokes search', async () => {
  const b = browser();
  b.focus(1);
  b.open(11, 1, web);
  b.focus(null);
  b.open(21, 2);
  await b.settle();
  assert.deepEqual(b.writes, []);

  b.focus(1);
  b.search(11);
  await b.settle();
  assert.equal(b.focused, 1);
  assert.equal(b.tab(21).url, newTab);
  assert.ok(b.inWindow(1).some(tab => tab.url === search && tab.active));
});

test('a manual New Tab still reuses the home in another window after the worker restarts', async () => {
  const b = await withHome();
  b.restart();
  b.focus(2);
  b.open(21, 2, web);
  b.open(22, 2);
  await b.settle();
  assert.equal(b.focused, 1);
  assert.equal(b.tab(11).active, true);
  assert.deepEqual(b.inWindow(2).map(tab => tab.id), [21]);
});

test('a focused new window still switches to the existing home and keeps a blank tab', async () => {
  const b = await withHome();
  b.focus(2);
  b.open(21, 2);
  await b.settle();
  assert.equal(b.tab(11).active, true);
  assert.equal(b.focused, 1);
  assert.equal(b.tab(21).url, 'about:blank');
});

test('a background New Tab reuses home only when its window gains focus', async () => {
  const b = await withHome();
  b.open(21, 2);
  await b.settle();
  assert.deepEqual(b.writes, []);

  b.focus(2);
  await b.settle();
  assert.equal(b.focused, 1);
  assert.equal(b.tab(11).active, true);
  assert.equal(b.tab(21).url, 'about:blank');
});

test('focusing a task after it navigated away or selected a web tab leaves it alone', async () => {
  const b = await withHome();
  b.open(21, 2);
  b.open(31, 3);
  await b.settle();
  b.navigate(21);
  b.open(32, 3, web);
  await b.settle();

  for (const id of [2, 3]) {
    b.focus(id);
    await b.settle();
    assert.equal(b.focused, id);
    assert.deepEqual(b.writes, []);
  }
});

test('a burst of manual New Tabs and search reuse home without touching concurrent task windows', async () => {
  const b = await withHome();
  b.focus(2);
  b.open(21, 2, web);
  b.open(31, 3);
  b.open(22, 2);
  b.open(23, 2);
  b.open(41, 4, web);
  b.open(42, 4);
  b.open(24, 2);
  await b.settle();
  assert.deepEqual(b.inWindow(2).map(tab => tab.id), [21]);
  assert.equal(b.tab(11).active, true);
  assert.equal(b.tab(11).url, newTab);

  b.focus(2);
  b.search(21);
  await b.settle();
  assert.equal(b.focused, 1);
  assert.equal(b.tab(11).url, newTab);
  assert.deepEqual(b.messages, [['tabode-open-search', 11]]);
  assert.deepEqual(b.writes.filter(([, id]) => [3, 4, 31, 42].includes(id)), []);
  assert.equal(b.tab(31).url, newTab);
  assert.equal(b.tab(42).url, newTab);
});

test('a manual New Tab in the home window reactivates home and closes the duplicate', async () => {
  const b = await withHome();
  b.open(13, 1);
  await b.settle();
  assert.equal(b.tab(13), undefined);
  assert.equal(b.tab(11).active, true);
});

test('a pending navigation survives a stale ready event', async () => {
  const b = await withHome();
  b.open(13, 1);
  b.navigate(13);
  await b.settle();
  assert.deepEqual(b.writes, []);
  assert.equal(b.tab(13).pendingUrl, web);
});

test('repeated search on an active home only sends messages, even after worker restart', async () => {
  const b = await withHome({ active: true });
  b.restart();
  b.search(11);
  b.search(11);
  await b.settle();
  assert.deepEqual(b.messages, [['tabode-open-search', 11], ['tabode-open-search', 11]]);
  assert.deepEqual(b.writes, []);
});

test('search from a web page activates a warm home without navigation or window refocus', async () => {
  const b = await withHome();
  b.search(12);
  await b.settle();
  assert.deepEqual(b.writes, [['tabs.update', 11, { active: true }]]);
  assert.deepEqual(b.messages, [['tabode-open-search', 11]]);
});

test('an unavailable dashboard is loaded on demand, unless already navigating away', async () => {
  for (const leaving of [false, true]) {
    const b = await withHome({ active: true });
    b.respond(id => {
      if (leaving) b.navigate(id);
      throw new Error('Receiving end does not exist');
    });
    b.search(11);
    await b.settle();
    assert.deepEqual(b.writes, leaving ? [] : [['tabs.update', 11, { url: search }]]);
  }
});
