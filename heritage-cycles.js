/* HÉRITAGE — cycle en cours et fin de cycle visibles sur le calendrier (séances faites uniquement). */
(() => {
  const COLORS = { 'Overreaching': '#4d8dff', 'Force 1': '#f08a3c', 'Hypertrophie': '#a97bff', 'Stress mécanique': '#f0c53a', 'Force 2': '#ff6fae' };
  const DAY = 864e5, day = k => Date.parse(k + 'T12:00:00');
  // Choix manuels : { 'AAAA-MM-JJ': nom du cycle | 'none' }.
  const KEY = 'heritage-cycle-days-v1';
  const manual = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } };
  function assign(key, value) {
    const all = manual(); if (value) all[key] = value; else delete all[key];
    try { localStorage.setItem(KEY, JSON.stringify(all)); } catch (e) { return; }
    window.dispatchEvent(new Event('heritage-saved'));
  }

  // Appui long sur un jour : choisir son cycle.
  function sheet(key, redraw) {
    document.querySelector('.x-view')?.remove();
    const make = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text) e.textContent = text; return e; };
    const view = make('div', 'x-view'), card = make('div', 'x-card cycle-card'), current = manual()[key] || '';
    view.setAttribute('role', 'dialog'); view.setAttribute('aria-label', 'Cycle de ce jour');
    card.append(make('h3', '', 'Cycle de ce jour'), make('p', '', new Date(key + 'T12:00:00').toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' })));
    for (const [value, text] of [...Object.keys(COLORS).map(n => [n, n]), ['none', 'Aucun cycle'], ['', 'Automatique']]) {
      const b = make('button', 'cycle-choice' + (value === current ? ' is-selected' : '')), dot = make('i'); b.type = 'button';
      dot.style.background = COLORS[value] || 'transparent'; b.append(dot, text); b.setAttribute('aria-pressed', value === current);
      b.onclick = () => { assign(key, value); view.remove(); redraw(); };
      card.append(b);
    }
    view.append(card); view.onclick = e => { if (e.target === view) view.remove(); };
    document.body.append(view);
  }
  let bound = false;
  function longPress(grid, redraw) {
    if (bound) return; bound = true;
    let timer = 0, x = 0, y = 0, fired = 0;
    const stop = () => { clearTimeout(timer); timer = 0; };
    grid.addEventListener('pointerdown', e => {
      stop(); const cell = e.target.closest('.home-month-day'); if (!cell || e.button > 0) return;
      x = e.clientX; y = e.clientY;
      timer = setTimeout(() => { fired = Date.now(); navigator.vibrate?.(15); sheet(cell.dataset.date, redraw); }, 500);
    });
    grid.addEventListener('pointermove', e => { if (timer && Math.hypot(e.clientX - x, e.clientY - y) > 10) stop(); });
    for (const type of ['pointerup', 'pointercancel', 'pointerleave']) grid.addEventListener(type, () => { stop(); if (fired) fired = Date.now(); });
    grid.addEventListener('contextmenu', e => e.preventDefault());
    // Le relâchement après un appui long ne doit ni ouvrir le jour, ni refermer le menu.
    document.addEventListener('click', e => { if (fired && Date.now() - fired < 400 && (grid.contains(e.target) || e.target.matches('.x-view'))) { e.preventDefault(); e.stopPropagation(); } fired = 0; }, true);
  }

  const programName = s => String(s.title || '').split(' · ')[1] || '';

  // Un cycle = des séances consécutives du même programme (coupure au-delà de 3 semaines).
  function runs(history) {
    const list = history.filter(s => s.kind !== 'running' && COLORS[programName(s)] && /^\d{4}-\d\d-\d\d/.test(s.date))
      .sort((a, b) => String(a.date).localeCompare(String(b.date)));
    const out = [];
    for (const s of list) {
      const name = programName(s), key = String(s.date).slice(0, 10), last = out[out.length - 1];
      if (last && last.name === name && day(key) - day(last.end) <= 21 * DAY) { last.end = key; last.sessions.push(s); }
      else out.push({ name, start: key, end: key, sessions: [s] });
    }
    return out;
  }

  function decorate(grid, history, programs, month, redraw) {
    longPress(grid, redraw);
    document.getElementById('cycleLine')?.remove();
    const all = runs(history), chosen = manual();
    // Un cycle est terminé si un autre lui succède, ou si toutes ses séances sont faites.
    const infos = all.map((run, i) => {
      const program = programs.find(p => p.name === run.name);
      const done = new Set(run.sessions.map(x => x.title + '|' + x.phase)).size;
      return { ...run, over: i < all.length - 1 || (!!program && done >= program.weeks * program.sessions.length) };
    });
    const seen = new Set(), cells = [...grid.children].map(cell => {
      const key = cell.dataset.date, run = [...infos].reverse().find(r => key >= r.start && key <= r.end), pick = chosen[key];
      const name = pick === 'none' ? '' : COLORS[pick] ? pick : run?.name || '';
      return { cell, key, run, name, manual: !!name && COLORS[pick] !== undefined };
    });
    cells.forEach(({ cell, key, run, name, manual }, i) => {
      if (!name) return;
      if (key.slice(0, 7) === month) seen.add(name);
      const band = document.createElement('i'); band.className = 'cycle-band'; band.setAttribute('aria-hidden', 'true');
      band.style.background = COLORS[name];
      const before = cells[i - 1]?.name === name, after = cells[i + 1]?.name === name;
      if (manual ? !before : key === run.start && !before) band.classList.add('is-start');
      if (manual && !after) band.classList.add('is-stop');
      if (!manual && key === run.end && run.over && !after) band.classList.add('is-end');
      cell.append(band);
      cell.setAttribute('aria-label', cell.getAttribute('aria-label') + ' ; cycle ' + name + (band.classList.contains('is-end') ? ', fin du cycle' : ''));
    });
    if (!seen.size) return;
    const line = document.createElement('div'); line.id = 'cycleLine';
    for (const name of seen) {
      const chip = document.createElement('span'), dot = document.createElement('i');
      dot.style.background = COLORS[name]; chip.append(dot, name); line.append(chip);
    }
    grid.parentElement.querySelector('.home-week-head').after(line);
  }

  window.heritageCycles = { colors: COLORS, decorate, runs };
})();
