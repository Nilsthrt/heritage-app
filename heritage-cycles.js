/* HÉRITAGE — cycle en cours et fin de cycle visibles sur le calendrier (séances faites uniquement). */
(() => {
  const COLORS = { 'Overreaching': '#4d8dff', 'Force 1': '#f08a3c', 'Hypertrophie': '#a97bff', 'Stress mécanique': '#f0c53a', 'Force 2': '#ff6fae' };
  const DAY = 864e5, day = k => Date.parse(k + 'T12:00:00');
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

  function progress(run, program) {
    const total = program.weeks * program.sessions.length;
    const done = Math.min(total, new Set(run.sessions.map(s => s.title + '|' + s.phase)).size);
    const weeks = run.sessions.map(s => Number(String(s.phase || '').match(/S(\d+)\s*$/)?.[1] || 0));
    return { left: total - done, week: Math.min(program.weeks, weeks[weeks.length - 1] || 1), weeks: program.weeks };
  }

  function decorate(grid, history, programs) {
    document.getElementById('cycleLine')?.remove();
    const all = runs(history); if (!all.length) return;
    const infos = all.map((run, i) => {
      const program = programs.find(p => p.name === run.name), p = program && progress(run, program);
      return { ...run, p, over: i < all.length - 1 || p?.left === 0 };
    });
    const seen = new Set();
    for (const cell of grid.children) {
      const key = cell.dataset.date, run = [...infos].reverse().find(r => key >= r.start && key <= r.end);
      if (!run) continue;
      seen.add(run.name);
      const band = document.createElement('i'); band.className = 'cycle-band'; band.setAttribute('aria-hidden', 'true');
      band.style.background = COLORS[run.name];
      if (key === run.start) band.classList.add('is-start');
      if (key === run.end && run.over) band.classList.add('is-end');
      cell.append(band);
      cell.setAttribute('aria-label', cell.getAttribute('aria-label') + ' ; cycle ' + run.name + (band.classList.contains('is-end') ? ', fin du cycle' : ''));
    }
    const current = infos[infos.length - 1], line = document.createElement('div'); line.id = 'cycleLine';
    const chip = (name, text, main) => {
      const s = document.createElement('span'); if (main) s.className = 'is-current';
      const dot = document.createElement('i'); dot.style.background = COLORS[name]; s.append(dot, text); return s;
    };
    const p = current.p;
    line.append(chip(current.name, current.name + (p ? p.left ? ' · S' + p.week + '/' + p.weeks + ' · reste ' + p.left : ' · terminé' : ''), true));
    for (const name of seen) if (name !== current.name) line.append(chip(name, name));
    grid.parentElement.querySelector('.home-week-head').after(line);
  }

  window.heritageCycles = { decorate, runs };
})();
