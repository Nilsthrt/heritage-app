/* HÉRITAGE — Statistiques : performance, tonnage et conditions des séances. */
(() => {
  const num = v => { const n = parseFloat(String(v ?? '').replace(',', '.')); return Number.isFinite(n) ? n : 0; };
  const h = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const btn = (cls, text, fn, label) => { const b = h('button', cls, text); b.type = 'button'; b.onclick = fn; if (label) b.setAttribute('aria-label', label); return b; };
  const fr = (n, d = 1) => n.toLocaleString('fr-FR', { maximumFractionDigits: d });
  const pct = n => (n > 0 ? '+' : n < 0 ? '−' : '') + fr(Math.abs(n)) + ' %';
  const mean = a => a.reduce((t, x) => t + x, 0) / a.length;
  const day = iso => String(iso).slice(8, 10) + '/' + String(iso).slice(5, 7);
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
  const TABS = [['sum', 'BILAN'], ['curve', 'PROGRÈS'], ['volume', 'VOLUME'], ['body', 'MUSCLES'], ['shape', 'FORME']];
  let bodyView = 'radar', shapeView = 'curve';
  const toggle = (options, value, change) => { const row = h('div', 'body-ranges'); options.forEach(([id, label]) => row.append(btn(id === value ? 'is-on' : '', label, () => { change(id); render(); }))); return row; };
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
      const page = h('div', 'stats-page st-enter');
      body.append(toggle([['radar', 'RADAR'], ['figure', 'CORPS']], bodyView, v => { bodyView = v; }), page);
      if (bodyView === 'radar') radar(page, all); else window.heritageMuscles.render(page, all, render);
      return;
    }
    const ranges = h('div', 'body-ranges');
    PERIODS.forEach(([label], i) => ranges.append(btn(i === period ? 'is-on' : '', label, () => { period = i; render(); })));
    const filters = h('div', 'stats-filters');
    filters.append(select('Salle', [['', 'Toutes les salles'], ...places], place, v => { place = v; }),
      select('Exercice', [['', 'Tous les exercices'], ...[...names].sort((a, b) => a.localeCompare(b, 'fr')).map(n => [n, window.heritageNotes?.label(n) ?? n])], exercise, v => { exercise = v; }));
    const page = h('div', 'stats-page st-enter');
    if (tab === 'shape') body.append(toggle([['curve', 'COURBE'], ['by', 'CONDITIONS']], shapeView, v => { shapeView = v; }));
    body.append(ranges, filters, page);
    const list = filtered(all);
    if (!list.length) { page.append(h('p', 'stats-empty', 'Aucune séance enregistrée avec ces filtres.')); return; }
    ({ sum, curve, volume: tonnage, shape: shapeView === 'by' ? by : shape })[tab](page, list);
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
  function chart(points, bars, unit) {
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
      const x = i => bars ? L + step * (i + .5) : points.length === 1 ? (L + W - R) / 2 : L + 6 + i * (W - L - R - 12) / (points.length - 1);
      if (bars) points.forEach((p, i) => { const w = Math.min(34, step * .7); el('rect', { x: x(i) - w / 2, y: y(p.value), width: w, height: Math.max(0, y(0) - y(p.value)), rx: 3, class: i === points.length - 1 ? 'bar is-last' : 'bar' }); });
      else {
        if (points.length > 1) el('polyline', { points: points.map((p, i) => x(i) + ',' + y(p.value)).join(' '), class: 'line' });
        points.forEach((p, i) => el('circle', { cx: x(i), cy: y(p.value), r: i === points.length - 1 ? 5 : points.length > 40 ? 1.5 : 3, class: 'dot' }));
      }
      el('text', { x: L, y: H - 3 }, day(points[0].date));
      if (points.length > 1) el('text', { x: W - R, y: H - 3, 'text-anchor': 'end' }, day(points[points.length - 1].date));
      box.append(svg);
      const full = iso => String(iso).slice(8, 10) + '/' + String(iso).slice(5, 7);
      window.heritageScrub?.(svg, points.map((p, i) => ({ x: x(i), y: y(p.value), text: (bars ? 'Sem. du ' : '') + full(p.date) + ' · ' + fr(p.value, bars ? 0 : 1) + (bars || unit.includes('kg') ? ' kg' : '') })));
    });
    return box;
  }

  const C = () => window.heritageCharts;
  const cycleOf = s => Object.keys(window.heritageCycles?.colors || {}).find(n => (String(s.phase || '') + ' ' + String(s.title || '')).includes(n)) || '';

  // Progression : une courbe, les records en or.
  function curve(page, list) {
    let points, title;
    if (exercise) {
      points = list.map(s => ({ date: s.date, value: s.best[exercise] }));
      title = 'Charge maximale estimée';
    } else {
      let index = 100;
      points = list.filter(s => s.score != null).map(s => ({ date: s.date, value: index *= 1 + s.score / 100 }));
      title = 'Indice de performance · base 100';
    }
    if (points.length < 2) { page.append(h('p', 'stats-empty', 'Pas encore assez de données : il faut 2 séances comparables pour tracer la courbe.')); return; }
    const { S, header, count, area, cards, scrub, path, fade } = C();
    const unit = exercise ? ' kg' : '', first = points[0].value, now = points[points.length - 1].value;
    const top = header('', title), rest = () => { top.text.textContent = title; };
    let record = first; const records = new Set();
    points.forEach((p, i) => { if (i && p.value > record + .01) { records.add(i); record = p.value; } });
    const box = area(title, (svg, W, H) => {
      const v = points.map(p => p.value), hi = Math.max(...v), lo = Math.min(...v), pad = (hi - lo) * .15 || 2;
      const y = n => 8 + (hi + pad - n) / (hi - lo + 2 * pad) * (H - 30), xs = points.map((p, i) => 8 + i * (W - 16) / (points.length - 1));
      [hi, lo].forEach(g => { S('line', { x1: 0, x2: W, y1: y(g), y2: y(g), class: 'st-grid' }, svg); S('text', { x: 0, y: y(g) - 4 }, svg, fr(g)); });
      const pts = points.map((p, i) => [xs[i], y(p.value)]);
      fade(S('path', { d: 'M' + pts.map(a => a.join(' ')).join(' L') + ` L${W - 8} ${H - 16} L8 ${H - 16} Z`, class: 'st-fill' }, svg), 500);
      path(svg, pts, 'st-line');
      records.forEach(i => fade(S('circle', { cx: xs[i], cy: pts[i][1], r: 3.5, class: 'st-record' }, svg), 900 * i / points.length));
      fade(S('circle', { cx: xs[xs.length - 1], cy: pts[pts.length - 1][1], r: 5.5, class: 'st-last' }, svg), 800);
      S('text', { x: 0, y: H - 2 }, svg, day(points[0].date)); S('text', { x: W, y: H - 2, 'text-anchor': 'end' }, svg, day(points[points.length - 1].date));
      scrub(svg, H - 16, xs, i => { top.value.dataset.token = ''; top.value.textContent = fr(points[i].value) + unit; top.text.textContent = day(points[i].date) + (records.has(i) ? ' · record' : ''); },
        () => { top.value.textContent = fr(now) + unit; rest(); });
    });
    page.append(top.box, box, cards([[fr(Math.max(...points.map(p => p.value))) + unit, 'RECORD'], [pct((now / first - 1) * 100), 'SUR LA PÉRIODE']]));
    count(top.value, now, n => fr(n) + unit);
  }

  // Volume : tonnage par semaine, couleur du cycle.
  function tonnage(page, list) {
    const monday = iso => { const d = new Date(iso + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() - (d.getUTCDay() + 6) % 7); return d.toISOString().slice(0, 10); };
    const value = s => !exercise ? s.volume : (s.items || []).filter(x => x.name === exercise).reduce((t, x) => t + (x.sets?.length ? x.sets : [x]).reduce((n, set) => n + num(set.load) * num(set.reps) + (window.heritageGym?.volume(set) || 0), 0), 0);
    const weeks = new Map(), cycles = new Map();
    list.forEach(s => { const k = monday(s.date); weeks.set(k, (weeks.get(k) || 0) + value(s)); if (cycleOf(s)) cycles.set(k, cycleOf(s)); });
    // Les semaines sans séance restent visibles, à zéro.
    const keys = [...weeks.keys()].sort(), points = [];
    for (let d = new Date(keys[0] + 'T12:00:00Z'); d.toISOString().slice(0, 10) <= keys[keys.length - 1]; d.setUTCDate(d.getUTCDate() + 7)) { const k = d.toISOString().slice(0, 10); points.push({ date: k, value: weeks.get(k) || 0, cycle: cycles.get(k) || '' }); }
    const shown = points.slice(-16), last = shown[shown.length - 1], prev = shown[shown.length - 2];
    const { S, header, count, area, cards, scrub, grow } = C();
    const tons = n => fr(n / 1000) + ' t', color = p => window.heritageCycles?.colors[p.cycle] || '#4d8dff';
    const title = 'Tonnage de la dernière semaine', top = header('', title);
    const box = area('Tonnage par semaine', (svg, W, H) => {
      const hi = Math.max(1, ...shown.map(p => p.value)), step = W / shown.length, base = H - 16;
      const xs = shown.map((p, i) => step * (i + .5)), w = Math.min(30, step * .66);
      shown.forEach((p, i) => { const height = p.value / hi * (base - 8); const bar = S('rect', { x: xs[i] - w / 2, y: base - height, width: w, height, rx: 5, fill: color(p), opacity: i === shown.length - 1 ? 1 : .65 }, svg); grow(bar, base, i * 45); });
      S('text', { x: 0, y: H - 2 }, svg, day(shown[0].date)); S('text', { x: W, y: H - 2, 'text-anchor': 'end' }, svg, day(last.date));
      scrub(svg, base, xs, i => { top.value.dataset.token = ''; top.value.textContent = tons(shown[i].value); top.text.textContent = 'Semaine du ' + day(shown[i].date) + (shown[i].cycle ? ' · ' + shown[i].cycle : ''); },
        () => { top.value.textContent = tons(last.value); top.text.textContent = title; });
    });
    const legend = h('div', 'st-legend');
    [...new Set(shown.map(p => p.cycle).filter(Boolean))].forEach(n => { const item = h('span'), dot = h('i'); dot.style.background = window.heritageCycles.colors[n]; item.append(dot, n); legend.append(item); });
    const active = shown.filter(p => p.value > 0);
    page.append(top.box, box);
    if (legend.childElementCount) page.append(legend);
    page.append(cards([[prev?.value ? pct((last.value / prev.value - 1) * 100) : '—', 'CONTRE LA SEMAINE D’AVANT'], [tons(mean(active.map(p => p.value))), 'MOYENNE PAR SEMAINE']]));
    count(top.value, last.value, tons);
  }

  // Forme : ressenti en haut, performance de la même séance en dessous.
  function shape(page, list) {
    const rows = list.filter(s => s.form).slice(-20);
    if (rows.length < 2) { page.append(h('p', 'stats-empty', 'Coche ta forme au début de 2 séances pour voir la courbe.')); return; }
    const { S, header, count, area, cards, scrub, path, grow, fade } = C();
    const last = rows[rows.length - 1], title = 'Forme à la dernière séance', top = header('', title);
    const box = area('Forme et performance par séance', (svg, W, H) => {
      const xs = rows.map((s, i) => 10 + i * (W - 20) / (rows.length - 1)), split = H * .56, zero = split + (H - 16 - split) / 2 + 6;
      const y = f => 18 + (5 - f) / 4 * (split - 28);
      S('text', { x: 0, y: 9 }, svg, 'FORME'); S('text', { x: 0, y: split + 6 }, svg, 'PERFORMANCE');
      [5, 3, 1].forEach(g => S('line', { x1: 0, x2: W, y1: y(g), y2: y(g), class: 'st-grid' }, svg));
      path(svg, rows.map((s, i) => [xs[i], y(s.form)]), 'st-line');
      rows.forEach((s, i) => fade(S('circle', { cx: xs[i], cy: y(s.form), r: 4, fill: s.form <= 2 ? '#e0344a' : s.form >= 4 ? '#3fcf72' : '#8fa3bf' }, svg), 900 * i / rows.length));
      S('line', { x1: 0, x2: W, y1: zero, y2: zero, class: 'st-grid' }, svg);
      const hi = Math.max(1, ...rows.map(s => Math.abs(s.score || 0))), w = Math.min(14, (W - 20) / rows.length * .6), room = (H - 16 - split) / 2 - 8;
      rows.forEach((s, i) => { if (s.score == null) return; const height = Math.max(2, Math.abs(s.score) / hi * room); grow(S('rect', { x: xs[i] - w / 2, y: s.score < 0 ? zero : zero - height, width: w, height, rx: 3, fill: s.score < 0 ? '#e0344a' : '#4d8dff' }, svg), zero, i * 35); });
      S('text', { x: 0, y: H - 2 }, svg, day(rows[0].date)); S('text', { x: W, y: H - 2, 'text-anchor': 'end' }, svg, day(last.date));
      scrub(svg, H - 16, xs, i => { const s = rows[i]; top.value.dataset.token = ''; top.value.textContent = s.form + ' / 5'; top.text.textContent = day(s.date) + ' · ' + FORMS[s.form - 1] + (s.score == null ? '' : ' · ' + pct(s.score)); },
        () => { top.value.textContent = last.form + ' / 5'; top.text.textContent = title; });
    });
    const good = scores(rows.filter(s => s.form >= 4)), bad = scores(rows.filter(s => s.form <= 2));
    page.append(top.box, box, cards([[fr(mean(rows.map(s => s.form))) + ' / 5', 'FORME MOYENNE'], [good.length ? pct(mean(good)) : '—', 'PERF. LES BONS JOURS'], [bad.length ? pct(mean(bad)) : '—', 'PERF. LES JOURS FATIGUÉS']]));
    count(top.value, last.form, n => Math.round(n) + ' / 5');
  }

  // Muscles : radar des séries par semaine, 4 dernières semaines contre les 4 d'avant.
  const GROUPS = [['Pecs', ['pecs']], ['Dos', ['back', 'traps', 'lower']], ['Épaules', ['delts']], ['Bras', ['biceps', 'triceps', 'forearms']], ['Jambes', ['quads', 'hams', 'glutes', 'calves', 'adductors']], ['Abdos', ['abs']]];
  function radar(page, all) {
    const iso = back => { const d = new Date(Date.now() - back * 864e5); return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10); };
    const sum = (from, to) => { const t = window.heritageMuscles.totals(all.filter(s => s.date >= from && s.date <= to)); return GROUPS.map(([, m]) => m.reduce((n, k) => n + (t[k] || 0), 0) / 4); };
    const now = sum(iso(27), iso(0)), old = sum(iso(55), iso(28));
    const total = a => a.reduce((n, v) => n + v, 0);
    if (!total(now) && !total(old)) { page.append(h('p', 'stats-empty', 'Aucune série enregistrée sur les 8 dernières semaines.')); return; }
    const { S, header, count, area, cards } = C();
    const top = header('', 'Séries par semaine · 4 dernières semaines');
    const box = area('Séries par semaine et par groupe : ' + GROUPS.map(([n], i) => n + ' ' + fr(now[i])).join(', '), (svg, W, H) => {
      const cx = W / 2, cy = H / 2, R = Math.max(30, Math.min(W / 2 - 80, H / 2 - 22)), hi = Math.max(1, ...now, ...old);
      const at = (i, r) => { const a = i * Math.PI / 3 - Math.PI / 2; return [cx + Math.cos(a) * r, cy + Math.sin(a) * r]; };
      const poly = v => v.map((n, i) => at(i, n / hi * R).join(',')).join(' ');
      [1 / 3, 2 / 3, 1].forEach(k => S('polygon', { points: GROUPS.map((g, i) => at(i, k * R).join(',')).join(' '), class: 'st-web' }, svg));
      GROUPS.forEach(([name], i) => { const [x, y] = at(i, R + 14), anchor = Math.abs(x - cx) < 5 ? 'middle' : x > cx ? 'start' : 'end'; S('text', { x, y: y + (y < cy - R ? 0 : 4), 'text-anchor': anchor, class: 'st-name' }, svg, name + ' ' + fr(now[i])); });
      if (total(old)) S('polygon', { points: poly(old), class: 'st-old' }, svg);
      const shape = S('polygon', { points: poly(now), class: 'st-now' }, svg);
      shape.style.transformOrigin = `${cx}px ${cy}px`;
      if (!matchMedia('(prefers-reduced-motion: reduce)').matches) shape.animate([{ transform: 'scale(0)' }, { transform: 'scale(1)' }], { duration: 700, easing: 'cubic-bezier(.22,.8,.24,1)' });
    });
    const order = GROUPS.map(([n], i) => [n, now[i]]).sort((a, b) => b[1] - a[1]);
    page.append(top.box, box, h('p', 'stats-hint', 'En pointillés : les 4 semaines d’avant.'), cards([[order[0][0], 'LE PLUS TRAVAILLÉ'], [order[order.length - 1][0], 'LE MOINS TRAVAILLÉ']]));
    count(top.value, total(now), n => fr(n, 0));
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
