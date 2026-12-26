/* HÉRITAGE — Statistiques : performance, tonnage et conditions des séances. */
(() => {
  const num = v => { const n = parseFloat(String(v ?? '').replace(',', '.')); return Number.isFinite(n) ? n : 0; };
  const h = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const btn = (cls, text, fn, label) => { const b = h('button', cls, text); b.type = 'button'; b.onclick = fn; if (label) b.setAttribute('aria-label', label); return b; };
  const fr = (n, d = 1) => n.toLocaleString('fr-FR', { maximumFractionDigits: d });
  const pct = n => (n > 0 ? '+' : n < 0 ? '−' : '') + fr(Math.abs(n)) + ' %';
  const mean = a => a.reduce((t, x) => t + x, 0) / a.length;
  const day = iso => String(iso).slice(8, 10) + '/' + String(iso).slice(5, 7);
  const EASE = 'cubic-bezier(.22,.8,.24,1)';
  const FORMS = ['Très fatigué', 'Fatigué', 'Normal', 'En forme', 'Très en forme'];
  const SLOTS = [['Matin (5 h – 11 h)', 5, 11], ['Midi (11 h – 14 h)', 11, 14], ['Après-midi (14 h – 18 h)', 14, 18], ['Soir (après 18 h)', 18, 29]];
  const slotOf = time => { if (!time) return null; let n = parseInt(time, 10); if (n < 5) n += 24; return SLOTS.find(s => n >= s[1] && n < s[2])?.[0] || null; };
  const placeKey = s => window.heritageGym?.placeKey(s) || '';
  const placeName = s => window.heritageGym?.placeName(s) || '';

  // Une charge maximale estimée (formule d'Epley, répétitions plafonnées à 15) par exercice et par séance.
  function sessions() {
    let raw = [];
    try { raw = JSON.parse(localStorage.getItem('heritage-overreaching-v2')) || []; } catch (e) {}
    const list = raw.map((s, i) => ({ s, i })).filter(x => x.s.kind !== 'running' && x.s.date)
      .sort((a, b) => a.s.date.localeCompare(b.s.date) || String(a.s.time || '').localeCompare(String(b.s.time || '')) || a.i - b.i).map(x => x.s);
    const last = {};
    return list.map(s => {
      const key = placeKey(s), best = {}, changes = {};
      let volume = 0;
      (s.items || []).forEach(item => {
        const sets = item.sets?.length ? item.sets : [item];
        sets.forEach(set => {
          const load = num(set.load), reps = num(set.reps);
          volume += load * reps + (window.heritageGym?.volume(set) || 0);
          if (load > 0 && reps > 0) best[item.name] = Math.max(best[item.name] || 0, load * (1 + Math.min(reps, 15) / 30));
        });
      });
      // Comparaison avec la fois précédente dans la même salle ; une séance sans salle vaut pour toutes.
      Object.entries(best).forEach(([name, value]) => {
        const past = last[name] || [];
        const before = [...past].reverse().find(p => !key || !p.key || p.key === key);
        if (before) changes[name] = Math.max(-20, Math.min(20, (value / before.value - 1) * 100));
        (last[name] = past).push({ key, value });
      });
      const all = Object.values(changes);
      return { ...s, key, best, changes, volume, score: all.length ? mean(all) : null };
    });
  }

  let root, body, tabs, tab = 'sum', period = 0, place = '', exercise = '', criterion = 0;
  const TABS = [['sum', 'BILAN'], ['curve', 'COURBE'], ['volume', 'TONNAGE'], ['by', 'CRITÈRES'], ['body', 'CORPS']];
  const PERIODS = [['4 SEM.', 28], ['3 MOIS', 91], ['TOUT', 0]];

  // Séances retenues par les filtres ; avec un exercice choisi, le score est celui de cet exercice.
  function filtered(all) {
    const days = PERIODS[period][1], from = days ? new Date(Date.now() - days * 864e5).toISOString().slice(0, 10) : '';
    return all.filter(s => s.date >= from && (!place || s.key === place) && (!exercise || s.best[exercise]))
      .map(s => exercise ? { ...s, score: s.changes[exercise] ?? null } : s);
  }

  function close() { root?.remove(); root = null; }
  function open(start) {
    close();
    period = 2; place = ''; exercise = ''; tab = start || 'sum';
    root = h('section', 'body-screen stats-screen'); root.setAttribute('role', 'dialog'); root.setAttribute('aria-label', 'Statistiques');
    const head = h('div', 'body-head'); head.append(btn('body-back', '‹', close, 'Retour'), h('h2', '', 'STATISTIQUES'), h('span'));
    tabs = h('div', 'body-tabs');
    TABS.forEach(([id, label]) => tabs.append(btn('', label, () => { tab = id; render(); })));
    body = h('div', 'body-content');
    root.append(head, tabs, body);
    document.body.append(root);
    render();
  }

  function select(label, options, value, change) {
    const s = h('select'); s.setAttribute('aria-label', label);
    options.forEach(([v, t]) => s.append(new Option(t, v)));
    s.value = value; s.onchange = () => { change(s.value); render(); };
    return s;
  }
  function render() {
    [...tabs.children].forEach((c, i) => c.classList.toggle('is-on', TABS[i][0] === tab));
    body.replaceChildren();
    const all = sessions(), places = new Map(), names = new Set();
    all.forEach(s => { if (s.key) places.set(s.key, placeName(s)); Object.keys(s.best).forEach(n => names.add(n)); });
    if (tab === 'body' && window.heritageMuscles) {
      const page = h('div', 'stats-page st-enter'); body.append(page);
      window.heritageMuscles.render(page, all, render);
      return;
    }
    const ranges = h('div', 'body-ranges');
    PERIODS.forEach(([label], i) => ranges.append(btn(i === period ? 'is-on' : '', label, () => { period = i; render(); })));
    const filters = h('div', 'stats-filters');
    filters.append(select('Salle', [['', 'Toutes les salles'], ...places], place, v => { place = v; }),
      select('Exercice', [['', 'Tous les exercices'], ...[...names].sort((a, b) => a.localeCompare(b, 'fr')).map(n => [n, window.heritageNotes?.label(n) ?? n])], exercise, v => { exercise = v; }));
    const page = h('div', 'stats-page st-enter');
    body.append(ranges, filters, page);
    const list = filtered(all);
    if (!list.length) { page.append(h('p', 'stats-empty', 'Aucune séance enregistrée avec ces filtres.')); return; }
    ({ sum, curve, volume: tonnage, by })[tab](page, list);
  }

  const groups = (list, label) => {
    const map = new Map();
    list.forEach(s => { const k = label(s); if (k == null) return; (map.get(k) || map.set(k, []).get(k)).push(s); });
    return map;
  };
  const scores = list => list.map(s => s.score).filter(x => x != null);

  // Diagnostic partagé entre le Bilan et l'aperçu de Progression.
  function verdict(list) {
    const scored = scores(list), recent = scored.slice(-4);
    let state = 'Pas assez de données', tone = '', why = 'Il faut 6 séances comparables, tu en as ' + scored.length + '.';
    if (scored.length >= 6) {
      const m = mean(recent);
      [state, tone] = m > .5 ? ['En progression', 'up'] : m < -.5 ? ['En baisse', 'down'] : ['Stable', ''];
      why = 'Tes 4 dernières séances comparables : ' + pct(m) + ' en moyenne par rapport à la fois précédente.' + (scored.length < 10 ? ' Tendance à confirmer.' : '');
    }
    return { state, tone, why, short: scored.length >= 6 ? pct(mean(recent)) : scored.length + ' / 6 séances' };
  }

  function sum(page, list) {
    const { state, tone, why } = verdict(list);
    const card = h('div', 'stats-state ' + tone); card.append(h('strong', '', state), h('p', '', why)); page.append(card);
    const forms = list.filter(s => s.form).slice(-3);
    if (forms.length === 3 && forms.every(s => s.form <= 2)) page.append(h('p', 'stats-alert', 'Fatigue signalée sur tes 3 dernières séances : pense à alléger.'));
    const slots = [...groups(list.filter(s => s.score != null), s => slotOf(s.time))].filter(([, l]) => l.length >= 3).map(([k, l]) => [k, mean(scores(l))]).sort((a, b) => b[1] - a[1]);
    const felt = list.map((s, i) => ({ s, i })).filter(x => x.s.form).sort((a, b) => String(a.s.date).localeCompare(String(b.s.date)) || b.i - a.i).slice(-14);
    const shape = h('div', 'stats-form'), bars = h('div', 'stats-form-bars');
    shape.append(h('small', '', 'MA FORME'), h('em', '', felt.length ? FORMS[felt[felt.length - 1].s.form - 1] : 'À cocher au début de tes séances'));
    for (const { s } of felt) { const b = h('i', s.form <= 2 ? 'is-low' : s.form >= 4 ? 'is-high' : ''); b.style.height = s.form * 20 + '%'; b.title = String(s.date).slice(8, 10) + '/' + String(s.date).slice(5, 7) + ' · ' + FORMS[s.form - 1]; bars.append(b); }
    if (felt.length) shape.append(bars);
    page.append(shape);
    const grid = h('div', 'stats-grid');
    const tile = (label, value, hint) => { const t = h('div'); t.append(h('small', '', label), h('b', '', value)); if (hint) t.append(h('em', '', hint)); grid.append(t); };
    tile('SÉANCES', String(list.length));
    tile('TONNAGE MOYEN', fr(mean(list.map(s => s.volume)), 0) + ' kg');
    const rated = list.filter(s => s.rating);
    tile('TA NOTE', rated.length ? fr(mean(rated.map(s => s.rating))) + ' / 5' : '—');
    const timed = list.filter(s => s.duration);
    tile('DURÉE MOYENNE', timed.length ? Math.round(mean(timed.map(s => s.duration))) + ' min' : '—');
    page.append(grid);
    const best = h('div', 'stats-best');
    best.append(h('small', '', 'TON MEILLEUR CRÉNEAU'), h('b', '', slots.length >= 2 ? slots[0][0] : 'Pas encore assez de données'),
      h('em', '', slots.length >= 2 ? pct(slots[0][1]) + ' en moyenne' : 'Il faut 3 séances sur au moins 2 créneaux.'));
    page.append(best);
  }

  // Graphique SVG dessiné à la taille de la zone disponible.
  function chart(points, bars, unit, live) {
    const box = h('div', 'body-chart stats-chart');
    requestAnimationFrame(() => {
      const W = box.clientWidth, H = box.clientHeight;
      if (!W || !H) return;
      const NS = 'http://www.w3.org/2000/svg', svg = document.createElementNS(NS, 'svg');
      svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.setAttribute('role', 'img'); svg.setAttribute('aria-label', unit);
      const el = (tag, attrs, text) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); if (text != null) e.textContent = text; svg.append(e); };
      const v = points.map(p => p.value), hi = bars ? Math.max(1, ...v) * 1.08 : Math.ceil(Math.max(...v) + 1), lo = bars ? 0 : Math.floor(Math.min(...v) - 1);
      const L = 40, R = 8, T = 8, B = 18, y = n => T + (hi - n) / (hi - lo || 1) * (H - T - B);
      [hi, (hi + lo) / 2, lo].forEach(g => { el('line', { x1: L, x2: W - R, y1: y(g), y2: y(g), class: 'grid' }); el('text', { x: 0, y: y(g) + 3 }, bars && g >= 1000 ? fr(g / 1000) + ' t' : fr(g, 0)); });
      const step = (W - L - R) / points.length;
      const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
      const x = i => bars ? L + step * (i + .5) : points.length === 1 ? (L + W - R) / 2 : L + 6 + i * (W - L - R - 12) / (points.length - 1);
      if (bars) points.forEach((p, i) => { const w = Math.min(34, step * .7); el('rect', { x: x(i) - w / 2, y: y(p.value), width: w, height: Math.max(0, y(0) - y(p.value)), rx: 3, class: i === points.length - 1 ? 'bar is-last' : 'bar' });
        const rect = svg.lastChild; if (p.color) rect.style.fill = p.color;
        if (live && !calm) { rect.style.transformOrigin = `0 ${y(0)}px`; rect.animate([{ transform: 'scaleY(0)' }, { transform: 'scaleY(1)' }], { duration: 550, delay: i * 40, easing: EASE, fill: 'backwards' }); } });
      else {
        const line = points.map((p, i) => x(i) + ',' + y(p.value)).join(' ');
        if (live && points.length > 1) { el('polygon', { points: `${x(0)},${H - B} ${line} ${x(points.length - 1)},${H - B}`, class: 'area' }); if (!calm) svg.lastChild.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 900, fill: 'backwards' }); }
        if (points.length > 1) {
          el('polyline', { points: line, class: 'line' });
          if (live && !calm) { const path = svg.lastChild; requestAnimationFrame(() => { const len = path.getTotalLength(); path.animate([{ strokeDasharray: len, strokeDashoffset: len }, { strokeDasharray: len, strokeDashoffset: 0 }], { duration: 900, easing: EASE }); }); }
        }
        let best = v[0];
        points.forEach((p, i) => {
          const record = live && i && p.value > best + .01; if (record) best = p.value;
          el('circle', { cx: x(i), cy: y(p.value), r: i === points.length - 1 ? 5 : record ? 3.5 : points.length > 40 ? 1.5 : 3, class: record ? 'dot is-record' : 'dot' });
          if (live && !calm) svg.lastChild.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 300, delay: 900 * i / points.length, fill: 'backwards' });
        });
      }
      el('text', { x: L, y: H - 3 }, day(points[0].date));
      if (points.length > 1) el('text', { x: W - R, y: H - 3, 'text-anchor': 'end' }, day(points[points.length - 1].date));
      box.append(svg);
      const full = iso => String(iso).slice(8, 10) + '/' + String(iso).slice(5, 7);
      window.heritageScrub?.(svg, points.map((p, i) => ({ x: x(i), y: y(p.value), text: (bars ? 'Sem. du ' : '') + full(p.date) + ' · ' + fr(p.value, bars ? 0 : 1) + (bars || unit.includes('kg') ? ' kg' : '') })));
    });
    return box;
  }

  function curve(page, list) {
    let points, title, hint;
    if (exercise) {
      points = list.map(s => ({ date: s.date, value: s.best[exercise] }));
      title = 'Charge maximale estimée (kg)'; hint = 'Calculée à partir de ta meilleure série.';
    } else {
      let index = 100;
      points = list.filter(s => s.score != null).map(s => ({ date: s.date, value: index *= 1 + s.score / 100 }));
      title = 'Indice de performance'; hint = 'Base 100. Il monte quand tu fais mieux que la fois précédente.';
    }
    if (points.length < 2) { page.append(h('p', 'stats-empty', 'Pas encore assez de données : il faut 2 séances comparables pour tracer la courbe.')); return; }
    const first = points[0].value, now = points[points.length - 1].value;
    page.append(h('h3', '', title), h('p', 'stats-big', fr(now) + '  ·  ' + pct((now / first - 1) * 100)), chart(points, false, title, true), h('p', 'stats-hint', hint + ' Points dorés : tes records.'));
  }

  function tonnage(page, list) {
    const monday = iso => { const d = new Date(iso + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() - (d.getUTCDay() + 6) % 7); return d.toISOString().slice(0, 10); };
    const value = s => !exercise ? s.volume : (s.items || []).filter(x => x.name === exercise).reduce((t, x) => t + (x.sets?.length ? x.sets : [x]).reduce((n, set) => n + num(set.load) * num(set.reps) + (window.heritageGym?.volume(set) || 0), 0), 0);
    const weeks = new Map(), cycles = new Map(), colors = window.heritageCycles?.colors || {};
    list.forEach(s => {
      const k = monday(s.date), cycle = Object.keys(colors).find(n => (String(s.phase || '') + ' ' + String(s.title || '')).includes(n));
      weeks.set(k, (weeks.get(k) || 0) + value(s)); if (cycle) cycles.set(k, cycle);
    });
    // Les semaines sans séance restent visibles, à zéro.
    const keys = [...weeks.keys()].sort(), points = [];
    for (let d = new Date(keys[0] + 'T12:00:00Z'); d.toISOString().slice(0, 10) <= keys[keys.length - 1]; d.setUTCDate(d.getUTCDate() + 7)) { const k = d.toISOString().slice(0, 10); points.push({ date: k, value: weeks.get(k) || 0, color: colors[cycles.get(k)], cycle: cycles.get(k) }); }
    const shown = points.slice(-16);
    page.append(h('h3', '', 'Tonnage par semaine'), h('p', 'stats-big', fr(shown[shown.length - 1].value, 0) + ' kg'), chart(shown, true, 'Tonnage par semaine', true));
    const legend = h('div', 'stats-legend');
    [...new Set(shown.map(p => p.cycle).filter(Boolean))].forEach(n => { const item = h('span'), dot = h('i'); dot.style.background = colors[n]; item.append(dot, n); legend.append(item); });
    if (legend.childElementCount) page.append(legend);
    page.append(h('p', 'stats-hint', 'Charge × répétitions, à la couleur du cycle.'));
  }

  const CRITERIA = [
    ['HEURE', s => slotOf(s.time), SLOTS.map(s => s[0])],
    ['FORME', s => s.form ? FORMS[s.form - 1] : null, FORMS],
    ['PRE-WO', s => s.preworkout === undefined ? null : s.preworkout ? 'Avec pre-workout' : 'Sans pre-workout', ['Avec pre-workout', 'Sans pre-workout']],
    ['SALLE', s => placeName(s) || null, null],
    ['DURÉE', s => !s.duration ? null : s.duration < 60 ? 'Moins d’1 h' : s.duration <= 75 ? '1 h à 1 h 15' : 'Plus d’1 h 15', ['Moins d’1 h', '1 h à 1 h 15', 'Plus d’1 h 15']]
  ];
  function by(page, list) {
    const chips = h('div', 'body-ranges');
    CRITERIA.forEach(([label], i) => chips.append(btn(i === criterion ? 'is-on' : '', label, () => { criterion = i; render(); })));
    const [, label, order] = CRITERIA[criterion], map = groups(list, label);
    const keys = (order ? order.filter(k => map.has(k)) : [...map.keys()]).slice(0, 5);
    page.append(chips);
    if (!keys.length) { page.append(h('p', 'stats-empty', 'Aucune séance avec cette information. Elle se remplit à partir de tes prochaines séances.')); return; }
    const top = Math.max(1, ...keys.map(k => Math.abs(scores(map.get(k)).length ? mean(scores(map.get(k))) : 0)));
    const rows = h('div', 'stats-rows');
    keys.forEach(k => {
      const group = map.get(k), values = scores(group), m = values.length ? mean(values) : null, rated = group.filter(s => s.rating);
      const row = h('div', 'stats-row' + (values.length < 3 ? ' is-thin' : ''));
      const bar = h('i'), fill = h('span', m < 0 ? 'is-down' : ''); fill.style.width = (m == null ? 0 : Math.abs(m) / top * 100) + '%'; bar.append(fill);
      row.append(h('b', '', k), h('strong', '', m == null ? '—' : pct(m)), bar,
        h('small', '', group.length + (group.length > 1 ? ' séances' : ' séance') + (rated.length ? ' · note ' + fr(mean(rated.map(s => s.rating))) + '/5' : '') + (values.length < 3 ? ' · peu de données' : '')));
      rows.append(row);
    });
    page.append(rows, h('p', 'stats-hint', 'Progression moyenne par rapport à la fois précédente.'));
  }

  // Aperçu visible dès l'arrivée dans Progression, sous Mensurations ; il occupe la place restante.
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
      box.style.height = Math.max(0, Math.min(free, 430)) + 'px';
      box.classList.toggle('is-low', free < 190);
      const all = sessions(), { state, tone, short } = verdict(all);
      const head = btn('stats-state ' + tone, null, () => open('sum'), 'Ouvrir le bilan');
      head.append(h('strong', '', state), h('span', '', short + ' ›'));
      const grid = h('div', 'inline-grid');
      const left = h('div', 'inline-tile'), right = h('div', 'inline-tile');
      let index = 100;
      const points = all.filter(s => s.score != null).map(s => ({ date: s.date, value: index *= 1 + s.score / 100 }));
      left.append(btn('', 'PERFORMANCE ›', () => open('curve')));
      left.append(points.length > 1 ? chart(points, false, 'Indice de performance') : h('p', '', 'La courbe apparaît après 2 séances comparables.'));
      right.append(btn('', 'MUSCLES · 4 SEM. ›', () => open('body')));
      const body = btn('inline-body', null, () => open('body'), 'Voir les muscles travaillés');
      window.heritageMuscles?.render(body, all, () => {}, true);
      right.append(body);
      grid.append(left, right);
      box.append(head, grid);
    });
  }
  new MutationObserver(inline).observe(document.body, { attributes: true, attributeFilter: ['data-view', 'data-progress-tab'] });
  window.addEventListener('heritage-saved', inline);
  window.addEventListener('resize', inline);
  inline();

  document.addEventListener('click', e => {
    if (e.target.closest('#openStats')) open();
    else if (e.target.closest('.nav-item')) close();
  });
})();
