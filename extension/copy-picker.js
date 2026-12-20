'use strict';

// Keep the chooser separate from the live card tree. Switching windows to
// inspect a copy must not lose the selection context or open a different copy.
function createCopyPicker({ run, apply, notify }) {
  const dialog = document.getElementById('copyDialog');
  const { escapeHtml, sameCopies } = TabOutLib;
  let state = null;

  function dismiss() {
    state = null;
    dialog.close();
  }

  function position() {
    if (!dialog.open || !state) return;
    const { anchor } = state;
    dialog.style.left = Math.max(10, Math.min(anchor.left, innerWidth - dialog.offsetWidth - 10)) + 'px';
    const below = anchor.bottom + 8;
    const above = anchor.top - 8 - dialog.offsetHeight;
    const target = below + dialog.offsetHeight > innerHeight - 10 && above >= 10 ? above : below;
    dialog.style.top = Math.max(10, Math.min(target, innerHeight - dialog.offsetHeight - 10)) + 'px';
  }
  window.addEventListener('resize', position);

  function draw(changed = false) {
    const { copies, saving, here, viewed } = state;
    const windows = [...new Set([here, ...copies.map(tab => tab.windowId)])];
    const available = copies.filter(tab => !tab.pinned).length;
    const rows = copies.map(tab => {
      const place = tab.windowId === here ? t('copy.here') : t('copy.other', { n: windows.indexOf(tab.windowId) + 1 });
      const action = saving ? (tab.pinned ? 'copy.saveOnly' : 'copy.saveOne') : 'copy.closeOne';
      const meta = [place, t('copy.position', { n: tab.index + 1 })];
      if (tab.pinned) meta.push(t('copy.pinned'));
      if (tab.id === viewed) meta.push(t('copy.checked'));
      return `<li class="copy-row${tab.id === viewed ? ' viewed' : ''}" data-id="${tab.id}">
        <div><strong>${escapeHtml(tab.title || tab.url)}</strong><small>${meta.join(' · ')}</small></div>
        <div class="copy-actions">
          <button data-pick="view">${t('copy.view')}</button>
          ${tab.pinned && !saving ? '' : `<button class="copy-apply" data-pick="one">${t(action)}</button>`}
        </div>
      </li>`;
    }).join('');
    dialog.innerHTML = `<h2 id="copyHeading">${t(saving ? 'copy.save' : 'copy.close')}</h2>
      ${changed ? `<p role="status">${t('copy.changed')}</p>` : ''}
      <ul>${rows}</ul>
      <p id="copyWarning">${t('copy.warning')}</p>
      <div class="copy-footer">
        <button data-pick="cancel" autofocus>${t('copy.cancel')}</button>
        ${available > 1 ? `<button class="copy-bulk" data-pick="all">${t(saving ? 'copy.saveAll' : 'copy.closeAll', { n: available })}</button>` : ''}
      </div>`;
    if (!dialog.open) dialog.showModal();
    position();
    const list = dialog.querySelector('ul');
    const visited = list.querySelector('.viewed');
    if (visited) list.scrollTop = visited.offsetTop - list.offsetTop;
    dialog.querySelector('[data-pick="cancel"]').focus({ preventScroll: true });
  }

  async function refresh() {
    const current = state;
    if (!current) return;
    const tabs = await chrome.tabs.query({});
    if (current !== state || sameCopies(current.copies, tabs)) return;
    const copies = tabs.filter(tab => (tab.pendingUrl || tab.url) === current.url);
    if (!copies.length) {
      dismiss();
      notify(t('copy.none'));
      return;
    }
    state = { ...current, copies, viewed: null };
    draw(true);
  }

  async function start(button, saving, expected) {
    const url = button.dataset.tabUrl;
    const anchor = button.closest('.page-chip').getBoundingClientRect();
    const [tabs, here] = await Promise.all([chrome.tabs.query({}), chrome.windows.getCurrent()]);
    const copies = tabs.filter(tab => (tab.pendingUrl || tab.url) === url);
    if (!copies.length) return notify(t('copy.none'));
    const changed = !sameCopies(expected, tabs);
    if (!changed && copies.length === 1) return apply(copies, copies, saving, button);
    state = { copies, saving, url, here: here.id, anchor, viewed: null };
    draw(changed);
  }

  dialog.addEventListener('cancel', () => { state = null; });
  dialog.addEventListener('click', event => {
    if (event.target === dialog) {
      const box = dialog.getBoundingClientRect();
      if (event.clientX < box.left || event.clientX > box.right ||
          event.clientY < box.top || event.clientY > box.bottom) dismiss();
      return;
    }
    const pick = event.target.closest('button')?.dataset.pick;
    if (!pick || !state) return;
    if (pick === 'cancel') return dismiss();
    const selected = state;
    const id = Number(event.target.closest('li')?.dataset.id);
    run(async () => {
      await refresh();
      if (state !== selected) return;
      const { copies, saving } = selected;
      const tab = copies.find(item => item.id === id);
      if (pick === 'view' && tab) {
        state.viewed = id;
        draw();
        await chrome.tabs.update(id, { active: true });
        await chrome.windows.update(tab.windowId, { focused: true });
        return;
      }
      const targets = pick === 'all' ? copies.filter(item => !item.pinned) : [tab];
      if (!targets.length || !targets[0]) return;
      dismiss();
      await apply(targets, copies, saving);
    }).catch(() => notify(t('copy.error')));
  });
  return { start, refresh };
}
