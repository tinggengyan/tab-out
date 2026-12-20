/**
 * background.js — Service Worker for the Badge, Tabode Home and Search
 *
 * Chrome's "always-on" background script for Tabode.
 * It keeps the toolbar badge up to date, reuses the Tabode page across windows,
 * and answers the search shortcut.
 *
 * Since we no longer have a server, we query chrome.tabs directly.
 * The badge counts real web tabs (skipping chrome:// and extension pages).
 *
 * Color coding gives a quick at-a-glance health signal:
 *   Green  (#3d7a4a) → 1–10 tabs  (focused, manageable)
 *   Amber  (#b8892e) → 11–20 tabs (getting busy)
 *   Red    (#b35a5a) → 21+ tabs   (time to cull!)
 */

// ─── Badge updater ────────────────────────────────────────────────────────────

/**
 * updateBadge()
 *
 * Counts open real-web tabs and updates the extension's toolbar badge.
 * "Real" tabs = not chrome://, not extension pages, not about:blank.
 */
async function updateBadge() {
  try {
    const tabs = await chrome.tabs.query({});

    // Only count actual web pages — skip browser internals and extension pages
    const count = tabs.filter(t => {
      const url = t.url || '';
      return (
        !url.startsWith('chrome://') &&
        !url.startsWith('chrome-extension://') &&
        !url.startsWith('about:') &&
        !url.startsWith('edge://') &&
        !url.startsWith('brave://')
      );
    }).length;

    // Don't show "0" — an empty badge is cleaner
    await chrome.action.setBadgeText({ text: count > 0 ? String(count) : '' });

    if (count === 0) return;

    // Pick badge color based on workload level
    let color;
    if (count <= 10) {
      color = '#3d7a4a'; // Green — you're in control
    } else if (count <= 20) {
      color = '#b8892e'; // Amber — things are piling up
    } else {
      color = '#b35a5a'; // Red — time to focus and close some tabs
    }

    await chrome.action.setBadgeBackgroundColor({ color });

  } catch {
    // If something goes wrong, clear the badge rather than show stale data
    chrome.action.setBadgeText({ text: '' });
  }
}

// ─── Event listeners ──────────────────────────────────────────────────────────

// Update badge when the extension is first installed
chrome.runtime.onInstalled.addListener(() => {
  updateBadge();
});

// Update badge when Chrome starts up
chrome.runtime.onStartup.addListener(() => {
  updateBadge();
});

// Update badge whenever a tab is opened
chrome.tabs.onCreated.addListener(() => {
  updateBadge();
});

// Update badge whenever a tab is closed
chrome.tabs.onRemoved.addListener(() => {
  updateBadge();
});

// Update badge when a tab's URL changes (e.g. navigating to/from chrome://)
chrome.tabs.onUpdated.addListener(() => {
  updateBadge();
});

// ─── Tabode home ───────────────────────────────────────────────────────────

const homePage = chrome.runtime.getURL('index.html');
const newTabPage = 'chrome://newtab/';
let homeOperations = Promise.resolve();

function queueHomeOperation(operation) {
  // A burst of new tabs and the search command can arrive at the same time.
  homeOperations = homeOperations.then(operation).catch(err => {
    console.warn('[Tabode] Could not switch to Tabode:', err);
  });
  return homeOperations;
}

