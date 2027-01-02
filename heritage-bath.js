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
  const shade = t => t == null ? '#6f85a6' : t <= 10 ? '#2463d6' : t <= 11 ? '#3b87e6' : t <= 12.5 ? '#68b0ee' : t <= 13 ? '#a9d8fa' : '#f2fbff';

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

  // ---------- Saisie d'un bain : température, durée, heure, météo, bénéfices et horaire conseillé ----------
  const SKIES = [
    ['sun', 'Soleil', '<circle cx="12" cy="12" r="4"/><path d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8"/>'],
    ['partly', 'Éclaircies', '<circle cx="8" cy="8" r="3"/><path d="M8 2v1.5M2 8h1.5M3.8 3.8l1 1M12.2 3.8l-1 1M9 20h9a3.5 3.5 0 0 0 .3-7 5 5 0 0 0-9.6 1.2A3 3 0 0 0 9 20z"/>'],
    ['cloud', 'Nuages', '<path d="M7 19h11a4 4 0 0 0 .4-8 6 6 0 0 0-11.6 1.4A3.4 3.4 0 0 0 7 19z"/>'],
    ['rain', 'Pluie', '<path d="M7 15h11a4 4 0 0 0 .4-8 6 6 0 0 0-11.6 1.4A3.4 3.4 0 0 0 7 15zM8 18l-1 3M13 18l-1 3M18 18l-1 3"/>'],
    ['wind', 'Vent', '<path d="M3 9h11a2.5 2.5 0 1 0-2.4-3.2M3 13h15a3 3 0 1 1-2.9 3.8M3 17h6"/>']
  ];
  const MOON = '<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/>';
  const icon = (b, paths) => { const e = document.createElementNS(NS, 'svg'); e.setAttribute('viewBox', '0 0 24 24'); e.setAttribute('aria-hidden', 'true'); e.innerHTML = paths; b.prepend(e); return b; };
  const shift = (k, n) => { const d = new Date(k + 'T12:00:00'); d.setDate(d.getDate() + n); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); };
  const toMin = t => { const m = /^(\d{1,2}):(\d{2})/.exec(t || ''); return m ? Number(m[1]) * 60 + Number(m[2]) : null; };
  const clock = m => Math.floor(m / 60) % 24 + ' h ' + String(m % 60).padStart(2, '0');
  const hhmm = d => String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
  const read = (key, fallback) => { try { return JSON.parse(localStorage.getItem(key)) || fallback; } catch (e) { return fallback; } };
  // Repère prudent : aucune étude ne fixe de délai sûr ; 4 à 6 h sont souvent conseillées après la musculation.
  const AFTER = 360;

  function advice(key, time) {
    const strength = read('heritage-overreaching-v2', []).filter(e => String(e.date).slice(0, 10) === key && e.kind !== 'running' && e.items?.length);
    const open = key === now() && Object.values(read('heritage-session-meta-v1', {})).some(m => m?.at && new Date(m.at).toDateString() === new Date().toDateString());
    const at = toMin(time);
    if (open) return ['warn', 'Séance en cours', 'Attends 6 h après la fin pour garder ses bénéfices.'];
    if (!strength.length) return ['info', key === now() ? 'Pas encore de séance aujourd’hui' : 'Pas de séance ce jour-là',
      'Bain avant la muscu : au moins 2 h avant. Après la muscu : à partir de 6 h après la fin.'];
    const ends = strength.map(e => { const start = toMin(e.time); return start == null ? null : { end: start + (e.duration || 85), guess: !e.duration }; }).filter(Boolean);
    if (!ends.length) return ['warn', 'Séance faite, heure inconnue', 'Attends 6 h après la fin de ta séance.'];
    const last = ends.sort((a, b) => b.end - a.end)[0], ready = last.end + AFTER;
    const done = 'Séance finie ' + (last.guess ? 'vers ' : 'à ') + clock(last.end) + '. ';
    // Un bain pris avant le début de la séance n'est pas un bain « d'après ».
    if (at != null && strength.every(e => toMin(e.time) != null && at < toMin(e.time))) return ['ok', 'Bain avant la séance', 'Laisse au moins 2 h avant de t’entraîner.'];
    if (at != null && at >= ready) return ['ok', 'Bon moment', done + 'Plus de 6 h se sont écoulées.'];
    return ['warn', ready >= 23 * 60 ? 'Plutôt demain' : 'À partir de ' + clock(ready), done + 'Plus tôt, tu risques de freiner tes gains.'];
  }

  function benefits(temp, min) {
    const cold = temp <= 15, full = min >= 10 && min <= 15;
    const sore = cold && temp >= 11 && full ? 3 : cold && (full || min > 15 || min >= 5) ? 2 : cold && min >= 1 || min >= 10 ? 1 : 0;
    const jump = temp >= 5 && temp <= 10 && full ? 3 : cold && full || temp <= 10 && min >= 5 ? 2 : cold && min >= 1 ? 1 : 0;
    return [['Courbatures', sore, ['Peu étudié', 'Faible', 'Partiel', 'Dose étudiée']], ['Récupération', jump, ['Peu étudié', 'Faible', 'Partiel', 'Dose étudiée']],
      ['Stress et sommeil', cold && min >= .5 ? 2 : 0, ['Peu étudié', '', 'Possible, ~12 h', '']]];
  }

  function form() {
    const time = new Date(), baths = all(), recent = baths[baths.length - 1];
    let key, value;
    const load = k => {
      key = k; const saved = all().find(b => b.date === k);
      value = { temp: saved?.temp ?? recent?.temp ?? 12, min: saved?.min ?? recent?.min ?? 3, time: saved?.time || (k === now() ? hhmm(time) : ''), sky: saved?.sky || '', night: saved ? !!saved.night : k === now() && (time.getHours() >= 20 || time.getHours() < 7), saved: !!saved };
    };
    load(now());
    root.classList.add('is-form');
    const paint = () => {
      const head = h('div', 'body-head'); head.append(btn('body-back', '‹', () => { root.classList.remove('is-form'); render(); }, 'Retour'), h('h2', '', 'MON BAIN'), h('span'));
      const day = h('div', 'bath-winter'), next = btn('', '›', () => { load(shift(key, 1)); paint(); }, 'Jour suivant'); next.disabled = key >= now();
      day.append(btn('', '‹', () => { load(shift(key, -1)); paint(); }, 'Jour précédent'), h('strong', '', key === now() ? 'AUJOURD’HUI' : date(key)), next);
      const duo = h('div', 'bath-duo');
      [['temp', 'EAU', '°C', .5, 0, 25], ['min', 'TEMPS RESTÉ', 'min', .5, .5, 60]].forEach(([id, label, unit, step, low, high]) => {
        const card = h('div', 'bath-card'), figure = h('b', id === 'temp' ? 'is-temp' : '', fr(value[id]));
        if (id === 'temp') figure.style.color = shade(value.temp);
        figure.append(h('small', '', ' ' + unit));
        const move = d => { value[id] = Math.min(high, Math.max(low, Math.round((value[id] + d) * 2) / 2)); paint(); };
        const keys = h('div'); keys.append(btn('', '−', () => move(-step), label + ' : moins'), btn('', '+', () => move(step), label + ' : plus'));
        card.append(h('span', '', label), figure, keys); duo.append(card);
      });
      const when = h('div', 'bath-when'), label = h('label'), input = h('input'); input.type = 'time'; input.value = value.time; input.setAttribute('aria-label', 'Heure du bain');
      input.onchange = () => { value.time = input.value; const t = toMin(value.time); if (t != null) value.night = t >= 20 * 60 || t < 7 * 60; paint(); };
      label.append(h('span', '', 'HEURE'), input);
      const night = icon(btn('bath-night' + (value.night ? ' is-on' : ''), 'Nuit', () => { value.night = !value.night; paint(); }), MOON); night.setAttribute('aria-pressed', value.night);
      when.append(label, night);
      const sky = h('div', 'bath-sky');
      SKIES.forEach(([id, name, paths]) => { const b = icon(btn(value.sky === id ? 'is-on' : '', null, () => { value.sky = value.sky === id ? '' : id; paint(); }, name), paths); b.setAttribute('aria-pressed', value.sky === id); b.append(h('span', '', name)); sky.append(b); });
      const [tone, headline, text] = advice(key, value.time), tip = h('div', 'bath-tip is-' + tone);
      tip.append(h('b', '', headline), h('p', '', text));
      const gains = h('div', 'bath-gains'); gains.append(h('span', 'bath-label', 'BÉNÉFICES ATTENDUS'));
      benefits(value.temp, value.min).forEach(([name, level, words]) => {
        const row = h('div', 'bath-gain'), bar = h('i'); for (let i = 1; i <= 3; i++) bar.append(h('u', i <= level ? 'is-on' : ''));
        row.append(h('span', '', name), bar, h('em', '', words[level])); gains.append(row);
      });
      gains.append(h('p', '', value.temp < 10 && value.min > 10 ? 'Long pour une eau si froide : sors si tu t’engourdis ou grelottes fort.' : 'Repères tirés d’études, pas une mesure sur toi.'));
      const save = btn('body-primary', value.saved ? 'METTRE À JOUR' : 'ENREGISTRER', () => {
        let data; try { data = JSON.parse(localStorage.getItem('heritage-body-v1')) || {}; } catch (e) { data = {}; }
        const bath = { date: key, temp: value.temp, min: value.min, time: value.time, sky: value.sky, night: value.night };
        data.weights ||= []; data.measures ||= []; data.baths = [...(data.baths || []).filter(b => b.date !== key), bath].sort((a, b) => a.date.localeCompare(b.date));
        try { localStorage.setItem('heritage-body-v1', JSON.stringify(data)); } catch (e) { alert('Impossible d’enregistrer le bain sur cet appareil.'); return; }
        window.dispatchEvent(new Event('heritage-saved')); window.dispatchEvent(new Event('heritage-bath')); year = winter(key); root.classList.remove('is-form'); render();
      });
      const remove = value.saved ? btn('bath-remove', 'Supprimer ce bain', () => {
        if (!confirm('Supprimer le bain du ' + date(key) + ' ?')) return;
        const data = read('heritage-body-v1', {}); data.baths = (data.baths || []).filter(b => b.date !== key);
        try { localStorage.setItem('heritage-body-v1', JSON.stringify(data)); } catch (e) { alert('Impossible de supprimer le bain sur cet appareil.'); return; }
        window.dispatchEvent(new Event('heritage-saved')); window.dispatchEvent(new Event('heritage-bath')); root.classList.remove('is-form'); render();
      }) : '';
      root.replaceChildren(head, day, duo, when, sky, tip, gains, remove, save);
    };
    paint();
  }

  function render() {
    const baths = all(), current = winter(now());
    const years = [...new Set([...baths.map(b => winter(b.date)), current])].sort();
    const at = years.indexOf(year), list = baths.filter(b => winter(b.date) === year);
    const head = h('div', 'body-head'); head.append(btn('body-back', '‹', close, 'Retour'), h('h2', '', 'BAINS FROIDS'), btn('bath-add', '+', form, 'Ajouter un bain'));

    const pick = h('div', 'bath-winter');
    const step = (text, to, label) => { const b = btn('', text, () => { year = years[to]; render(); }, label); b.disabled = to < 0 || to >= years.length; return b; };
    pick.append(step('‹', at - 1, 'Hiver précédent'), h('strong', '', title(year)), step('›', at + 1, 'Hiver suivant'));

    const count = h('div', 'bath-count'); count.append(h('b', '', String(list.length)), h('span', '', list.length > 1 ? 'bains' : 'bain'));
    const info = h('p', 'bath-info', list.length ? 'Plus le cristal est foncé, plus l’eau était froide.' : 'Ton premier bain de l’hiver posera le premier cristal.');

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
        info.textContent = [date(b.date), Number.isFinite(b.temp) ? fr(b.temp) + ' °C' : 'température non notée', Number.isFinite(b.min) ? fr(b.min) + ' min' : 'durée non notée', b.time ? clock(toMin(b.time)) : '', SKIES.find(x => x[0] === b.sky)?.[1] || '', b.night ? 'nuit' : ''].filter(Boolean).join(' · ');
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
