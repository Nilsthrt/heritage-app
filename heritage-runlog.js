// Running : une chaussure par sortie, comparées d'un mois à l'autre, et la saisie d'une course.
(() => {
  const NS = 'http://www.w3.org/2000/svg';
  const h = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const s = (parent, tag, attrs, text) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); if (text != null) e.textContent = text; parent.append(e); return e; };
  const btn = (cls, text, run, label) => { const b = h('button', cls, text); b.type = 'button'; if (label) b.setAttribute('aria-label', label); b.addEventListener('click', run); return b; };
  const icon = (parent, paths) => { const e = document.createElementNS(NS, 'svg'); e.setAttribute('viewBox', '0 0 24 24'); e.setAttribute('aria-hidden', 'true'); e.innerHTML = paths; parent.prepend(e); return e; };
  const num = v => { const n = Number(String(v ?? '').replace(',', '.')); return Number.isFinite(n) && n > 0 ? n : 0; };
  const fr = v => String(Math.round(v * 10) / 10).replace('.', ',');
  const day = d => d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  const now = () => day(new Date());
  const MONTHS = ['JANVIER', 'FÉVRIER', 'MARS', 'AVRIL', 'MAI', 'JUIN', 'JUILLET', 'AOÛT', 'SEPTEMBRE', 'OCTOBRE', 'NOVEMBRE', 'DÉCEMBRE'];
  const label = m => MONTHS[Number(m.slice(5)) - 1] + ' ' + m.slice(0, 4);
  const previous = m => day(new Date(Number(m.slice(0, 4)), Number(m.slice(5)) - 2, 1)).slice(0, 7);
  const short = k => k.slice(8, 10) + '/' + k.slice(5, 7);
  const shift = (k, n) => { const d = new Date(k + 'T12:00:00'); d.setDate(d.getDate() + n); return day(d); };
  const seconds = v => String(v || '').split(':').reduce((t, n) => t * 60 + Number(n), 0) || 0;
  const typed = v => { const d = v.replace(/\D/g, '').slice(0, 6); return d.length < 3 ? d : d.length < 5 ? d.slice(0, -2) + ':' + d.slice(-2) : d.slice(0, -4) + ':' + d.slice(-4, -2) + ':' + d.slice(-2); };
  const ms = t => Math.floor(t / 60) + ':' + String(Math.round(t % 60)).padStart(2, '0');
  const toMin = t => { const m = /^(\d{1,2}):(\d{2})/.exec(t || ''); return m ? Number(m[1]) * 60 + Number(m[2]) : null; };
  const clock = m => Math.floor(m / 60) % 24 + ' h ' + String(Math.round(m % 60)).padStart(2, '0');
  const long = m => m < 60 ? Math.round(m) + ' min' : Math.floor(m / 60) + ' h ' + String(Math.round(m % 60)).padStart(2, '0');
  const read = (key, fallback) => { try { return JSON.parse(localStorage.getItem(key)) || fallback; } catch (e) { return fallback; } };

  const SHOE = 'M3 16.5V9.2l3.4-1 2.6 3.1 6.2 2c3.6.8 5.8 1.7 5.8 3.9v.9H3zM3 16.5h18M10.2 11.7l1.6-1.6M12.8 12.6l1.6-1.6';
  const SKIES = [
    ['sun', 'Soleil', '<circle cx="12" cy="12" r="4"/><path d="M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8"/>'],
    ['partly', 'Éclaircies', '<circle cx="8" cy="8" r="3"/><path d="M8 2v1.5M2 8h1.5M3.8 3.8l1 1M12.2 3.8l-1 1M9 20h9a3.5 3.5 0 0 0 .3-7 5 5 0 0 0-9.6 1.2A3 3 0 0 0 9 20z"/>'],
    ['cloud', 'Nuages', '<path d="M7 19h11a4 4 0 0 0 .4-8 6 6 0 0 0-11.6 1.4A3.4 3.4 0 0 0 7 19z"/>'],
    ['rain', 'Pluie', '<path d="M7 15h11a4 4 0 0 0 .4-8 6 6 0 0 0-11.6 1.4A3.4 3.4 0 0 0 7 15zM8 18l-1 3M13 18l-1 3M18 18l-1 3"/>'],
    ['wind', 'Vent', '<path d="M3 9h11a2.5 2.5 0 1 0-2.4-3.2M3 13h15a3 3 0 1 1-2.9 3.8M3 17h6"/>']
  ];
  const MOON = '<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z"/>';
  // Plus la chaussure est foncée, plus la sortie était longue.
  const shade = km => km < 3 ? '#f2fbff' : km < 5 ? '#a9d8fa' : km < 8 ? '#68b0ee' : km < 12 ? '#3b87e6' : '#2463d6';

  const all = () => window.heritageRuns.list().map(r => ({ ...r.running, date: r.date, distance: num(r.running?.km), secs: seconds(r.running?.time) }))
    .sort((a, b) => a.date.localeCompare(b.date));
  function stats(list) {
    const paces = list.filter(r => r.distance && r.secs).map(r => r.secs / r.distance), sum = a => a.reduce((t, v) => t + v, 0);
    return { count: list.length, km: list.length ? sum(list.map(r => r.distance)) : null, long: list.length ? Math.max(...list.map(r => r.distance)) : null,
      total: list.length ? sum(list.map(r => r.secs)) / 60 : null, best: paces.length ? Math.min(...paces) : null };
  }

  let root = null, month = null;
  function close() { root?.remove(); root = null; }
  function open() {
    close(); month = now().slice(0, 7);
    root = h('section', 'body-screen bath-screen run-log'); root.setAttribute('role', 'dialog'); root.setAttribute('aria-label', 'Running');
    document.body.append(root); render();
  }

  function render() {
    root.classList.remove('is-form');
    const runs = all(), current = now().slice(0, 7), of = m => runs.filter(r => r.date.startsWith(m));
    const months = [...new Set([...runs.map(r => r.date.slice(0, 7)), previous(current), current])].sort();
    // Les mois sans course restent dans la liste : on avance mois par mois.
    for (let m = current; m > months[0]; m = previous(m)) if (!months.includes(m)) months.push(m);
    months.sort();
    const at = months.indexOf(month), list = of(month), last = previous(month);
    const head = h('div', 'body-head'); head.append(btn('body-back', '‹', close, 'Retour'), h('h2', '', 'RUNNING'), btn('bath-add', '+', form, 'Ajouter une course'));
    const pick = h('div', 'bath-winter');
    const step = (text, to, label) => { const b = btn('', text, () => { month = months[to]; render(); }, label); b.disabled = to < 0 || to >= months.length; return b; };
    pick.append(step('‹', at - 1, 'Mois précédent'), h('strong', '', label(month)), step('›', at + 1, 'Mois suivant'));
    const count = h('div', 'bath-count'); count.append(h('b', '', String(list.length)), h('span', '', list.length > 1 ? 'sorties' : 'sortie'));
    const info = h('p', 'bath-info', list.length ? 'Plus la chaussure est foncée, plus la sortie était longue.' : 'Ta première sortie du mois posera la première chaussure.');

    let cols = 4; while (Math.ceil(Math.max(20, list.length) / cols) > cols + 1) cols++;
    const slots = Math.ceil(Math.max(20, list.length) / cols) * cols, rows = slots / cols;
    const svg = document.createElementNS(NS, 'svg'); svg.setAttribute('viewBox', `0 0 ${cols * 80} ${rows * 76}`); svg.setAttribute('class', 'bath-grid');
    let picked = null;
    const shoe = (parent, x, y, k, color) => s(parent, 'path', { d: SHOE, transform: `translate(${x - 12 * k} ${y - 12 * k}) scale(${k})`, fill: 'none', stroke: color, 'stroke-width': 1.6, 'stroke-linecap': 'round', 'stroke-linejoin': 'round' });
    for (let i = 0; i < slots; i++) {
      const x = i % cols * 80 + 40, y = Math.floor(i / cols) * 76 + 38, r = list[i];
      if (!r) { s(svg, 'circle', { cx: x, cy: y, r: 32, fill: 'none', stroke: 'rgba(255,255,255,.12)', 'stroke-dasharray': '3 5' }); shoe(svg, x, y, 1, 'rgba(255,255,255,.11)'); continue; }
      const g = s(svg, 'g', { class: 'bath-cell', role: 'button', tabindex: 0 });
      const ring = s(g, 'circle', { cx: x, cy: y, r: 32, fill: '#0d2342', stroke: shade(r.distance), 'stroke-opacity': .35, 'stroke-width': 1.5 });
      shoe(g, x, y - 7, 1.35, shade(r.distance));
      s(g, 'text', { x, y: y + 23, 'text-anchor': 'middle' }, fr(r.distance) + ' km');
      g.addEventListener('click', () => {
        picked?.setAttribute('stroke-opacity', .35); ring.setAttribute('stroke-opacity', 1); picked = ring;
        info.textContent = [short(r.date), fr(r.distance) + ' km', r.time, r.pace && r.pace + ' /km', r.hour && clock(toMin(r.hour)), SKIES.find(x => x[0] === r.sky)?.[1], r.night && 'nuit'].filter(Boolean).join(' · ');
        info.classList.add('is-picked');
      });
    }

    const before = of(last), a = stats(list), p = stats(before), table = h('div', 'bath-compare');
    const row = (cls, ...cells) => { const r = h('div', 'bath-row ' + cls); cells.forEach(c => r.append(c)); table.append(r); };
    row('bath-th', h('span'), h('span', '', month === current ? 'CE MOIS' : MONTHS[Number(month.slice(5)) - 1]), h('span', '', MONTHS[Number(last.slice(5)) - 1]), h('span'));
    [['Sorties', 'count', v => fr(v), fr], ['Distance', 'km', v => fr(v) + ' km', fr], ['La plus longue', 'long', v => fr(v) + ' km', fr], ['Temps total', 'total', long, long], ['Meilleure allure', 'best', ms, ms]].forEach(([label, key, show, gap]) => {
      const v = a[key], w = before.length ? p[key] : null, diff = v != null && w != null ? Math.round((v - w) * 10) / 10 : null;
      row('', h('span', '', label), h('b', '', v == null ? '–' : show(v)), h('span', '', w == null ? '–' : show(w)),
        h('i', '', diff == null ? '' : diff === 0 ? '=' : (diff > 0 ? '▲' : '▼') + ' ' + gap(Math.abs(diff))));
    });
    let note = 'La comparaison se remplira dès le mois prochain.';
    if (before.length) {
      if (month === current) { const upto = before.filter(r => r.date.slice(8) <= now().slice(8)); note = 'Le mois dernier à la même date : ' + upto.length + (upto.length > 1 ? ' sorties.' : ' sortie.'); }
      else note = 'Comparé au mois précédent.';
    }
    root.replaceChildren(head, pick, count, info, svg, table, h('p', 'bath-note', note));
  }

  // Repères : au moins 3 h d'écart avec la musculation, pour garder la force explosive.
  const GAP = 180;
  function advice(key, hour, minutes) {
    const strength = read('heritage-overreaching-v2', []).filter(e => String(e.date).slice(0, 10) === key && e.kind !== 'running' && e.items?.length);
    const live = key === now() && Object.values(read('heritage-session-meta-v1', {})).some(m => m?.at && new Date(m.at).toDateString() === new Date().toDateString());
    if (live) return ['warn', 'Séance en cours', 'Attends 3 h après la fin pour courir.'];
    if (!strength.length) return ['info', key === now() ? 'Pas encore de séance aujourd’hui' : 'Pas de séance ce jour-là', 'Cours avant, au moins 3 h avant la muscu, ou au moins 3 h après.'];
    const ends = strength.map(e => { const start = toMin(e.time); return start == null ? null : { start, end: start + (e.duration || 85), guess: !e.duration }; }).filter(Boolean);
    if (!ends.length) return ['warn', 'Séance faite, heure inconnue', 'Attends 3 h après la fin de ta séance.'];
    const last = [...ends].sort((a, b) => b.end - a.end)[0], ready = last.end + GAP, at = toMin(hour);
    const done = 'Séance finie ' + (last.guess ? 'vers ' : 'à ') + clock(last.end) + '. ';
    if (at != null && ends.every(e => at + minutes <= e.start)) return ends.every(e => e.start - at - minutes >= GAP) ? ['ok', 'Course avant la séance', 'Plus de 3 h d’écart : bien séparé.'] : ['warn', 'Course proche de la séance', 'Moins de 3 h avant la muscu : jambes moins fraîches.'];
    if (at != null && at >= ready) return ['ok', 'Bon moment', done + 'Plus de 3 h se sont écoulées.'];
    return ['warn', ready >= 23 * 60 ? 'Plutôt demain' : 'À partir de ' + clock(ready), done + 'En 6 h c’est encore mieux.'];
  }

  function form() {
    let key, value;
    const load = k => {
      const saved = window.heritageRuns.get(k)?.running, time = new Date(), today = k === now();
      key = k; value = { ...saved, km: String(saved?.km || '').replace('.', ','), time: saved?.time || '', pace: saved?.pace || '',
        hour: saved?.hour || (today && !saved ? String(time.getHours()).padStart(2, '0') + ':' + String(time.getMinutes()).padStart(2, '0') : ''),
        sky: saved?.sky || '', night: saved ? !!saved.night : today && (time.getHours() >= 20 || time.getHours() < 7), saved: !!saved };
    };
    load(now());
    root.classList.add('is-form');
    const paint = () => {
      const head = h('div', 'body-head'); head.append(btn('body-back', '‹', render, 'Retour'), h('h2', '', 'MA COURSE'), h('span'));
      const days = h('div', 'bath-winter'), next = btn('', '›', () => { load(shift(key, 1)); paint(); }, 'Jour suivant'); next.disabled = key >= now();
      days.append(btn('', '‹', () => { load(shift(key, -1)); paint(); }, 'Jour précédent'), h('strong', '', key === now() ? 'AUJOURD’HUI' : short(key)), next);

      const trio = h('div', 'run-trio'), tip = h('div'), gains = h('div', 'bath-gains');
      const box = (label, unit, mode, placeholder, id) => {
        const wrap = h('label', 'bath-card'), input = h('input'); input.type = 'text'; input.inputMode = mode; input.autocomplete = 'off'; input.placeholder = placeholder; input.value = value[id]; input.setAttribute('aria-label', label);
        wrap.append(h('span', '', label), input, h('small', '', unit)); trio.append(wrap); return input;
      };
      const km = box('DISTANCE', 'km', 'decimal', '0,0', 'km'), time = box('TEMPS', 'mm:ss', 'numeric', '00:00', 'time'), pace = box('ALLURE', '/km', 'numeric', 'auto', 'pace');
      pace.readOnly = true;
      const update = () => {
        const d = num(value.km), t = value.time.includes(':') ? seconds(value.time) : 0, minutes = t / 60;
        value.pace = pace.value = d && t ? ms(t / d) : '';
        const [tone, headline, text] = advice(key, value.hour, minutes);
        tip.className = 'bath-tip is-' + tone; tip.replaceChildren(h('b', '', headline), h('p', '', text));
        // Semaine du lundi au dimanche, avec la course en cours de saisie.
        const monday = shift(key, -((new Date(key + 'T12:00:00').getDay() + 6) % 7)), sunday = shift(monday, 6);
        const week = all().filter(r => r.date >= monday && r.date <= sunday && r.date !== key).reduce((sum, r) => sum + r.secs / 60, 0) + minutes;
        const weights = read('heritage-body-v1', {}).weights || [], weight = num(weights[weights.length - 1]?.kg);
        const line = (name, level, words) => { const row = h('div', 'bath-gain'), bar = h('i'); for (let i = 1; i <= 3; i++) bar.append(h('u', i <= level ? 'is-on' : '')); row.append(h('span', '', name), bar, h('em', '', words)); gains.append(row); };
        gains.replaceChildren(h('span', 'bath-label', 'BÉNÉFICES ATTENDUS'));
        line('Cœur, repère semaine', week >= 75 ? 3 : week >= 40 ? 2 : week > 0 ? 1 : 0, Math.round(week) + ' / 75 min');
        line('Longévité', minutes >= 5 ? 3 : 0, minutes >= 5 ? 'Dès 5 à 10 min' : 'Dès 5 min');
        line('Énergie dépensée', d >= 8 ? 3 : d >= 4 ? 2 : d > 0 ? 1 : 0, d ? '≈ ' + Math.round(d * (weight || 70) / 10) * 10 + ' kcal' : '–');
        gains.append(h('p', '', (d && t ? fr(d / t * 3600) + ' km/h. ' : '') + 'Estimations d’après les études, pas une mesure sur toi.'));
      };
      km.oninput = () => { value.km = km.value; update(); };
      time.oninput = () => { value.time = time.value = typed(time.value); update(); };

      const when = h('div', 'bath-when'), label = h('label'), input = h('input'); input.type = 'time'; input.value = value.hour; input.setAttribute('aria-label', 'Heure de la course');
      input.onchange = () => { value.hour = input.value; const t = toMin(value.hour); if (t != null) value.night = t >= 20 * 60 || t < 7 * 60; paint(); };
      label.append(h('span', '', 'HEURE'), input);
      const night = btn('bath-night' + (value.night ? ' is-on' : ''), 'Nuit', () => { value.night = !value.night; paint(); }); icon(night, MOON); night.setAttribute('aria-pressed', value.night);
      when.append(label, night);
      const sky = h('div', 'bath-sky');
      SKIES.forEach(([id, name, paths]) => { const b = btn(value.sky === id ? 'is-on' : '', null, () => { value.sky = value.sky === id ? '' : id; paint(); }, name); icon(b, paths); b.setAttribute('aria-pressed', value.sky === id); b.append(h('span', '', name)); sky.append(b); });

      const file = h('input'), garmin = btn('run-garmin', 'Importer une course Garmin', () => file.click()); file.type = 'file'; file.hidden = true;
      file.onchange = async () => {
        if (!file.files[0]) return;
        try {
          const m = await window.heritageImport.read(file.files[0]);
          if (m.date && m.date <= now()) load(m.date.slice(0, 10));
          Object.assign(value, { km: m.km.replace('.', ','), time: m.time, pace: m.pace }, m.hr ? { hr: m.hr } : {}, m.ascent ? { ascent: m.ascent } : {});
          paint();
        } catch (e) { alert('Fichier non reconnu : choisis un .fit, .tcx, .gpx ou le .zip de Garmin.'); }
      };

      const save = btn('body-primary', value.saved ? 'METTRE À JOUR' : 'ENREGISTRER', () => {
        if (!num(value.km) || !value.time.includes(':')) { alert('Renseigne la distance et le temps.'); return; }
        const { saved, ...run } = value; run.km = String(num(value.km));
        if (!window.heritageRuns.save(key, run)) return;
        month = key.slice(0, 7); render();
      });
      const remove = value.saved ? btn('bath-remove', 'Supprimer cette course', () => {
        if (confirm('Supprimer la course du ' + short(key) + ' ?') && window.heritageRuns.remove(key)) render();
      }) : '';
      update();
      root.replaceChildren(head, days, trio, when, sky, tip, gains, garmin, file, remove, save);
    };
    paint();
  }

  const entry = () => {
    const title = document.querySelector('#dashboard > h2'); if (!title || document.getElementById('openRun')) return;
    const b = btn('', null, open, 'Mes courses'); b.id = 'openRun';
    b.innerHTML = '<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="' + SHOE + '"/></svg>';
    title.after(b);
  };
  entry();
  document.addEventListener('click', e => { if (e.target.closest('.nav-item')) close(); });
})();
