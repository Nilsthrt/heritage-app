// Collection des bains froids : un cristal par bain, comparés d'un hiver à l'autre.
(() => {
  const NS = 'http://www.w3.org/2000/svg';
  const h = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const s = (parent, tag, attrs, text) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); if (text != null) e.textContent = text; parent.append(e); return e; };
  const btn = (cls, text, run, label) => { const b = h('button', cls, text); b.type = 'button'; if (label) b.setAttribute('aria-label', label); b.addEventListener('click', run); return b; };
  const fr = v => String(Math.round(v * 10) / 10).replace('.', ',');
  const date = k => k.slice(8) + '/' + k.slice(5, 7);
  // Un « hiver » court de juillet à juin : 2026 désigne l'hiver 2026-27.
  const winter = k => Number(k.slice(0, 4)) - (Number(k.slice(5, 7)) < 7 ? 1 : 0);
  const title = y => 'HIVER ' + y + '-' + String((y + 1) % 100).padStart(2, '0');
  const now = () => { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  const shade = t => t == null ? '#6f85a6' : t <= 10 ? '#eaf8ff' : t <= 11 ? '#bfe6ff' : t <= 12.5 ? '#86c8f5' : t <= 13 ? '#5aa6e0' : '#3d7fc0';

  function all() {
    try { return (JSON.parse(localStorage.getItem('heritage-body-v1'))?.baths || []).filter(b => b && typeof b.date === 'string').sort((a, b) => a.date.localeCompare(b.date)); }
    catch (e) { return []; }
  }
  function stats(list) {
    const temps = list.map(b => b.temp).filter(Number.isFinite), mins = list.map(b => b.min).filter(Number.isFinite);
    const sum = a => a.reduce((t, v) => t + v, 0);
    return { count: list.length, low: temps.length ? Math.min(...temps) : null, temp: temps.length ? sum(temps) / temps.length : null, total: mins.length ? sum(mins) : null, long: mins.length ? Math.max(...mins) : null };
  }

  function flake(parent, x, y, r, color, width) {
    const g = s(parent, 'g', { transform: `translate(${x} ${y})`, stroke: color, 'stroke-width': width, 'stroke-linecap': 'round', fill: 'none' });
    for (let a = 0; a < 360; a += 60) s(g, 'path', { transform: `rotate(${a})`, d: `M0 0V${-r}M0 ${-r * .6}l${-r * .25} ${-r * .25}M0 ${-r * .6}l${r * .25} ${-r * .25}` });
  }

  let root = null, year = null;
  function close() { root?.remove(); root = null; }
  function open() {
    close(); year = winter(now());
    root = h('section', 'body-screen bath-screen'); root.setAttribute('role', 'dialog'); root.setAttribute('aria-label', 'Bains froids');
    document.body.append(root); render();
  }

  function render() {
    const baths = all(), current = winter(now());
    const years = [...new Set([...baths.map(b => winter(b.date)), current])].sort();
    const at = years.indexOf(year), list = baths.filter(b => winter(b.date) === year);
    const head = h('div', 'body-head'); head.append(btn('body-back', '‹', close, 'Retour'), h('h2', '', 'BAINS FROIDS'), h('span'));

    const pick = h('div', 'bath-winter');
    const step = (text, to, label) => { const b = btn('', text, () => { year = years[to]; render(); }, label); b.disabled = to < 0 || to >= years.length; return b; };
    pick.append(step('‹', at - 1, 'Hiver précédent'), h('strong', '', title(year)), step('›', at + 1, 'Hiver suivant'));

    const count = h('div', 'bath-count'); count.append(h('b', '', String(list.length)), h('span', '', list.length > 1 ? 'bains' : 'bain'));
    const info = h('p', 'bath-info', list.length ? 'Plus le cristal est clair, plus l’eau était froide.' : 'Ton premier bain de l’hiver posera le premier cristal.');

    // Au moins 20 emplacements ; la grille se resserre quand l'hiver se remplit.
    let cols = 4; while (Math.ceil(Math.max(20, list.length) / cols) > cols + 1) cols++;
    const slots = Math.ceil(Math.max(20, list.length) / cols) * cols, rows = slots / cols;
    const svg = document.createElementNS(NS, 'svg'); svg.setAttribute('viewBox', `0 0 ${cols * 80} ${rows * 76}`); svg.setAttribute('class', 'bath-grid');
    let picked = null;
    for (let i = 0; i < slots; i++) {
      const x = i % cols * 80 + 40, y = Math.floor(i / cols) * 76 + 38, b = list[i];
      if (!b) { s(svg, 'circle', { cx: x, cy: y, r: 32, fill: 'none', stroke: 'rgba(255,255,255,.12)', 'stroke-dasharray': '3 5' }); flake(svg, x, y, 11, 'rgba(255,255,255,.11)', 1.4); continue; }
      const g = s(svg, 'g', { class: 'bath-cell', role: 'button', tabindex: 0 });
      const ring = s(g, 'circle', { cx: x, cy: y, r: 32, fill: '#0d2342', stroke: shade(b.temp), 'stroke-opacity': .35, 'stroke-width': 1.5 });
      flake(g, x, y - 7, 14, shade(b.temp), 2);
      s(g, 'text', { x, y: y + 23, 'text-anchor': 'middle' }, Number.isFinite(b.temp) ? fr(b.temp) + '°' : '–');
      g.addEventListener('click', () => {
        picked?.setAttribute('stroke-opacity', .35); ring.setAttribute('stroke-opacity', 1); picked = ring;
        info.textContent = [date(b.date), Number.isFinite(b.temp) ? fr(b.temp) + ' °C' : 'température non notée', Number.isFinite(b.min) ? fr(b.min) + ' min' : 'durée non notée'].join(' · ');
        info.classList.add('is-picked');
      });
    }

    // Comparaison avec l'hiver d'avant.
    const before = baths.filter(b => winter(b.date) === year - 1), a = stats(list), p = stats(before);
    const table = h('div', 'bath-compare');
    const row = (cls, ...cells) => { const r = h('div', 'bath-row ' + cls); cells.forEach(c => r.append(c)); table.append(r); };
    const cell = (tag, text) => h(tag, '', text);
    row('bath-th', cell('span', ''), cell('span', year === current ? 'CET HIVER' : title(year).slice(6)), cell('span', title(year - 1).slice(6)), cell('span', ''));
    [['Bains', 'count', ''], ['Le plus froid', 'low', '°'], ['Eau en moyenne', 'temp', '°'], ['Temps total', 'total', ' min'], ['Le plus long', 'long', ' min']].forEach(([label, key, unit]) => {
      const v = a[key], w = before.length ? p[key] : null;
      const diff = v != null && w != null ? Math.round((v - w) * 10) / 10 : null;
      row('', cell('span', label), cell('b', v == null ? '–' : fr(v) + unit), cell('span', w == null ? '–' : fr(w) + unit),
        cell('i', diff == null ? '' : diff === 0 ? '=' : (diff > 0 ? '▲' : '▼') + ' ' + fr(Math.abs(diff))));
    });
    let note = 'La comparaison se remplira l’hiver prochain.';
    if (before.length) {
      if (year === current) {
        const later = k => (Number(k.slice(0, 4)) + 1) + k.slice(4), upto = before.filter(b => later(b.date) <= now());
        note = 'L’an dernier à la même date : ' + upto.length + (upto.length > 1 ? ' bains.' : ' bain.');
      } else note = 'Comparé à l’hiver précédent.';
    }

    root.replaceChildren(head, pick, count, info, svg, table, h('p', 'bath-note', note));
  }

  const entry = () => {
    const title = document.querySelector('#dashboard > h2'); if (!title || document.getElementById('openBath')) return;
    const b = btn('', '❄\uFE0E', open, 'Mes bains froids'); b.id = 'openBath'; title.after(b);
  };
  entry();
  document.addEventListener('click', e => { if (e.target.closest('.nav-item')) close(); });
})();
