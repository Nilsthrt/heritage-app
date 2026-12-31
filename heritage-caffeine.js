// Suivi de la caféine : une tasse qui se remplit, par jour, semaine ou mois.
(() => {
  const KEY = 'heritage-caffeine-v1', NS = 'http://www.w3.org/2000/svg';
  // Estimations par prise, en mg. Repère adulte en bonne santé : 400 mg par jour (EFSA).
  const DRINKS = [['cafe', 'Café', 80], ['monster', 'Monster', 160], ['pre', 'Pre-workout', 200]], LIMIT = 400;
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
    const total = { cafe: 0, monster: 0, pre: 0 };
    let noted = false;
    read('heritage-overreaching-v2', []).forEach(entry => {
      if (String(entry.date).slice(0, 10) !== key || (!entry.caffeine && !entry.preworkout)) return;
      const c = entry.caffeine || { pre: entry.preworkout };
      noted = true; total.cafe += Number(c.cafe) || 0; total.monster += Number(c.monster) || 0; total.pre += c.pre ? 1 : 0;
    });
    const extra = read(KEY, {})[key];
    if (extra) { noted = true; DRINKS.forEach(([id]) => { total[id] = Math.max(0, total[id] + (Number(extra[id]) || 0)); }); }
    total.mg = DRINKS.reduce((sum, [id, , mg]) => sum + total[id] * mg, 0);
    total.noted = noted;
    return total;
  }
  function change(key, id, step) {
    if (step < 0 && !day(key)[id]) return;
    const all = read(KEY, {}), extra = all[key] || {};
    extra[id] = (extra[id] || 0) + step; all[key] = extra;
    try { localStorage.setItem(KEY, JSON.stringify(all)); } catch (e) { return; }
    window.dispatchEvent(new Event('heritage-saved')); render();
  }

  const tone = mg => mg > LIMIT ? '#ff6b57' : mg > 300 ? '#f0a43a' : '#c98a55';
  let cups = 0;
  // Tasse remplie à hauteur de la dose ; elle déborde au-delà du repère.
  function cup(mg, cls, steam) {
    const svg = document.createElementNS(NS, 'svg'), id = 'cup' + (++cups), ratio = Math.min(1, mg / LIMIT);
    svg.setAttribute('viewBox', '0 0 120 130'); svg.setAttribute('class', cls); svg.setAttribute('aria-hidden', 'true');
    const clip = s(s(svg, 'defs', {}), 'clipPath', { id });
    const shape = 'M14 40H92L86 108Q84 122 70 122H36Q22 122 20 108Z';
    s(clip, 'path', { d: shape });
    if (steam && mg) [34, 53, 72].forEach((x, i) => s(svg, 'path', { class: 'caf-steam', d: `M${x} 30q-8 -8 0 -15t0 -13`, style: `animation-delay:${i * .5}s` }));
    s(svg, 'path', { d: 'M90 56h8q14 0 14 15t-20 22', fill: 'none', stroke: 'rgba(255,255,255,.3)', 'stroke-width': 6, 'stroke-linecap': 'round' });
    if (ratio) {
      const top = 122 - 82 * ratio, liquid = s(svg, 'g', { 'clip-path': `url(#${id})` });
      s(liquid, 'rect', { x: 0, y: top, width: 120, height: 130 - top, fill: tone(mg) });
      s(liquid, 'rect', { x: 0, y: top, width: 120, height: 5, fill: '#f3dcc0', opacity: .85 });
    }
    s(svg, 'path', { d: shape, fill: 'none', stroke: mg > LIMIT ? '#ff6b57' : 'rgba(255,255,255,.55)', 'stroke-width': 4, 'stroke-linejoin': 'round' });
    if (mg > LIMIT) s(svg, 'path', { d: 'M20 42q-7 12 -2 22M86 42q7 10 3 18', fill: 'none', stroke: tone(mg), 'stroke-width': 5, 'stroke-linecap': 'round' });
    return svg;
  }

  let root = null, view = 'day', cursor = today();
  function close() { root?.remove(); root = null; }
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
      big.append(cup(d.mg, 'caf-cup', true));
      const figure = h('p', 'caf-mg'); figure.append(h('b', '', String(d.mg)), h('span', '', ' mg'));
      const left = h('p', 'caf-state' + (d.mg > LIMIT ? ' is-over' : ''), !d.mg ? 'Rien de noté' : d.mg > LIMIT ? '+' + (d.mg - LIMIT) + ' mg au-dessus du repère' : 'Encore ' + (LIMIT - d.mg) + ' mg avant le repère de ' + LIMIT);
      const list = h('div', 'caf-drinks');
      DRINKS.forEach(([id, label, mg]) => {
        const row = h('div', 'caf-drink'), name = h('span', '', label); name.append(h('small', '', '≈ ' + mg + ' mg'));
        const minus = btn('', '−', () => change(cursor, id, -1), 'Retirer : ' + label); minus.disabled = !d[id];
        row.append(name, minus, h('b', '', String(d[id])), btn('', '+', () => change(cursor, id, 1), 'Ajouter : ' + label));
        list.append(row);
      });
      parts.push(big, figure, left, list);
    } else {
      const noted = keys.filter(k => k <= today()).map(k => day(k)).filter(d => d.noted);
      const total = noted.reduce((sum, d) => sum + d.mg, 0), under = noted.filter(d => d.mg <= LIMIT).length;
      const score = h('div', 'caf-score');
      [[noted.length ? Math.round(total / noted.length) + ' mg' : '–', 'par jour noté'], [noted.length ? under + '/' + noted.length : '–', 'jours sous 400 mg'], [String(noted.reduce((n, d) => n + d.cafe, 0)), 'cafés'], [String(noted.reduce((n, d) => n + d.monster, 0)), 'Monster']].forEach(([value, label]) => {
        const box = h('div'); box.append(h('b', '', value), h('span', '', label)); score.append(box);
      });
      const grid = h('div', view === 'week' ? 'caf-week' : 'caf-month');
      if (view === 'month') { ['L', 'M', 'M', 'J', 'V', 'S', 'D'].forEach(x => grid.append(h('em', '', x))); for (let i = (at(keys[0]).getDay() + 6) % 7; i; i--) grid.append(h('span')); }
      keys.forEach(k => {
        const d = k <= today() ? day(k) : { mg: 0 };
        const cell = btn('caf-cell' + (k === today() ? ' is-today' : ''), null, () => { view = 'day'; cursor = k; render(); }, fmt(k, { day: 'numeric', month: 'long' }) + ' : ' + d.mg + ' mg');
        cell.disabled = k > today();
        cell.append(h('small', '', view === 'week' ? fmt(k, { weekday: 'short' }).replace('.', '') : String(at(k).getDate())), cup(d.mg, 'caf-mini', false));
        if (view === 'week') cell.append(h('b', '', d.noted ? d.mg + ' mg' : '–'));
        grid.append(cell);
      });
      parts.push(score, grid, h('p', 'caf-state', 'Touche une tasse pour voir ou corriger le jour.'));
    }
    parts.push(h('p', 'caf-foot', 'Quantités estimées : elles varient selon les marques et les doses.'));
    root.replaceChildren(...parts);
  }

  const entry = () => {
    const title = document.querySelector('#dashboard > h2'); if (!title || document.getElementById('openCaffeine')) return;
    const b = btn('', '☕\uFE0E', open, 'Ma caféine'); b.id = 'openCaffeine'; title.after(b);
  };
  entry();
  document.addEventListener('click', e => { if (e.target.closest('.nav-item')) close(); });
})();