function isHomePage(url) {
  return url?.split(/[?#]/, 1)[0] === homePage;
}

// A selected tab in a hidden task window is still active. In Ego two windows
// can even report focused=true, so use the browser's last focused window and
// require that it still has focus (no other app in front).
async function isForeground(windowId) {
  const front = await chrome.windows.getLastFocused();
  return front.id === windowId && front.focused && front.state !== 'minimized';
}

// Only a dashboard previously used in the foreground can be a cross-window
// destination. Keep its ID across service worker suspensions, never restarts
// of the browser. A stale ID is harmless: it must still host our page.
function homeKey(incognito) {
  return incognito ? 'incognitoHomeTabId' : 'homeTabId';
}

async function findHomeTabs(incognito, windowId) {
  const key = homeKey(incognito);
  const [tabs, contexts, session] = await Promise.all([
    chrome.tabs.query({}),
    chrome.runtime.getContexts?.({ contextTypes: ['TAB'], frameIds: [0], incognito }),
    chrome.storage.session.get(key),
  ]);
  // Chrome reports the New Tab override as chrome://newtab/ in the Tabs API.
  // Confirm it hosts our extension page when extension contexts are available.
  const overrideIds = new Set(contexts?.filter(context => isHomePage(context.documentUrl)).map(context => context.tabId));
  const rememberedId = session[key];
  const homes = tabs.filter(tab => {
    const url = tab.pendingUrl || tab.url;
    return tab.incognito === incognito && (tab.windowId === windowId || tab.id === rememberedId) &&
      (isHomePage(url) ||
        (url === newTabPage && (!contexts || overrideIds.has(tab.id))));
  });
  return { homes, remembered: homes.find(tab => tab.id === rememberedId) };
}

function hasHomeUrl(tab) {
  const url = tab?.pendingUrl || tab?.url;
  return url === newTabPage || isHomePage(url);
}

async function reuseHome(windowId, tabId) {
  const [source] = await chrome.tabs.query({ windowId, active: true });
  if (!hasHomeUrl(source) || (tabId != null && source.id !== tabId)) return;
  if (!await isForeground(windowId)) return;

  const { homes, remembered } = await findHomeTabs(source.incognito, windowId);
  const opened = homes.find(tab => tab.id === source.id && tab.active && tab.windowId === windowId);
  if (!opened) return;
  const existing = homes.filter(tab => tab.id !== source.id);
  const keep = remembered || existing.find(tab => tab.pinned) ||
    existing.find(tab => tab.status === 'complete') || existing[0] || opened;
  if (!await isForeground(windowId)) return;
  if (!remembered) await chrome.storage.session.set({ [homeKey(source.incognito)]: keep.id });
  const extras = homes.filter(tab => tab.id !== keep.id);
  if (extras.length === 0) return;

  if (keep.id !== opened.id) {
    await chrome.tabs.update(keep.id, { active: true });
    if (keep.windowId !== windowId) {
      if (!await isForeground(windowId)) return;
      await chrome.windows.update(keep.windowId, { focused: true });
    }
  }
  // Do this in sequence so closing several copies in a window always leaves
  // its last tab in place.
  for (const tab of extras) {
    if (!hasHomeUrl(await chrome.tabs.get(keep.id))) return;

    const inWindow = await chrome.tabs.query({ windowId });
    const current = inWindow.find(item => item.id === tab.id);
    // A user can commit a web address while the new tab is still loading.
    if (!hasHomeUrl(current)) continue;
    if (inWindow.length === 1) {
      // Closing its last tab would close the entire browser window.
      await chrome.tabs.update(tab.id, { url: 'about:blank' });
    } else {
      await chrome.tabs.remove(tab.id);
    }
  }
}

chrome.runtime.onMessage.addListener((message, sender) => {
  if (message?.type === 'tab-out-home-ready' && sender.frameId === 0 &&
      sender.tab && isHomePage(sender.url)) {
    queueHomeOperation(() => reuseHome(sender.tab.windowId, sender.tab.id));
  }
});

// If a background page is still a dashboard when the user reaches it,
// resume normal reuse. URLs and focus are read when the queued event runs.
chrome.windows.onFocusChanged.addListener(windowId => {
  if (windowId !== chrome.windows.WINDOW_ID_NONE) queueHomeOperation(() => reuseHome(windowId));
});
chrome.tabs.onActivated.addListener(({ windowId, tabId }) => {
  queueHomeOperation(() => reuseHome(windowId, tabId));
});

// ─── Search shortcut ────────────────────────────────────────────────────────

async function showSearchInPlace(tabId, fromNewTab) {
  // The dashboard is an extension page, not a content script. Other windows
  // can have pending New Tabs, so only the named tab may answer this message.
  try {
    const reply = await chrome.runtime.sendMessage({ type: 'tabode-open-search', tabId, fromNewTab });
    return reply?.tabId === tabId;
  } catch {
    // No receiver yet (e.g. a discarded page or an extension update).
    return false;
  }
}

function openSearchFromShortcut(tab) {
  return queueHomeOperation(async () => {
    const url = `${homePage}?search`;
    const incognito = tab?.incognito ?? false;
    const { homes, remembered } = await findHomeTabs(incognito, tab?.windowId);
    const home = remembered || homes.find(item => item.id === tab?.id) || homes[0];
    let target;
    if (home) {
      if (!home.active) await chrome.tabs.update(home.id, { active: true });
      if (home.windowId !== tab?.windowId) await chrome.windows.update(home.windowId, { focused: true });
      const fromNewTab = home.id === tab?.id && tab.url === newTabPage;
      if (!await showSearchInPlace(home.id, fromNewTab)) {
        // Recheck after messaging. Never overwrite a page the user just opened.
        if (!hasHomeUrl(await chrome.tabs.get(home.id))) return;
        await chrome.tabs.update(home.id, { url });
      }
      if (remembered) return;
      target = home;
    } else if (tab?.url === newTabPage) {
      if (!hasHomeUrl(await chrome.tabs.get(tab.id))) return;
      target = await chrome.tabs.update(tab.id, { url });
    } else {
      target = await chrome.tabs.create(tab ? { url, index: tab.index + 1, windowId: tab.windowId } : { url });
    }
    await chrome.storage.session.set({ [homeKey(incognito)]: target.id });
  });
}

chrome.commands.onCommand.addListener((command, tab) => {
  if (command === 'open-search') openSearchFromShortcut(tab);
});

// ─── Initial run ─────────────────────────────────────────────────────────────

// Run once immediately when the service worker first loads
updateBadge();
