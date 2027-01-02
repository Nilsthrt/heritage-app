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

  // Répétitions, tempo et techniques changent d'un cycle à l'autre : on ne compare qu'à l'intérieur d'un même passage.
  // « Overreaching 1 » et « Overreaching » sont deux passages ; une séance libre ne se compare qu'à la même séance.
  const cycleOf = s => { const base = String(s.phase || '').split(' · ')[0].trim(); return base === 'Séance libre' || !base ? String(s.title || '') : base; };
  const weekOf = s => num(/· S(\d+)/.exec(String(s.phase || ''))?.[1]);
  const perf = p => fr(p.value) + ' kg × ' + p.reps;
  function change(x) {
    if (x.diff == null) return 'nouveau';
    const kg = x.last.value - x.ref.value, reps = x.last.reps - x.ref.reps;
    const parts = [kg && (kg > 0 ? '+' : '−') + fr(Math.abs(kg)) + ' kg', reps && (reps > 0 ? '+' : '−') + Math.abs(reps) + ' rép.'].filter(Boolean);
    return parts.join(', ') || 'identique';
  }

  // Fourchette de répétitions prévue (« 3 × 10-12 · RIR 2 » → 10 à 12). Rien pour les durées et les séries fractionnées.
  window.heritageReps = range;
  function range(target) {
    let text = String(target ?? '').split('·')[0];
    if (/\(|sec|\d\s*s\b/i.test(text)) return null;
    if (text.includes('×')) text = text.split('×')[1];
    const found = /(\d+)(?:\s*[-–]\s*(\d+))?/.exec(text);
    return found ? [Number(found[1]), Number(found[2] || found[1])] : null;
  }

  // Meilleure série de chaque séance, par exercice ; départ = première fois dans ce passage du cycle (même salle).
  function exercises(all) {
    const map = new Map();
    // Les séances deload sont allégées exprès : elles ne font pas baisser la progression.
    all.filter(s => !/deload/i.test(s.title || '')).forEach(s => {
      const best = {};
      (s.items || []).filter(item => !item.moved).forEach(item => {
        const plan = range(item.target);
        (item.sets?.length ? item.sets : [item]).forEach(set => {
          const value = num(set.load), reps = num(set.reps);
          // Sous les répétitions prévues, la série ne compte pas ; au-dessus, chaque répétition compte.
          if (plan && reps < plan[0]) return;
          const score = value * (1 + Math.min(reps, plan ? 30 : 15) / 30);
          if (value > 0 && reps > 0 && score > (best[item.name]?.score || 0)) best[item.name] = { value, reps, score };
        });
      });
      const place = window.heritageGym?.placeKey(s) || '', cycle = cycleOf(s), week = weekOf(s);
      Object.entries(best).forEach(([n, set]) => (map.get(n) || map.set(n, []).get(n)).push({ date: s.date, place, cycle, week, ...set }));
    });
    const recent = iso(28);
    return [...map].map(([n, every]) => {
      const last = every[every.length - 1], points = [last];
      for (let i = every.length - 2; i >= 0; i--) {
        const p = every[i];
        if (p.cycle !== last.cycle) continue;
        // Plus de 3 semaines sans l'exercice, ou retour à une semaine précédente : un nouveau passage a commencé.
        if ((Date.parse(points[0].date) - Date.parse(p.date)) / 864e5 > 21 || p.week > points[0].week) break;
        if (p.place !== last.place && p.place.startsWith('AUTRES')) continue;
        if (!last.place || !p.place || p.place === last.place) points.unshift(p);
      }
      const ref = points[0], diff = points.length < 2 ? null : last.score / ref.score - 1;
      return { name: n, points, ref, last, total: every.length, diff: diff != null && Math.abs(diff) < .005 ? 0 : diff, active: last.date >= recent };
    }).sort((a, b) => b.total - a.total);
  }

  function progress(list) {
    const seen = list.filter(x => x.active && x.diff != null), up = seen.filter(x => x.diff > 0).length, down = seen.filter(x => x.diff < 0).length;
    if (!seen.length) return { answer: 'Trop tôt pour le dire', tone: '', total: 0 };
    const [answer, tone] = up > down ? ['En hausse', 'up'] : down > up ? ['En baisse', 'down'] : ['Stable', ''];
    return { answer, tone, up, down, same: seen.length - up - down, total: seen.length };
  }

  // Séances des 4 dernières semaines, du lundi au dimanche.
  function rhythm(all) {
    const today = new Date(iso(0) + 'T12:00:00Z'), since = (today.getUTCDay() + 6) % 7;
    const weeks = [3, 2, 1, 0].map(n => {
      const from = iso(since + 7 * n), to = iso(since + 7 * n - 6);
      return { label: day(from), count: all.filter(s => s.date >= from && s.date <= to).length };
    });
    const recent = all.filter(s => s.date >= iso(27));
    const span = all.length ? Math.min(4, Math.max(1, (Date.parse(iso(0)) - Date.parse(all[0].date)) / 864e5 / 7)) : 1;
    return { per: Math.round(recent.length / span * 2) / 2, weeks };
  }

  function feeling(all) {
    const felt = all.filter(s => s.form).slice(-7);
    if (!felt.length) return { answer: 'Pas noté', tone: '', felt };
    const last = felt[felt.length - 1].form;
    return { answer: FORMS[last - 1], tone: last >= 4 ? 'up' : last <= 2 ? 'down' : '', felt };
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

  // Mes exercices : un pourcentage par muscle, puis le détail des exercices du muscle.
  const ORDER = ['pecs', 'back', 'delts', 'biceps', 'triceps', 'quads', 'hams', 'glutes', 'adductors', 'abs', 'lower', 'traps', 'forearms', 'calves', 'other'];
  const muscleName = m => window.heritageMuscles?.names?.[m] || 'Autres';
  // Un exercice est rangé dans son muscle principal (le premier de sa règle).
  const muscleOf = n => Object.keys(window.heritageMuscles?.of(n) || {})[0] || 'other';
  const pct = v => { const n = Math.round(v * 1000) / 10; return (n > 0 ? '+' : n < 0 ? '−' : '') + fr(Math.abs(n)) + ' %'; };
  const tone = v => v == null || Math.round(v * 1000) === 0 ? '' : v > 0 ? 'up' : 'down';

  function muscles() {
    const map = new Map();
    exercises(sessions()).forEach(x => { const m = muscleOf(x.name); (map.get(m) || map.set(m, []).get(m)).push(x); });
    return ORDER.filter(m => map.has(m)).map(m => {
      const list = map.get(m), seen = list.filter(x => x.diff != null);
      // La moyenne compte aussi les exercices identiques (0 %), même s'ils ne sont pas listés.
      return { id: m, list, gain: seen.length ? seen.reduce((s, x) => s + x.diff, 0) / seen.length : null };
    }).filter(g => g.gain != null);
  }

  function openProgress() {
    screen('MES MUSCLES');
    const all = muscles();
    if (!all.length) { body.append(h('p', 'stats-empty', 'Il faut refaire un exercice dans le même cycle pour comparer.')); return; }
    body.append(h('p', 'stats-hint', 'Progression moyenne depuis le début du cycle. Touche un muscle.'));
    const top = Math.max(.001, ...all.map(g => Math.abs(g.gain || 0)));
    all.forEach(g => {
      const row = btn('q-muscle', null, () => openMuscle(g.id));
      const track = h('i', ''), fill = h('u', tone(g.gain));
      fill.style.width = Math.round(Math.abs(g.gain || 0) / top * 100) + '%'; track.append(fill);
      row.append(h('b', '', muscleName(g.id)), h('em', tone(g.gain), pct(g.gain)), h('span', '', '›'), track);
      body.append(row);
    });
  }

  // Exercices d'un muscle, 6 par page.
  function openMuscle(id, page = 0) {
    const group = muscles().find(g => g.id === id);
    if (!group) return openProgress();
    screen(muscleName(id).toUpperCase(), openProgress);
    body.append(h('p', 'stats-big ' + tone(group.gain), pct(group.gain)));
    const list = group.list.filter(x => x.diff != null && x.diff !== 0);
    if (!list.length) { body.append(h('p', 'stats-empty', 'Aucun changement pour l’instant.')); return; }
    const pages = Math.ceil(list.length / 6);
    list.slice(page * 6, page * 6 + 6).forEach(x => {
      const row = btn('q-row', null, () => openExercise(x, id, page));
      row.append(h('b', '', name(x.name)), h('span', '', perf(x.last)), h('em', tone(x.diff), pct(x.diff) + ' · ' + change(x)));
      body.append(row);
    });
    if (pages > 1) {
      const pager = h('div', 'q-pager');
      const prev = btn('', '‹', () => openMuscle(id, page - 1), 'Page précédente'), next = btn('', '›', () => openMuscle(id, page + 1), 'Page suivante');
      prev.disabled = !page; next.disabled = page === pages - 1;
      pager.append(prev, h('span', '', (page + 1) + ' / ' + pages), next); body.append(pager);
    }
  }

  function openExercise(x, id, page) {
    screen('EXERCICE', () => openMuscle(id, page));
    body.append(h('h3', '', name(x.name)), h('p', 'stats-big', perf(x.last)),
      h('p', 'stats-hint', 'Ta meilleure série à chaque séance' + (x.last.cycle ? ' de « ' + x.last.cycle + ' »' : '') + '. Le graphique montre la charge.'));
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

  // Progression > Général : progression, rythme, forme et corps humain.
  function card(cls, title, open) { const c = btn('q-card ' + cls, null, open); c.append(h('small', '', title + '  ›')); return c; }
  function inline() {
    const anchor = document.getElementById('openBody'); if (!anchor) return;
    let box = document.getElementById('statsInline');
    if (!box) { box = h('div'); box.id = 'statsInline'; anchor.before(box); }
    box.replaceChildren();
    if (document.body.dataset.view !== 'progression' || (document.body.dataset.progressTab || 'general') !== 'general') return;
    requestAnimationFrame(() => {
      const nav = document.querySelector('.nav-item');
      if (!box.isConnected || box.childElementCount || !box.getClientRects().length) return;
      const floor = nav ? nav.parentElement.getBoundingClientRect().top : innerHeight;
      const free = Math.floor(floor - box.getBoundingClientRect().top - anchor.offsetHeight - 20);
      box.style.height = Math.max(0, free) + 'px';
      const all = sessions();

      const p = progress(exercises(all)), first = card('q-progress', 'MA PROGRESSION', () => openProgress());
      first.append(h('strong', p.tone, p.answer));
      if (p.total) {
        const bar = h('span', 'q-split'), legend = h('span', 'q-legend');
        [[p.up, 'up', 'en hausse'], [p.down, 'down', 'en baisse']].forEach(([n, tone, text]) => {
          if (n) { const part = h('i', tone); part.style.flex = n; bar.append(part); }
          legend.append(h('b', tone, n + ' ' + text));
        });
        first.append(bar, legend);
      } else first.append(h('span', '', 'Refais un exercice dans le même cycle.'));

      const r = rhythm(all), pace = card('q-rhythm', 'RYTHME', openMuscles);
      pace.append(h('strong', '', fr(r.per) + ' / sem.'));
      const bars = h('span', 'q-bars'), most = Math.max(1, ...r.weeks.map(w => w.count));
      r.weeks.forEach(w => { const col = h('span'), fill = h('i'); fill.style.height = Math.max(3, w.count / most * 24) + 'px'; col.append(fill, h('em', '', String(w.count))); col.title = 'Semaine du ' + w.label; bars.append(col); });
      pace.append(bars);

      const f = feeling(all), form = card('q-form', 'FORME', openFeeling);
      form.append(h('strong', f.tone, f.answer));
      const dots = h('span', 'q-dots');
      f.felt.forEach(s => dots.append(h('i', s.form >= 4 ? 'up' : s.form <= 2 ? 'down' : '')));
      form.append(dots);

      const pair = h('div', 'q-pair'); pair.append(pace, form);
      const muscles = card('q-muscles', 'MUSCLES', openMuscles);
      const week = window.heritageMuscles?.preview(all);
      if (week?.figure) { muscles.firstChild.textContent = 'MUSCLES · ' + week.label.toUpperCase() + '  ›'; muscles.append(week.figure); }
      box.append(first, pair, muscles);
      // Petit écran : on garde le corps humain et on resserre le reste.
      if (muscles.clientHeight < 150) box.classList.add('is-low'); else box.classList.remove('is-low');
    });
  }
  new MutationObserver(inline).observe(document.body, { attributes: true, attributeFilter: ['data-view', 'data-progress-tab'] });
  window.addEventListener('heritage-saved', inline);
  window.addEventListener('resize', inline);
  inline();

  document.addEventListener('click', e => { if (e.target.closest('.nav-item')) close(); });
})();
