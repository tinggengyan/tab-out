/* ================================================================
   Tab Out — close by tab id, with a 30-second undo

   Every close in the dashboard (single tab, site, duplicates, all,
   stash) goes through close(). Pinned tabs are never closed. Only the
   most recent operation can be undone; undo reopens pages in their
   original window and position, or in a new window if that one is gone.
   ================================================================ */
(function initCloseUndo(globalScope) {
  'use strict';

  // A chooser is bound to a snapshot, never to "whichever tab has this URL now".
  function sameCopies(expected, tabs) {
    if (!expected.length) return false;
    const matches = tabs.filter(tab => (tab.pendingUrl || tab.url) === expected[0].url);
    const byId = new Map(matches.map(tab => [tab.id, tab]));
    return matches.length === expected.length && expected.every(row => {
      const tab = byId.get(row.id);
      return tab && tab.windowId === row.windowId && tab.index === row.index &&
        Boolean(tab.pinned) === Boolean(row.pinned);
    });
  }

  function createUndoController({ tabsApi, windowsApi, now = Date.now, ttlMs = 30000, removeWaitMs = 1500, onLateClose }) {
    let last = null; // { entries: [{ url, windowId, index }], meta, at }
    let revision = 0;

    async function close(tabs, meta = {}, expectedCopies) {
      const live = new Map((await tabsApi.query({})).map(tab => [tab.id, tab]));
      if (expectedCopies && !sameCopies(expectedCopies, [...live.values()])) {
        return { closed: 0, skippedPinned: 0, changed: true };
      }
      let skippedPinned = 0;
      const entries = [];
      for (const requested of tabs) {
        const current = live.get(requested.id);
        if (requested.pinned || current?.pinned) { skippedPinned++; continue; }
        if (!current || (requested.url && requested.url !== (current.pendingUrl || current.url))) continue;
        // A tab that is still loading has no committed url yet; its address is in pendingUrl.
        const url = current.pendingUrl || current.url || requested.url;
        entries.push({ id: current.id, url, windowId: current.windowId, index: current.index });
      }
      if (entries.length === 0) return { closed: 0, skippedPinned };

      // A page can veto closing, even when the remove request was accepted.
      // Reconcile with the live browser before advertising Undo.
      const request = ++revision;
      const started = now();
      let timer, timedOut = false;
      const removal = tabsApi.remove(entries.map(entry => entry.id));
      try {
        // Chrome may leave remove() unresolved after a user cancels a
        // beforeunload prompt. Never lock the entire dashboard on that promise.
        await Promise.race([
          removal,
          new Promise(resolve => { timer = setTimeout(() => { timedOut = true; resolve(); }, removeWaitMs); }),
        ]);
      } catch (error) {
        if (!String(error.message).includes('No tab with id')) throw error;
      } finally {
        clearTimeout(timer);
      }
      async function reconcile(previousCount) {
        const remaining = new Set((await tabsApi.query({})).map(tab => tab.id));
        const removed = entries.filter(entry => !remaining.has(entry.id));
        if (request !== revision || removed.length <= previousCount) return previousCount;
        last = {
          entries: removed.map(({ url, windowId, index }) => ({ url, windowId, index })),
          meta,
          at: now(),
        };
        return removed.length;
      }
      const closed = await reconcile(0);
      if (timedOut && closed < entries.length) {
        // A user can accept the prompt after the dashboard becomes interactive.
        // An older request must not replace a newer close or resurrect an undo.
        removal.then(async () => {
          if (request !== revision || now() - started > ttlMs) return;
          const total = await reconcile(closed);
          if (total > closed) onLateClose?.(total, meta);
        }).catch(() => {}); // A rejected remove is not a confirmed close.
      }
      return { closed, skippedPinned };
    }

    function canUndo() {
      return Boolean(last) && now() - last.at <= ttlMs;
    }

    async function undo() {
      if (!canUndo()) return null;
      revision++;
      const { entries, meta } = last;
      last = null;

      const openWindows = new Set((await windowsApi.getAll({})).map(win => win.id));
      const byWindow = new Map();
      for (const entry of entries) {
        if (!byWindow.has(entry.windowId)) byWindow.set(entry.windowId, []);
        byWindow.get(entry.windowId).push(entry);
      }

      // One page that Chrome refuses to open must not stop the others.
      let restored = 0;
      const failed = [];
      const open = async (options, { newWindow = false } = {}) => {
        try {
          const created = await (newWindow ? windowsApi.create(options) : tabsApi.create(options));
          restored++;
          return created;
        } catch { failed.push(options.url); return null; }
      };

      for (const [windowId, group] of byWindow) {
        group.sort((a, b) => a.index - b.index);
        if (openWindows.has(windowId)) {
          for (const entry of group) await open({ windowId, index: entry.index, url: entry.url, active: false });
          continue;
        }
        // Original window is gone: the first page that opens creates the new window.
        let win = null;
        for (const entry of group) {
          if (!win) { win = await open({ url: entry.url, focused: false }, { newWindow: true }); continue; }
          await open({ windowId: win.id, url: entry.url, active: false });
        }
      }
      return { restored, failed, meta };
    }

    function clear() { revision++; last = null; }

    return { close, canUndo, undo, clear };
  }

  const api = { createUndoController, sameCopies };
  globalScope.TabOutLib = Object.assign(globalScope.TabOutLib || {}, api);
  if (typeof module !== 'undefined') module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : self);
