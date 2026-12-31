// Suivi de la caféine : une tasse qui se remplit, par jour, semaine ou mois.
(() => {
  const KEY = 'heritage-caffeine-v1', NS = 'http://www.w3.org/2000/svg';
  // Estimations par prise, en mg. Repère adulte en bonne santé : 400 mg par jour (EFSA).
  const DRINKS = [['cafe', 'Café', 80], ['monster', 'Monster', 160], ['pre', 'Pre-workout', 200], ['the', 'Thé', 40]], LIMIT = 400;
  const h = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const s = (parent, tag, attrs) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); parent.append(e); return e; };
  const btn = (cls, text, run, label) => { const b = h('button', cls, text); b.type = 'button'; if (label) b.setAttribute('aria-label', label); b.addEventListener('click', run); return b; };
  const read = (key, fallback) => { try { return JSON.parse(localStorage.getItem(key)) || fallback; } catch (e) { return fallback; } };
  const iso = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  const at = key => new Date(key + 'T12:00:00');
  const add = (key, n) => { const d = at(key); d.setDate(d.getDate() + n); return iso(d); };
  const today = () => iso(new Date());

  // Prises notées au début des séances + celles ajoutées ici.
  function day(key) {
    const total = { cafe: 0, monster: 0, pre: 0, the: 0 };
    let noted = false;
    read('heritage-overreaching-v2', []).forEach(entry => {
      if (String(entry.date).slice(0, 10) !== key || (!entry.caffeine && !entry.preworkout)) return;
      const c = entry.caffeine || { pre: entry.preworkout };
      noted = true; total.cafe += Number(c.cafe) || 0; total.monster += Number(c.monster) || 0; total.pre += c.pre ? 1 : 0;
    });
    // Séance démarrée mais pas encore validée : ce qui a été coché compte tout de suite.
    const open = { cafe: 0, monster: 0, pre: 0, the: 0 };
    Object.values(read('heritage-session-meta-v1', {})).forEach(m => {
      if (!m || !m.at || iso(new Date(m.at)) !== key) return;
      const c = m.caffeine || { pre: m.preworkout };
      open.cafe = Math.max(open.cafe, Number(c.cafe) || 0); open.monster = Math.max(open.monster, Number(c.monster) || 0); open.pre = Math.max(open.pre, c.pre ? 1 : 0);
    });
    DRINKS.forEach(([id]) => { total[id] += open[id]; if (open[id]) noted = true; });
    const extra = read(KEY, {})[key];
    if (extra) { noted = true; DRINKS.forEach(([id]) => { total[id] = Math.max(0, total[id] + (Number(extra[id]) || 0)); }); }
    total.free = Math.max(0, Number(extra?.mg) || 0);
    total.mg = DRINKS.reduce((sum, [id, , mg]) => sum + total[id] * mg, total.free);
    total.noted = noted;
    return total;
  }
  function change(key, id, step) {
    if (step < 0 && !day(key)[id]) return;
    const all = read(KEY, {}), extra = all[key] || {};
    extra[id] = (extra[id] || 0) + step; all[key] = extra;
    try { localStorage.setItem(KEY, JSON.stringify(all)); } catch (e) { return; }
    window.dispatchEvent(new Event('heritage-saved'));
    clearTimeout(pouring); pouring = step > 0 ? setTimeout(() => { pouring = 0; render(); }, 1400) : 0; render();
  }

  // Dose libre : une quantité en mg tapée à la main ; « − » efface celle du jour.
  function free(key, mg) {
    const all = read(KEY, {}), extra = all[key] || {};
    extra.mg = mg ? (Number(extra.mg) || 0) + mg : 0; all[key] = extra;
    try { localStorage.setItem(KEY, JSON.stringify(all)); } catch (e) { return; }
    window.dispatchEvent(new Event('heritage-saved'));
    clearTimeout(pouring); pouring = mg ? setTimeout(() => { pouring = 0; render(); }, 1400) : 0; render();
  }

  // Heure limite pour un coucher à 22 h 30 (Gardiner 2023 : café 8,8 h avant, pre-workout 13,2 h ;
  // Monster interpolé entre les deux ; pas de limite mesurée pour une tasse de thé).
  const CUTOFF = { cafe: 13 * 60 + 40, monster: 11 * 60 + 30, pre: 9 * 60 + 20 };
  const clock = m => Math.floor(m / 60) + ' h ' + String(m % 60).padStart(2, '0');

  const tone = mg => mg > LIMIT ? '#e63946' : '#9a5f30';
  // La tasse contient 500 mg : le trait des 400 reste visible, au-delà de 500 elle déborde.
  const FULL = 500;
  const level = (mg, bottom, height) => bottom - height * Math.min(1, mg / FULL);
  function fill(svg, shape, mg, bottom, height, width) {
    const id = 'cup' + (++cups), clip = s(s(svg, 'defs', {}), 'clipPath', { id });
    s(clip, 'path', { d: shape });
    if (!mg) return;
    const top = level(mg, bottom, height), liquid = s(svg, 'g', { 'clip-path': `url(#${id})` });
    s(liquid, 'rect', { x: 0, y: top, width, height: bottom + 20 - top, fill: tone(mg) });
    s(liquid, 'rect', { x: 0, y: top, width, height: height / 11, fill: mg > LIMIT ? '#ff8b93' : '#d9a066' });
  }
  let cups = 0;
  const svgRoot = (box, cls) => { const svg = document.createElementNS(NS, 'svg'); svg.setAttribute('viewBox', box); svg.setAttribute('class', cls); svg.setAttribute('aria-hidden', 'true'); return svg; };
  // Petite tasse des vues semaine et mois.
  function cup(mg, cls) {
    const svg = svgRoot('0 0 120 120', cls), shape = 'M14 20H92L84 100Q82 112 68 112H38Q24 112 22 100Z';
    fill(svg, shape, mg, 112, 92, 120);
    s(svg, 'path', { d: 'M90 40h8q14 0 14 15t-22 24', fill: 'none', stroke: 'rgba(255,255,255,.35)', 'stroke-width': 6, 'stroke-linecap': 'round' });
    s(svg, 'path', { d: shape, fill: 'none', stroke: mg > LIMIT ? '#e63946' : 'rgba(255,255,255,.65)', 'stroke-width': 5, 'stroke-linejoin': 'round' });
    s(svg, 'path', { d: `M12 ${level(LIMIT, 112, 92)}H96`, stroke: mg > LIMIT ? '#ffffff' : '#e63946', 'stroke-width': 4, 'stroke-dasharray': '9 7' });
    return svg;
  }
  // Machine à espresso : le café coule à chaque prise ajoutée.
  function machine(mg, pouring) {
    const svg = svgRoot('0 0 320 326', 'caf-machine'), line = { fill: 'none', stroke: '#f4f7fb', 'stroke-width': 3, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' };
    const path = d => s(svg, 'path', { d, ...line });
    s(svg, 'rect', { x: 50, y: 6, width: 220, height: 70, rx: 16, ...line });
    s(svg, 'circle', { cx: 90, cy: 41, r: 14, ...line });
    const angle = (-120 + 240 * Math.min(1, mg / FULL)) * Math.PI / 180;
    path(`M90 41l${(10 * Math.sin(angle)).toFixed(1)} ${(-10 * Math.cos(angle)).toFixed(1)}`);
    ['#1f5fd0', '#f4f7fb', '#e63946'].forEach((color, i) => s(svg, 'circle', { cx: 140 + i * 20, cy: 41, r: 5, fill: color }));
    path('M122 76h76v18q0 14-16 14h-44q-16 0-16-14zM198 88h62M148 108v13M172 108v13');
    const shape = 'M92 172H228L216 290Q214 304 196 304H124Q106 304 104 290Z';
    fill(svg, shape, mg, 304, 128, 320);
    if (pouring) [148, 172].forEach(x => s(svg, 'path', { class: 'caf-pour', d: `M${x} 126V${Math.max(176, level(mg, 304, 128))}`, fill: 'none', stroke: '#d9a066', 'stroke-width': 5, 'stroke-linecap': 'round' }));
    else if (mg) [138, 160, 182].forEach((x, i) => s(svg, 'path', { class: 'caf-steam', d: `M${x} 165q-8 -8 0 -15t0 -13`, style: `animation-delay:${i * .5}s` }));
    path(shape); path('M226 194q34-2 32 24t-38 30M40 316H280');
    const y = level(LIMIT, 304, 128);
    s(svg, 'path', { d: `M80 ${y}H232`, stroke: mg > LIMIT ? '#ffffff' : '#e63946', 'stroke-width': 3.5, 'stroke-dasharray': '10 7' });
    const label = (dy, size, text) => { s(svg, 'text', { x: 74, y: y + dy, 'text-anchor': 'end', fill: '#e63946', 'font-size': size, 'font-weight': 900 }).textContent = text; };
    label(0, 15, 'MAX'); label(16, 13, '400 mg');
    if (mg > FULL) path('M93 176q-10 18-3 44M227 176q8 12 4 26'), svg.lastChild.setAttribute('stroke', '#e63946');
    return svg;
  }
  const mood = mg => !mg ? 'La machine attend' : mg > LIMIT ? 'Ça déborde du trait !' : mg > 320 ? 'Au ras du trait' : mg > 160 ? 'Double espresso bien tiré' : 'Petit café tranquille';
  // Jours notés d'affilée sous le trait, en remontant depuis aujourd'hui.
  function streak() {
    let count = 0;
    for (let i = 0; i < 366; i++) { const d = day(add(today(), -i)); if (!d.noted) continue; if (d.mg > LIMIT) break; count++; }
    return count;
  }

  let root = null, view = 'day', cursor = today(), pouring = 0;
  function close() { clearTimeout(pouring); pouring = 0; root?.remove(); root = null; }
  function open() {
    close(); view = 'day'; cursor = today();
    root = h('section', 'body-screen caf-screen'); root.setAttribute('role', 'dialog'); root.setAttribute('aria-label', 'Caféine');
    document.body.append(root); render();
  }
  const fmt = (key, options) => at(key).toLocaleDateString('fr-FR', options);

  function period() {
    if (view === 'day') return [cursor];
    if (view === 'week') { const monday = add(cursor, -((at(cursor).getDay() + 6) % 7)); return Array.from({ length: 7 }, (_, i) => add(monday, i)); }
    const first = cursor.slice(0, 8) + '01', days = new Date(at(first).getFullYear(), at(first).getMonth() + 1, 0).getDate();
    return Array.from({ length: days }, (_, i) => add(first, i));
  }
  function move(direction) {
    if (view === 'month') { const d = at(cursor.slice(0, 8) + '01'); d.setMonth(d.getMonth() + direction); cursor = iso(d); }
    else cursor = add(cursor, direction * (view === 'week' ? 7 : 1));
    if (cursor > today()) cursor = today();
    render();
  }

  function render() {
    if (!root) return;
    const keys = period(), head = h('div', 'body-head'); head.append(btn('body-back', '‹', close, 'Retour'), h('h2', '', 'CAFÉINE'), h('span'));
    const tabs = h('div', 'caf-tabs');
    [['day', 'Jour'], ['week', 'Semaine'], ['month', 'Mois']].forEach(([id, label]) => tabs.append(btn(view === id ? 'is-on' : '', label, () => { view = id; cursor = today(); render(); })));
    const nav = h('div', 'caf-nav');
    const next = btn('', '›', () => move(1), 'Suivant'); next.disabled = keys[keys.length - 1] >= today();
    const title = view === 'day' ? (cursor === today() ? 'Aujourd’hui' : fmt(cursor, { weekday: 'long', day: 'numeric', month: 'long' }))
      : view === 'week' ? fmt(keys[0], { day: 'numeric', month: 'short' }) + ' – ' + fmt(keys[6], { day: 'numeric', month: 'short' })
        : fmt(cursor, { month: 'long', year: 'numeric' });
    nav.append(btn('', '‹', () => move(-1), 'Précédent'), h('strong', '', title), next);
    const parts = [head, tabs, nav];

    if (view === 'day') {
      const d = day(cursor), big = h('div', 'caf-hero');
      big.append(machine(d.mg, !!pouring));
      const figure = h('p', 'caf-mg'); figure.append(h('b', '', String(d.mg)), h('span', '', ' mg'));
      const status = h('p', 'caf-mood' + (d.mg > LIMIT ? ' is-over' : ''), mood(d.mg));
      const left = h('p', 'caf-state', d.mg > LIMIT ? '+' + (d.mg - LIMIT) + ' mg au-dessus du trait' : 'Encore ' + (LIMIT - d.mg) + ' mg avant le trait');
      const other = h('div', 'caf-drink'), title2 = h('span', '', 'Autre dose');
      title2.append(h('small', '', d.free ? d.free + ' mg ajoutés' : 'en mg'));
      const input = h('input'); input.type = 'text'; input.inputMode = 'numeric'; input.maxLength = 3; input.placeholder = 'mg'; input.setAttribute('aria-label', 'Dose en mg');
      const submit = () => { const value = parseInt(input.value, 10); if (value > 0) free(cursor, value); else input.focus(); };
      input.onkeydown = e => { if (e.key === 'Enter') { input.blur(); submit(); } };
      const erase = btn('', '−', () => free(cursor, 0), 'Effacer la dose libre'); erase.disabled = !d.free;
      other.append(title2, erase, input, btn('', '+', submit, 'Ajouter la dose'));
      const run = streak(), series = h('div', 'caf-streak');
      series.append(h('span', '', 'Série en cours'), h('b', '', run + (run > 1 ? ' jours' : ' jour') + ' sous le trait'));
      const list = h('div', 'caf-drinks');
      DRINKS.forEach(([id, label, mg]) => {
        const row = h('div', 'caf-drink'), name = h('span', '', label); const now = new Date(), late = cursor === today() && now.getHours() * 60 + now.getMinutes() > CUTOFF[id];
        const info = h('small', late ? 'is-late' : '', '≈ ' + mg + ' mg · ');
        info.append(h('i', '', CUTOFF[id] ? 'avant ' + clock(CUTOFF[id]) : 'sans heure limite'));
        name.append(info);
        const minus = btn('', '−', () => change(cursor, id, -1), 'Retirer : ' + label); minus.disabled = !d[id];
        row.append(name, minus, h('b', '', String(d[id])), btn('', '+', () => change(cursor, id, 1), 'Ajouter : ' + label));
        list.append(row);
      });
      list.append(other);
      parts.push(figure, big, status, left, series, list);
    } else {
      const noted = keys.filter(k => k <= today()).map(k => day(k)).filter(d => d.noted);
      const total = noted.reduce((sum, d) => sum + d.mg, 0), under = noted.filter(d => d.mg <= LIMIT).length;
      const score = h('div', 'caf-score');
      [[noted.length ? Math.round(total / noted.length) + ' mg' : '–', 'par jour noté'], [noted.length ? under + '/' + noted.length : '–', 'jours sous le trait'], [String(noted.reduce((n, d) => n + d.cafe, 0)), 'cafés'], [String(noted.reduce((n, d) => n + d.monster, 0)), 'Monster']].forEach(([value, label]) => {
        const box = h('div'); box.append(h('b', '', value), h('span', '', label)); score.append(box);
      });
      const grid = h('div', view === 'week' ? 'caf-week' : 'caf-month');
      if (view === 'month') { ['L', 'M', 'M', 'J', 'V', 'S', 'D'].forEach(x => grid.append(h('em', '', x))); for (let i = (at(keys[0]).getDay() + 6) % 7; i; i--) grid.append(h('span')); }
      keys.forEach(k => {
        const d = k <= today() ? day(k) : { mg: 0 };
        const cell = btn('caf-cell' + (k === today() ? ' is-today' : ''), null, () => { view = 'day'; cursor = k; render(); }, fmt(k, { day: 'numeric', month: 'long' }) + ' : ' + d.mg + ' mg');
        cell.disabled = k > today();
        cell.append(h('small', '', view === 'week' ? fmt(k, { weekday: 'short' }).replace('.', '') : String(at(k).getDate())), cup(d.mg, 'caf-mini'));
        if (view === 'week') cell.append(h('b', '', d.noted ? d.mg + ' mg' : '–'));
        grid.append(cell);
      });
      parts.push(score, grid, h('p', 'caf-state', 'Touche une tasse pour voir ou corriger le jour.'));
    }
    parts.push(h('p', 'caf-foot', view === 'day' ? 'Heures limites pour un coucher à 22 h 30. Repères moyens, doses estimées.' : 'Quantités estimées : elles varient selon les marques et les doses.'));
    root.replaceChildren(...parts);
  }

  const entry = () => {
    const title = document.querySelector('#dashboard > h2'); if (!title || document.getElementById('openCaffeine')) return;
    const b = btn('', '☕\uFE0E', open, 'Ma caféine'); b.id = 'openCaffeine'; title.after(b);
  };
  entry();
  document.addEventListener('click', e => { if (e.target.closest('.nav-item')) close(); });
})();
