/* HÉRITAGE — Statistiques : trois questions, des réponses en clair. */
(() => {
  const num = v => { const n = parseFloat(String(v ?? '').replace(',', '.')); return Number.isFinite(n) ? n : 0; };
  const h = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const btn = (cls, text, fn, label) => { const b = h('button', cls, text); b.type = 'button'; b.onclick = fn; if (label) b.setAttribute('aria-label', label); return b; };
  const fr = n => n.toLocaleString('fr-FR', { maximumFractionDigits: 1 });
  const day = iso => String(iso).slice(8, 10) + '/' + String(iso).slice(5, 7);
  const iso = back => { const d = new Date(Date.now() - back * 864e5); return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10); };
  const name = n => window.heritageNotes?.label(n) ?? n;
  const FORMS = ['Très fatigué', 'Fatigué', 'Normal', 'En forme', 'Très en forme'];

  function sessions() {
    let raw = [];
    try { raw = JSON.parse(localStorage.getItem('heritage-overreaching-v2')) || []; } catch (e) {}
    return raw.map((s, i) => ({ s, i })).filter(x => x.s.kind !== 'running' && x.s.date)
      .sort((a, b) => a.s.date.localeCompare(b.s.date) || String(a.s.time || '').localeCompare(String(b.s.time || '')) || a.i - b.i).map(x => x.s);
  }

  // Répétitions, tempo et techniques changent d'un cycle à l'autre : on ne compare qu'à l'intérieur du cycle en cours.
  const cycleOf = s => Object.keys(window.heritageCycles?.colors || {}).find(n => (String(s.phase || '') + ' ' + String(s.title || '')).includes(n)) || '';
  const perf = p => fr(p.value) + ' kg × ' + p.reps;
  function change(x) {
    if (x.diff == null) return 'nouveau';
    const kg = x.last.value - x.ref.value, reps = x.last.reps - x.ref.reps;
    const parts = [kg && (kg > 0 ? '+' : '−') + fr(Math.abs(kg)) + ' kg', reps && (reps > 0 ? '+' : '−') + Math.abs(reps) + ' rép.'].filter(Boolean);
    return parts.join(', ') || 'identique';
  }

  // Meilleure série de chaque séance, par exercice ; départ = première fois dans ce passage du cycle (même salle).
  function exercises(all) {
    const map = new Map();
    all.forEach(s => {
      const best = {};
      (s.items || []).forEach(item => (item.sets?.length ? item.sets : [item]).forEach(set => {
        const value = num(set.load), reps = num(set.reps), score = value * (1 + Math.min(reps, 15) / 30);
        if (value > 0 && reps > 0 && score > (best[item.name]?.score || 0)) best[item.name] = { value, reps, score };
      }));
      const place = window.heritageGym?.placeKey(s) || '', cycle = cycleOf(s);
      Object.entries(best).forEach(([n, set]) => (map.get(n) || map.set(n, []).get(n)).push({ date: s.date, place, cycle, ...set }));
    });
    const recent = iso(28);
    return [...map].map(([n, every]) => {
      const last = every[every.length - 1], points = [last];
      for (let i = every.length - 2; i >= 0; i--) {
        const p = every[i];
        if (p.cycle !== last.cycle || (Date.parse(points[0].date) - Date.parse(p.date)) / 864e5 > 21) continue;
        if (!last.place || !p.place || p.place === last.place) points.unshift(p);
      }
      const ref = points[0], diff = points.length < 2 ? null : last.score / ref.score - 1;
      return { name: n, points, ref, last, total: every.length, diff: diff != null && Math.abs(diff) < .005 ? 0 : diff, active: last.date >= recent };
    }).sort((a, b) => b.total - a.total);
  }

  function progress(list) {
    const seen = list.filter(x => x.active && x.diff != null), up = seen.filter(x => x.diff > 0), down = seen.filter(x => x.diff < 0);
    if (!seen.length) return { answer: 'Trop tôt pour le dire', why: 'Il faut refaire un exercice dans le même cycle.', tone: '', rows: [] };
    const [answer, tone] = up.length > down.length ? ['Oui', 'up'] : down.length > up.length ? ['Pas en ce moment', 'down'] : ['Ça se maintient', ''];
    const why = 'Depuis le début du cycle : ' + up.length + ' en hausse, ' + down.length + ' en baisse, sur ' + seen.length + ' exercices.';
    return { answer, why, tone, rows: (tone === 'down' ? down : up.length ? up : seen).slice(0, 3) };
  }

  function rhythm(all) {
    const recent = all.filter(s => s.date >= iso(27));
    const weeks = all.length ? Math.min(4, Math.max(1, (Date.parse(iso(0)) - Date.parse(all[0].date)) / 864e5 / 7)) : 1;
    const per = recent.length / weeks;
    const GROUPS = [['les pecs', ['pecs']], ['le dos', ['back', 'traps', 'lower']], ['les épaules', ['delts']], ['les bras', ['biceps', 'triceps', 'forearms']], ['les jambes', ['quads', 'hams', 'glutes', 'calves', 'adductors']], ['les abdos', ['abs']]];
    const t = window.heritageMuscles?.totals(recent) || {};
    const least = GROUPS.map(([label, m]) => [label, m.reduce((n, k) => n + (t[k] || 0), 0)]).sort((a, b) => a[1] - b[1])[0];
    return recent.length ? { answer: fr(Math.round(per * 2) / 2) + ' séances par semaine', why: 'Sur 4 semaines. Ce que tu travailles le moins : ' + least[0] + '.', tone: '' }
      : { answer: 'Aucune séance ce mois-ci', why: 'Sur les 4 dernières semaines.', tone: '' };
  }

  function feeling(all) {
    const last = all.filter(s => s.form).slice(-3);
    if (!last.length) return { answer: 'Pas encore noté', why: 'Coche ta forme au début de tes séances.', tone: '' };
    const average = last.reduce((t, s) => t + s.form, 0) / last.length;
    const tired = last.length === 3 && last.every(s => s.form <= 2);
    return { answer: FORMS[Math.round(average) - 1], tone: average >= 3.5 ? 'up' : average <= 2.5 ? 'down' : '',
      why: tired ? 'Fatigué 3 séances de suite : pense à alléger.' : 'D’après ' + (last.length > 1 ? 'tes ' + last.length + ' dernières séances.' : 'ta dernière séance.') };
  }

  let root, body;
  function close() { root?.remove(); root = null; }
  function screen(title, back) {
    close();
    root = h('section', 'body-screen stats-screen'); root.setAttribute('role', 'dialog'); root.setAttribute('aria-label', title);
    const head = h('div', 'body-head'); head.append(btn('body-back', '‹', back || close, 'Retour'), h('h2', '', title), h('span'));
    body = h('div', 'body-content stats-page st-enter');
    root.append(head, body);
    document.body.append(root);
  }

  // Liste des exercices, 7 par page.
  function openProgress(page = 0) {
    screen('MES EXERCICES');
    const list = exercises(sessions());
    if (!list.length) { body.append(h('p', 'stats-empty', 'Tes exercices apparaîtront après ta première séance.')); return; }
    body.append(h('p', 'stats-hint', 'Ta meilleure série, comparée au début du même cycle. Touche un exercice.'));
    const pages = Math.ceil(list.length / 7);
    list.slice(page * 7, page * 7 + 7).forEach(x => {
      const row = btn('q-row', null, () => openExercise(x, page));
      row.append(h('b', '', name(x.name)), h('span', '', perf(x.last)), h('em', x.diff > 0 ? 'up' : x.diff < 0 ? 'down' : '', x.diff == null ? 'Pas encore comparable dans ce cycle' : change(x)));
      body.append(row);
    });
    if (pages > 1) {
      const pager = h('div', 'q-pager');
      const prev = btn('', '‹', () => openProgress(page - 1), 'Page précédente'), next = btn('', '›', () => openProgress(page + 1), 'Page suivante');
      prev.disabled = !page; next.disabled = page === pages - 1;
      pager.append(prev, h('span', '', (page + 1) + ' / ' + pages), next); body.append(pager);
    }
  }

  function openExercise(x, page) {
    screen('EXERCICE', () => openProgress(page));
    body.append(h('h3', '', name(x.name)), h('p', 'stats-big', perf(x.last)),
      h('p', 'stats-hint', 'Ta meilleure série à chaque séance' + (x.last.cycle ? ' du cycle ' + x.last.cycle : '') + '. Le graphique montre la charge.'));
    if (x.points.length < 2) body.append(h('p', 'stats-empty', 'La courbe apparaît après 2 séances dans ce cycle.'));
    else body.append(chart(x.points));
  }

  function chart(points) {
    const box = h('div', 'body-chart stats-chart');
    requestAnimationFrame(() => {
      const W = box.clientWidth, H = box.clientHeight;
      if (!W || !H) return;
      const NS = 'http://www.w3.org/2000/svg', svg = document.createElementNS(NS, 'svg');
      svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.setAttribute('role', 'img'); svg.setAttribute('aria-label', 'Charge la plus lourde par séance');
      const el = (tag, attrs, text) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); if (text != null) e.textContent = text; svg.append(e); return e; };
      const v = points.map(p => p.value), hi = Math.max(...v) + 2.5, lo = Math.max(0, Math.min(...v) - 2.5);
      const y = n => 8 + (hi - n) / (hi - lo) * (H - 30), x = i => 44 + i * (W - 52) / (points.length - 1);
      [hi - 2.5, lo + 2.5].forEach(g => { el('line', { x1: 40, x2: W, y1: y(g), y2: y(g), class: 'grid' }); el('text', { x: 0, y: y(g) + 3 }, fr(g) + ' kg'); });
      const line = el('polyline', { points: points.map((p, i) => x(i) + ',' + y(p.value)).join(' '), class: 'line' });
      points.forEach((p, i) => el('circle', { cx: x(i), cy: y(p.value), r: i === points.length - 1 ? 5 : 3, class: 'dot' }));
      el('text', { x: 40, y: H - 3 }, day(points[0].date)); el('text', { x: W, y: H - 3, 'text-anchor': 'end' }, day(points[points.length - 1].date));
      box.append(svg);
      if (!matchMedia('(prefers-reduced-motion: reduce)').matches) { const len = line.getTotalLength(); line.animate([{ strokeDasharray: len, strokeDashoffset: len }, { strokeDasharray: len, strokeDashoffset: 0 }], { duration: 900, easing: 'ease-out' }); }
      window.heritageScrub?.(svg, points.map((p, i) => ({ x: x(i), y: y(p.value), text: day(p.date) + ' · ' + perf(p) })));
    });
    return box;
  }

  function openMuscles() {
    screen('MUSCLES TRAVAILLÉS');
    const page = h('div', 'stats-page'); body.append(page);
    const draw = () => { page.replaceChildren(); window.heritageMuscles?.render(page, sessions(), draw); };
    draw();
  }

  // Forme cochée au début (horizontale) face à la note de la séance (verticale).
  function openFeeling() {
    screen('MA FORME');
    const both = sessions().filter(s => s.form && s.rating);
    if (!both.length) { body.append(h('p', 'stats-empty', 'Coche ta forme au début et ta note à la fin de tes séances : le graphique apparaîtra ici.')); return; }
    body.append(h('p', 'stats-hint', 'En bas, ta forme au début. À gauche, ta note de la séance. Plus le rond est gros, plus c’est arrivé souvent. La courbe montre ta note moyenne.'));
    body.append(matrix(both));
    const count = fn => both.filter(fn).length;
    [['Fatigué, mais bonne séance', count(s => s.form <= 2 && s.rating >= 4), 'up'],
      ['Fatigué, et mauvaise séance', count(s => s.form <= 2 && s.rating <= 2), 'down'],
      ['En forme, mais mauvaise séance', count(s => s.form >= 4 && s.rating <= 2), 'down'],
      ['En forme, et bonne séance', count(s => s.form >= 4 && s.rating >= 4), 'up']].forEach(([text, n, tone]) => {
      const row = h('div', 'q-row'); row.append(h('b', '', text), h('span', tone, n + ' fois')); body.append(row);
    });
  }

  function matrix(list) {
    const box = h('div', 'body-chart stats-chart form-chart');
    requestAnimationFrame(() => {
      const W = box.clientWidth, H = box.clientHeight;
      if (!W || !H) return;
      const NS = 'http://www.w3.org/2000/svg', svg = document.createElementNS(NS, 'svg');
      svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.setAttribute('role', 'img'); svg.setAttribute('aria-label', 'Note de la séance selon la forme au début');
      const el = (tag, attrs, text) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); if (text != null) e.textContent = text; svg.append(e); return e; };
      const left = 70, step = (W - left - 8) / 5, x = f => left + step * (f - .5), y = r => 8 + (5 - r) / 4 * (H - 36);
      ['Très mauvaise', 'Mauvaise', 'Correcte', 'Bonne', 'Très bonne'].forEach((t, i) => { el('line', { x1: left, x2: W, y1: y(i + 1), y2: y(i + 1), class: 'grid' }); el('text', { x: 0, y: y(i + 1) + 3 }, t); });
      ['Épuisé', 'Fatigué', 'Normal', 'En forme', 'Au top'].forEach((t, i) => el('text', { x: x(i + 1), y: H - 3, 'text-anchor': 'middle' }, t));
      const cells = {};
      list.forEach(s => { cells[s.form + '-' + s.rating] = (cells[s.form + '-' + s.rating] || 0) + 1; });
      Object.entries(cells).forEach(([key, n]) => { const [f, r] = key.split('-').map(Number); el('circle', { cx: x(f), cy: y(r), r: Math.min(12, 3 + 2 * Math.sqrt(n)), class: 'bubble' }); });
      const means = [1, 2, 3, 4, 5].map(f => { const of = list.filter(s => s.form === f); return of.length ? [x(f), y(of.reduce((t, s) => t + s.rating, 0) / of.length)] : null; }).filter(Boolean);
      if (means.length > 1) el('polyline', { points: means.map(p => p.join(',')).join(' '), class: 'line' });
      means.forEach(p => el('circle', { cx: p[0], cy: p[1], r: 3.5, class: 'dot' }));
      box.append(svg);
    });
    return box;
  }

  // Les trois questions, directement dans Progression.
  function inline() {
    const anchor = document.getElementById('openBody'); if (!anchor) return;
    let box = document.getElementById('statsInline');
    if (!box) { box = h('div'); box.id = 'statsInline'; anchor.after(box); }
    box.replaceChildren();
    if (document.body.dataset.view !== 'progression' || (document.body.dataset.progressTab || 'general') !== 'general') return;
    requestAnimationFrame(() => {
      const nav = document.querySelector('.nav-item');
      if (!box.isConnected || box.childElementCount || !box.getClientRects().length) return;
      const floor = nav ? nav.parentElement.getBoundingClientRect().top : innerHeight;
      const free = Math.floor(floor - box.getBoundingClientRect().top - 12);
      box.style.height = Math.max(0, free) + 'px';
      const all = sessions(), first = progress(exercises(all));
      [['EST-CE QUE JE PROGRESSE ?', first, () => openProgress()], ['EST-CE QUE JE M’ENTRAÎNE ASSEZ ?', rhythm(all), openMuscles], ['COMMENT JE ME SENS ?', feeling(all), openFeeling]].forEach(([question, r, open]) => {
        const card = btn('q-card ' + r.tone, null, open);
        card.append(h('small', '', question + '  ›'), h('strong', '', r.answer), h('span', '', r.why));
        r.rows?.forEach(x => { const line = h('i'); line.append(h('span', '', name(x.name)), h('b', '', change(x))); card.append(line); });
        box.append(card);
      });
      // Sur un petit écran, on retire le détail des exercices plutôt que de couper.
      const fits = () => [...box.children].reduce((t, c) => t + c.scrollHeight + 8, -8) <= box.clientHeight;
      const lines = [...box.querySelectorAll('.q-card i')];
      while (!fits() && lines.length) lines.pop().remove();
      box.classList.toggle('is-low', !fits());
    });
  }
  new MutationObserver(inline).observe(document.body, { attributes: true, attributeFilter: ['data-view', 'data-progress-tab'] });
  window.addEventListener('heritage-saved', inline);
  window.addEventListener('resize', inline);
  inline();

  document.addEventListener('click', e => { if (e.target.closest('.nav-item')) close(); });
})();
