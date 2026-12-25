/* HÉRITAGE — aucun défilement : ce qui ne tient pas à l'écran est réparti en pages ‹ 1 / 3 ›. */
(function () {
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const pageByKey = {};
  let observer, queued = false, lastOpened = null;

  const hide = el => { el.style.setProperty('display', 'none', 'important'); el.dataset.hpOff = '1'; };
  const show = el => { if (el.dataset.hpOff) { el.style.removeProperty('display'); delete el.dataset.hpOff; } };
  const visible = el => el.getClientRects().length > 0;
  const overflows = box => box.scrollHeight > box.clientHeight + 1;

  function reset() {
    $$('[data-hp-off]').forEach(show);
    $$('[data-hp-zoom]').forEach(el => { el.style.zoom = ''; delete el.dataset.hpZoom; });
    $$('.hp-pager').forEach(el => el.remove());
  }

  // Dernier recours pour un bloc plus haut que l'écran : le réduire.
  function shrink(box, els) {
    for (let z = 0.95; z >= 0.5 && overflows(box); z -= 0.05) {
      els.forEach(el => { el.style.zoom = z.toFixed(2); el.dataset.hpZoom = '1'; });
    }
  }

  // units : liste de groupes d'éléments à garder ensemble. panels : cartes à masquer si vides.
  function paginate(key, box, units, panels = []) {
    units = units.map(u => u.filter(Boolean).filter(visible)).filter(u => u.length);
    if (!overflows(box)) return;
    if (!units.length) { shrink(box, [...box.children]); return; }

    const pager = document.createElement('div');
    pager.className = 'hp-pager';
    const prev = document.createElement('button'), label = document.createElement('span'), next = document.createElement('button');
    prev.type = next.type = 'button';
    prev.textContent = '‹'; next.textContent = '›';
    prev.setAttribute('aria-label', 'Page précédente'); next.setAttribute('aria-label', 'Page suivante');
    label.textContent = '1 / 1';
    pager.append(prev, label, next);
    box.append(pager);

    const syncPanels = () => {
      panels.forEach(show);
      panels.forEach(panel => { if (!units.some(u => u.some(el => panel.contains(el) && !el.dataset.hpOff))) hide(panel); });
    };
    const display = list => { units.forEach(u => u.forEach(hide)); list.forEach(u => u.forEach(show)); syncPanels(); };

    const pages = [];
    let current = [];
    units.forEach(unit => {
      current.push(unit);
      display(current);
      if (current.length > 1 && overflows(box)) {
        current.pop();
        pages.push(current);
        current = [unit];
      }
    });
    pages.push(current);

    const open = pages.findIndex(p => p.some(u => u.includes(lastOpened)));
    let index = open >= 0 ? open : Math.min(pageByKey[key] || 0, pages.length - 1);
    const go = i => {
      index = pageByKey[key] = i;
      $$('[data-hp-zoom]', box).forEach(el => { el.style.zoom = ''; delete el.dataset.hpZoom; });
      display(pages[i]);
      if (overflows(box)) shrink(box, pages[i].flat());
      label.textContent = (i + 1) + ' / ' + pages.length;
      prev.disabled = i === 0;
      next.disabled = i === pages.length - 1;
      if (pages.length === 1) pager.remove();
    };
    prev.onclick = () => { lastOpened = null; go(index - 1); watch(() => {}); };
    next.onclick = () => { lastOpened = null; go(index + 1); watch(() => {}); };
    go(index);
  }

  function layoutMain() {
    const main = document.querySelector('main');
    if (!main || !visible(main)) return;
    const view = document.body.dataset.view;

    if (view === 'training') {
      if (document.body.classList.contains('session-selected')) return; // la séance a sa propre mise en page
      const items = $$('#days > .day');
      paginate('programs-' + items.length + (items[1] ? items[1].textContent : ''), main, items.map(el => [el]));
    } else if (view === 'guide') {
      paginate('guide-' + document.body.dataset.guideTab, main, $$('#techniques > *, #rules > *').map(el => [el]),
        $$('#techniquesPanel, #rulesPanel'));
    } else if (view === 'history') {
      const editor = document.querySelector('#history .history-edit-items');
      if (editor) {
        const entry = editor.closest('.history');
        $$('#history > .history').filter(el => el !== entry).forEach(hide);
        paginate('edit', main, [...editor.children].map(el => [el]));
      } else {
        paginate('history', main, $$('#history > .history').map(el => [el]));
      }
    } else if (view === 'progression') {
      const wrap = document.querySelector('#dashboard .progress-wrap');
      const titles = $$(':scope > h3', wrap);
      const general = document.body.dataset.progressTab === 'general';
      paginate('progression-' + document.body.dataset.progressTab, main, general ? [[document.querySelector('#dashboard .dashboard-grid'), document.querySelector('#openBody')]] : [
        [document.querySelector('#dashboard .dashboard-grid'), document.querySelector('#openBody')],
        [titles[0], wrap.querySelector('label'), document.getElementById('progressExercise'), document.getElementById('progressChart')],
        ...$$('#progressList > *').map(el => [el]),
        [titles[1], document.getElementById('personalRecords')]
      ]);
    } else {
      paginate(view, main, []);
    }
  }

  function layout() {
    reset();
    const sheet = document.querySelector('.month-picker-sheet');
    // Pendant un glissement, les hauteurs mesurées sont fausses : attendre la fin avant d'ajuster.
    const moving = sheet ? sheet.getAnimations({ subtree: true }).filter(a => a.effect?.target !== sheet) : [];
    if (moving.length) Promise.allSettled(moving.map(a => a.finished)).then(schedule);
    else if (sheet && !sheet.closest('.is-typing')) paginate('day', sheet, $$('.month-day-history-exercise, .month-day-history-meta, .month-day-history-notes', sheet).map(el => [el]));
    layoutMain();
  }

  // Exécute fn sans que nos propres modifications ne relancent la mise en page.
  function watch(fn) {
    observer.disconnect();
    fn();
    observer.observe(document.body, { subtree: true, childList: true, attributes: true,
      attributeFilter: ['data-view', 'data-progress-tab', 'class', 'hidden', 'open'] });
  }
  function schedule() {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => { queued = false; watch(layout); });
  }

  observer = new MutationObserver(records => {
    // Le chrono de repos change en continu : inutile de recalculer les pages.
    if (records.every(r => r.target.closest && r.target.closest('.rest-inline'))) return;
    schedule();
  });
  // Guide : une seule fiche ouverte à la fois, et on reste sur sa page.
  document.addEventListener('toggle', event => {
    const item = event.target;
    if (!item.matches || !item.matches('details.tech') || !item.open) return;
    lastOpened = item;
    $$('details.tech[open]').filter(d => d !== item).forEach(d => { d.open = false; });
    schedule();
  }, true);
  window.addEventListener('resize', schedule);
  watch(() => {});
  schedule();
})();
