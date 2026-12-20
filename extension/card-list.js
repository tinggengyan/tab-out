/* Keep cards (and their controls) in place across live browser updates.
   Sites start in naturally balanced CSS columns. When a user closes a group,
   keep those column boundaries until the available column count changes. */
'use strict';

const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

function createCardList(root, { keyOf, render, signature = JSON.stringify, multiColumn = false }) {
  const snapshots = new WeakMap();
  const slides = new Map();
  const exits = new Map();
  let columns = [];
  let lastSlot = null;

  function move(parent, node, before = null) {
    if (node.isConnected && parent.moveBefore) parent.moveBefore(node, before);
    else parent.insertBefore(node, before);
  }

  function columnMetrics() {
    const style = getComputedStyle(root);
    const gap = parseFloat(style.columnGap);
    const min = parseFloat(style.getPropertyValue('--card-width'));
    const width = root.getBoundingClientRect().width + gap;
    const count = Math.max(1, Math.floor(width / (min + gap)));
    return { count, step: width / count };
  }

  function holdColumns(cards) {
    const { count, step } = columnMetrics();
    if (count <= 1 || !cards.length) return;
    const left = root.getBoundingClientRect().left;
    const slots = cards.map(card => Math.round((card.getBoundingClientRect().left - left) / step));
    if (slots.some(i => i < 0 || i >= count)) return;
    columns = Array.from({ length: count }, () => document.createElement('div'));
    root.style.setProperty('--columns', count);
    root.classList.add('stable-columns');
    root.append(...columns);
    cards.forEach((card, i) => move(columns[slots[i]], card));
  }

  function releaseColumns() {
    for (const column of columns) {
      while (column.firstElementChild) move(root, column.firstElementChild);
      column.remove();
    }
    columns = [];
    lastSlot = null;
    root.classList.remove('stable-columns');
    root.style.removeProperty('--columns');
  }

  function resize() {
    if (columns.length && columns.length !== columnMetrics().count) {
      for (const slide of slides.values()) slide.cancel();
      releaseColumns();
    }
  }

  // The outgoing card is already out of the list and cannot receive a
  // second click. Its short fade overlaps the start of the upward slide.
  function fade(card, rect) {
    card.inert = true;
    card.removeAttribute('data-domain-id');
    card.removeAttribute('data-group-id');
    Object.assign(card.style, {
      position: 'fixed', left: rect.left + 'px', top: rect.top + 'px',
      width: rect.width + 'px', height: rect.height + 'px', margin: '0',
      transform: 'none', translate: 'none', pointerEvents: 'none', zIndex: 1,
    });
    document.body.append(card);
    const key = card.dataset.cardKey;
    const animation = card.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 100, easing: 'ease-out', fill: 'forwards' });
    exits.set(key, animation);
    animation.onfinish = animation.oncancel = () => {
      card.remove();
      if (exits.get(key) === animation) exits.delete(key);
    };
  }

  function slideUp(positions) {
    const moves = [];
    for (const [card, top] of positions) {
      if (!card.isConnected) continue;
      slides.get(card)?.cancel();
      const distance = top - card.getBoundingClientRect().top;
      if (distance > 1 && distance <= innerHeight / 2) moves.push([card, distance]);
    }
    for (const [card, distance] of moves) {
      const animation = card.animate([{ translate: '0 ' + distance + 'px' }, { translate: '0 0' }], {
        delay: 60, duration: 160, easing: 'cubic-bezier(.2, .7, .3, 1)', fill: 'backwards',
      });
      slides.set(card, animation);
      animation.onfinish = animation.oncancel = () => {
        if (slides.get(card) === animation) slides.delete(card);
      };
    }
  }

  function update(items, closingKey) {
    const cards = [...root.querySelectorAll('[data-card-key]')];
    const byKey = new Map(cards.map(card => [card.dataset.cardKey, card]));
    const closing = byKey.get(closingKey);
    if (closing && multiColumn && !columns.length) holdColumns(cards);
    // In one column the top of an expanded card may be above the viewport.
    // Preserve the next site's reading position even with motion disabled.
    const anchor = multiColumn && !columns.length ? closing?.nextElementSibling : null;
    const anchorTop = anchor?.getBoundingClientRect().top;
    const animate = closing && !reducedMotion.matches && !document.hidden;
    const positions = new Map();
    if (animate) {
      for (let next = closing.nextElementSibling; next; next = next.nextElementSibling) {
        positions.set(next, next.getBoundingClientRect().top);
      }
    }

    const keys = items.map(keyOf);
    const keep = new Set(keys);
    let changed = false;
    for (const [key, card] of byKey) {
      if (keep.has(key)) continue;
      changed = true;
      if (card === closing && columns.length) lastSlot = { key, parent: card.parentElement };
      const rect = animate && card === closing ? card.getBoundingClientRect() : null;
      slides.get(card)?.cancel();
      card.remove();
      if (rect) fade(card, rect);
    }
    // Preserve even the last empty column for Undo. A fresh set of sites
    // starts in the browser's balanced layout instead.
    if (!keys.length) return changed;
    if (!cards.length && columns.length && !keep.has(lastSlot?.key)) releaseColumns();
    root.querySelector('.missions-empty-state')?.remove();

    // Insert in reverse so each new card can use its next sorted neighbour
    // as an anchor. Undo uses the original column, even if it is now empty.
    let next = null;
    for (let i = items.length - 1; i >= 0; i--) {
      const key = keys[i];
      let card = byKey.get(key);
      const snapshot = signature(items[i]);
      if (snapshots.get(card) !== snapshot) {
        changed = true;
        const template = document.createElement('template');
        template.innerHTML = render(items[i]).trim();
        const fresh = template.content.firstElementChild;
        if (card) {
          // Keep the card itself when pinned pages or changed titles remain.
          const expanded = card.classList.contains('expanded');
          card.className = fresh.className;
          if (expanded) card.classList.add('expanded');
          card.replaceChildren(...fresh.childNodes);
        } else {
          exits.get(key)?.cancel();
          card = fresh;
          card.dataset.cardKey = key;
        }
        snapshots.set(card, snapshot);
        card.querySelectorAll('img').forEach(img => {
          img.addEventListener('error', () => { img.style.display = 'none'; }, { once: true });
        });
      }
      const slot = lastSlot?.key === key ? lastSlot.parent : null;
      if (slot) lastSlot = null;
      const parent = card.parentElement || slot || next?.parentElement || columns.at(-1) || root;
      const before = next?.parentElement === parent ? next : null;
      if (card.parentElement !== parent || card.nextElementSibling !== before) {
        // Undo can arrive while the cards below the gap are still moving.
        for (const [moving, animation] of slides) {
          if (moving.parentElement === parent) animation.cancel();
        }
        move(parent, card, before);
      }
      next = card;
    }
    if (anchor?.isConnected && anchorTop >= 0) {
      const top = anchor.getBoundingClientRect().top;
      if (top < 0) {
        window.scrollBy({ top: top - anchorTop, behavior: 'instant' });
        positions.clear();
      }
    }
    if (positions.size) slideUp(positions);
    return changed;
  }

  return { update, resize, invalidate: card => snapshots.delete(card) };
}
