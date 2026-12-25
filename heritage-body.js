/* HÉRITAGE — Mensurations : pesées libres avec courbe, et relevés datés des mesures du corps. */
(() => {
  const KEY = 'heritage-body-v1';
  const ROWS = [['Taille', ['height']], ['Cou', ['neck']], ['Épaules', ['shoulders']], ['Poitrine', ['chest']],
    ['Bras', ['armL', 'armR']], ['Avant-bras', ['forearmL', 'forearmR']], ['Tour de taille', ['waist']],
    ['Hanches', ['hips']], ['Cuisses', ['thighL', 'thighR']], ['Mollets', ['calfL', 'calfR']]];
  const read = () => {
    try { const d = JSON.parse(localStorage.getItem(KEY)); return { weights: d?.weights || [], measures: d?.measures || [], baths: d?.baths || [] }; }
    catch (e) { return { weights: [], measures: [], baths: [] }; }
  };
  const write = data => {
    data.weights.sort((a, b) => a.date.localeCompare(b.date));
    data.measures.sort((a, b) => a.date.localeCompare(b.date));
    try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (e) { alert('Enregistrement impossible sur cet appareil.'); return false; }
    window.dispatchEvent(new Event('heritage-saved'));
    return true;
  };
  const today = () => { const d = new Date(); return new Date(d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10); };
  const num = v => { const n = Number(String(v).trim().replace(',', '.')); return String(v).trim() && n > 0 && n < 400 ? Math.round(n * 10) / 10 : null; };
  const txt = n => String(n).replace('.', ',');
  const delta = d => (d > 0 ? '+' : d < 0 ? '−' : '±') + txt(Math.abs(Math.round(d * 10) / 10));
  const day = iso => iso.split('-').reverse().join('/');
  const h = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const btn = (cls, text, fn, label) => { const b = h('button', cls, text); b.type = 'button'; b.onclick = fn; if (label) b.setAttribute('aria-label', label); return b; };
  const field = (type, label) => { const i = h('input'); i.type = type; i.setAttribute('aria-label', label); if (type === 'text') { i.inputMode = 'decimal'; i.autocomplete = 'off'; i.onfocus = () => i.select(); } return i; };

  let root, body, tab = 'weight', range = 0, page = 0, wDate, mDate;

  function open() {
    close();
    wDate = mDate = today(); page = 0;
    root = h('section', 'body-screen'); root.setAttribute('role', 'dialog'); root.setAttribute('aria-label', 'Mensurations');
    const head = h('div', 'body-head'); head.append(btn('body-back', '‹', close, 'Retour'), h('h2', '', 'MENSURATIONS'), h('span'));
    const tabs = h('div', 'body-tabs');
    [['weight', 'POIDS'], ['measures', 'CORPS']].forEach(([id, label]) => {
      const b = btn(id === tab ? 'is-on' : '', label, () => { tab = id; [...tabs.children].forEach(c => c.classList.toggle('is-on', c === b)); render(); });
      tabs.append(b);
    });
    body = h('div', 'body-content');
    root.append(head, tabs, body);
    // Saisie au clavier : la ligne touchée remonte dans le haut de l'écran.
    body.addEventListener('focusin', e => {
      if (e.target.type !== 'text') return;
      const shift = parseFloat(body.dataset.shift || 0);
      const next = Math.max(0, e.target.getBoundingClientRect().top + shift - innerHeight * .3);
      body.dataset.shift = next; body.style.transform = next ? `translateY(${-next}px)` : ''; body.style.clipPath = next ? `inset(${next}px 0 0 0)` : '';
    });
    body.addEventListener('focusout', () => setTimeout(() => {
      if (body.contains(document.activeElement) && document.activeElement.type === 'text') return;
      delete body.dataset.shift; body.style.transform = body.style.clipPath = '';
    }, 150));
    document.body.append(root);
    render();
  }
  function close() { root?.remove(); root = null; }
  function render() { body.replaceChildren(); (tab === 'weight' ? renderWeight : renderMeasures)(); }

  function chart(points) {
    const box = h('div', 'body-chart');
    if (!points.length) { box.append(h('p', '', 'Ajoute ta première pesée pour voir la courbe.')); return box; }
    requestAnimationFrame(() => {
      const W = box.clientWidth, H = box.clientHeight;
      if (!W || !H) return;
      const NS = 'http://www.w3.org/2000/svg';
      const el = (tag, attrs, text) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); if (text != null) e.textContent = text; svg.append(e); return e; };
      const svg = document.createElementNS(NS, 'svg'); svg.setAttribute('viewBox', `0 0 ${W} ${H}`); svg.setAttribute('role', 'img'); svg.setAttribute('aria-label', 'Courbe du poids');
      const t = points.map(p => Date.parse(p.date)), v = points.map(p => p.kg);
      const lo = Math.floor(Math.min(...v) - 1), hi = Math.ceil(Math.max(...v) + 1), L = 30, R = 8, T = 8, B = 18;
      const x = i => t.length === 1 || t[t.length - 1] === t[0] ? (L + W - R) / 2 : L + (t[i] - t[0]) / (t[t.length - 1] - t[0]) * (W - L - R);
      const y = kg => T + (hi - kg) / (hi - lo) * (H - T - B);
      [hi, (hi + lo) / 2, lo].forEach(g => { el('line', { x1: L, x2: W - R, y1: y(g), y2: y(g), class: 'grid' }); el('text', { x: 0, y: y(g) + 3 }, txt(Math.round(g))); });
      if (points.length > 1) el('polyline', { points: points.map((p, i) => x(i) + ',' + y(p.kg)).join(' '), class: 'line' });
      points.forEach((p, i) => el('circle', { cx: x(i), cy: y(p.kg), r: i === points.length - 1 ? 5 : points.length > 40 ? 1.5 : 3, class: 'dot' }));
      el('text', { x: L, y: H - 3 }, day(points[0].date));
      if (points.length > 1) el('text', { x: W - R, y: H - 3, 'text-anchor': 'end' }, day(points[points.length - 1].date));
      box.append(svg);
      window.heritageScrub?.(svg, points.map((p, i) => ({ x: x(i), y: y(p.kg), text: day(p.date) + ' · ' + txt(p.kg) + ' kg' })));
    });
    return box;
  }

  function renderWeight() {
    const all = read().weights, last = all[all.length - 1];
    const top = h('div', 'body-summary');
    top.append(h('strong', '', last ? txt(last.kg) + ' kg' : '— kg'),
      h('span', '', all.length > 1 ? delta(last.kg - all[0].kg) + ' kg depuis le ' + day(all[0].date) : last ? 'Pesée du ' + day(last.date) : ''));
    const ranges = h('div', 'body-ranges');
    [[3, '3 MOIS'], [12, '1 AN'], [0, 'TOUT']].forEach(([m, label]) => ranges.append(btn(range === m ? 'is-on' : '', label, () => { range = m; render(); })));
    let shown = all;
    if (range) { const from = new Date(); from.setMonth(from.getMonth() - range); shown = all.filter(p => Date.parse(p.date) >= from.getTime()); }

    const form = h('div', 'body-add');
    const date = field('date', 'Date de la pesée'), kg = field('text', 'Poids en kg');
    date.value = wDate; date.max = today(); date.onchange = () => { wDate = date.value || today(); };
    kg.placeholder = last ? txt(last.kg) : 'kg';
    const current = all.find(p => p.date === wDate); if (current && wDate !== today()) kg.value = txt(current.kg);
    const save = () => {
      const value = num(kg.value), when = date.value || today();
      if (value == null) { kg.focus(); return; }
      const data = read();
      data.weights = data.weights.filter(p => p.date !== when).concat({ date: when, kg: value });
      if (write(data)) { wDate = today(); page = 0; render(); }
    };
    kg.onkeydown = e => { if (e.key === 'Enter') save(); };
    form.append(date, kg, btn('body-primary', 'AJOUTER', save));

    const list = h('div', 'body-list'), size = innerHeight < 700 ? 2 : 4;
    const rev = [...all].reverse(), pages = Math.max(1, Math.ceil(rev.length / size));
    page = Math.min(page, pages - 1);
    rev.slice(page * size, page * size + size).forEach((p, i) => {
      const before = rev[page * size + i + 1];
      const row = h('div', 'body-entry');
      row.append(btn('body-edit', day(p.date), () => { wDate = p.date; render(); const f = body.querySelector('.body-add input[type=text]'); f.value = txt(p.kg); f.focus(); }, 'Corriger la pesée du ' + day(p.date)),
        h('b', '', txt(p.kg) + ' kg'), h('small', '', before ? delta(p.kg - before.kg) : ''),
        btn('body-del', '×', () => {
          if (!confirm('Supprimer la pesée du ' + day(p.date) + ' ?')) return;
          const data = read(); data.weights = data.weights.filter(x => x.date !== p.date); if (write(data)) render();
        }, 'Supprimer la pesée du ' + day(p.date)));
      list.append(row);
    });
    if (pages > 1) {
      const pager = h('div', 'body-pager');
      const prev = btn('', '‹', () => { page--; render(); }, 'Pesées plus récentes'), next = btn('', '›', () => { page++; render(); }, 'Pesées plus anciennes');
      prev.disabled = page === 0; next.disabled = page === pages - 1;
      pager.append(prev, h('span', '', (page + 1) + ' / ' + pages), next);
      list.append(pager);
    }
    body.append(top, ranges, chart(shown), form, list);
  }

  function renderMeasures() {
    const all = read().measures, current = all.find(m => m.date === mDate);
    const bar = h('div', 'body-datebar');
    const before = [...all].reverse().find(m => m.date < mDate), after = all.find(m => m.date > mDate);
    const prev = btn('', '‹', () => { mDate = before.date; render(); }, 'Relevé précédent');
    const next = btn('', '›', () => { mDate = after ? after.date : today(); render(); }, 'Relevé suivant');
    prev.disabled = !before; next.disabled = !after && mDate >= today();
    const date = field('date', 'Date du relevé'); date.value = mDate; date.max = today(); date.onchange = () => { mDate = date.value || today(); render(); };
    bar.append(prev, date, next);

    const table = h('div', 'body-table'), inputs = {};
    const headRow = h('div', 'body-row body-row-head'); headRow.append(h('span', '', 'MESURE (CM)'), h('span', '', 'GAUCHE'), h('span', '', 'DROITE'));
    table.append(headRow);
    ROWS.forEach(([label, keys]) => {
      const row = h('div', 'body-row' + (keys.length === 1 ? ' is-single' : ''));
      row.append(h('span', '', label));
      keys.forEach((key, i) => {
        const cell = h('label'), input = field('text', label + (keys.length > 1 ? (i ? ' droit' : ' gauche') : ''));
        const old = [...all].reverse().find(m => m.date < mDate && m.values[key] != null)?.values[key];
        const diff = h('small');
        const update = () => { const v = num(input.value); diff.textContent = v != null && old != null ? delta(v - old) : ''; };
        input.value = current?.values[key] != null ? txt(current.values[key]) : '';
        input.placeholder = old != null ? txt(old) : '–';
        input.oninput = update; update();
        inputs[key] = input; cell.append(input, diff); row.append(cell);
      });
      table.append(row);
    });
    const save = btn('body-primary body-save', 'ENREGISTRER LE RELEVÉ', () => {
      const values = {};
      for (const key in inputs) { const v = num(inputs[key].value); if (v != null) values[key] = v; }
      const data = read();
      if (!Object.keys(values).length) {
        if (!current || !confirm('Tous les champs sont vides : supprimer le relevé du ' + day(mDate) + ' ?')) return;
      }
      data.measures = data.measures.filter(m => m.date !== mDate);
      if (Object.keys(values).length) data.measures.push({ date: mDate, values });
      if (write(data)) { render(); const done = body.querySelector('.body-save'); done.textContent = 'ENREGISTRÉ ✓'; }
    });
    body.append(bar, table, save);
  }

  document.addEventListener('click', e => {
    if (e.target.closest('#openBody')) open();
    else if (e.target.closest('.nav-item')) close();
  });
})();
