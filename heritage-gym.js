/* HÉRITAGE — avant la séance (salle, forme, caféine) et mini-séries d'intensification. */
(() => {
  const META = 'heritage-session-meta-v1', LAST = 'heritage-gym-last';
  const PLACES = ['BASIC-FIT', 'SPORTFIT', 'AUTRES'];
  const FORMS = ['Très fatigué', 'Fatigué', 'Normal', 'En forme', 'Très en forme'];
  const get = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) || d; } catch (e) { return d; } };
  const set = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };
  const h = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const btn = (cls, text, fn) => { const b = h('button', cls, text); b.type = 'button'; b.onclick = fn; return b; };
  const num = v => { const n = parseFloat(String(v ?? '').replace(',', '.')); return Number.isFinite(n) ? n : 0; };

  const placeKey = x => !x?.place ? '' : x.place === 'AUTRES' ? 'AUTRES:' + String(x.placeNote || '').trim().toLowerCase() : x.place;
  const placeName = x => !x?.place ? '' : x.place === 'AUTRES' ? (x.placeNote || 'Autre salle') : x.place === 'SPORTFIT' ? 'SportFit' : 'Basic-Fit';
  const meta = key => get(META, {})[key] || null;
  const clear = key => { const all = get(META, {}); delete all[key]; set(META, all); };

  function ask(key, go, action = 'DÉMARRER LA SÉANCE') {
    document.querySelector('.gym-screen')?.remove();
    const saved = meta(key), fresh = saved && Date.now() - saved.at < 5 * 3600000, last = get(LAST, {});
    const s = { place: (fresh ? saved.place : last.place) || '', placeNote: (fresh ? saved.placeNote : last.placeNote) || '', form: fresh ? saved.form || 0 : 0, preworkout: !!(fresh && saved.preworkout) };
    // Déjà noté aujourd'hui (menu café ou séance précédente) : pré-coché, et jamais compté deux fois.
    const base = window.heritageCaffeine?.logged(key) || {}, mine = (fresh && saved.caffeine) || {};
    const plus = id => Math.max(0, (Number(mine[id]) || 0) - (Number(mine.base?.[id]) || 0));
    s.caffeine = { base, pre: !!base.pre || !!plus('pre') };
    ['monster', 'redbull', 'cafe', 'the'].forEach(id => { s.caffeine[id] = (base[id] || 0) + plus(id); });
    s.preworkout = s.caffeine.pre;
    const root = h('section', 'body-screen gym-screen'); root.setAttribute('role', 'dialog'); root.setAttribute('aria-label', 'Avant la séance');
    const head = h('div', 'body-head'); head.append(btn('body-back', '‹', () => root.remove()), h('h2', '', 'AVANT LA SÉANCE'), h('span'));
    const where = h('input'); where.type = 'text'; where.autocomplete = 'off'; where.maxLength = 60; where.placeholder = 'Nom de la salle'; where.setAttribute('aria-label', 'Nom de la salle');
    where.value = s.placeNote; where.oninput = () => { s.placeNote = where.value.trim(); };
    where.onfocus = () => root.classList.add('is-typing'); where.onblur = () => root.classList.remove('is-typing');
    where.onkeydown = e => { if (e.key === 'Enter') where.blur(); };
    const places = h('div', 'gym-places');
    const paint = () => { [...places.children].forEach((b, i) => { b.classList.toggle('is-on', s.place === PLACES[i]); b.setAttribute('aria-pressed', s.place === PLACES[i]); }); where.hidden = s.place !== 'AUTRES'; };
    PLACES.forEach(p => places.append(btn('', p, () => { s.place = s.place === p ? '' : p; paint(); if (s.place === 'AUTRES' && !where.value) where.focus(); })));
    const check = (text, fn) => { const b = btn('end-check', null, fn); b.append(h('i'), h('span', '', text)); return b; };
    const mark = (b, on) => { b.classList.toggle('is-checked', on); b.setAttribute('aria-pressed', on); b.firstChild.textContent = on ? '✓' : ''; };
    const forms = h('div', 'end-forms');
    FORMS.forEach((text, i) => { const b = check(text, () => { s.form = s.form === i + 1 ? 0 : i + 1; [...forms.children].forEach((x, j) => mark(x, s.form === j + 1)); }); mark(b, s.form === i + 1); forms.append(b); });
    const caf = check('', () => caffeineSheet(s, paintCaf)); caf.classList.add('end-pre');
    const paintCaf = () => { mark(caf, !!caffeine(s)); caf.lastChild.textContent = 'Caféine'; };
    paintCaf();
    const start = btn('body-primary gym-start', action, () => {
      const all = get(META, {}); all[key] = { ...s, at: Date.now() }; set(META, all);
      if (s.place) set(LAST, { place: s.place, placeNote: s.placeNote });
      root.remove();
      // Échauffement au début seulement : pas en reprenant une séance déjà commencée.
      if (action !== 'VALIDER' && !started(key)) warmup(go); else go();
    });
    paint();
    root.append(head, h('small', 'end-label', 'SALLE'), places, where, h('small', 'end-label', 'MA FORME'), forms, caf, start);
    document.body.append(root);
  }

  // ---------- Échauffement : un chrono seul à l'écran, avant le premier exercice ----------
  const WARM = 'heritage-warmup-min';
  const started = key => get('heritage-suspended-v1', {}).selected === key ||
    Object.entries(get('heritage-workout-draft-v1', {})).some(([id, d]) => id.startsWith(key + '|') && Object.values(d.items || {}).some(rows => rows.some(r => r.done || r.load || r.reps)));
  function warmup(go) {
    let minutes = Math.min(30, Math.max(1, Number(get(WARM, 5)) || 5)), left = minutes * 60000, end = 0, timer = 0;
    const root = h('section', 'body-screen gym-screen warm-screen'); root.setAttribute('role', 'dialog'); root.setAttribute('aria-label', 'Échauffement');
    const leave = () => { clearInterval(timer); root.remove(); };
    const head = h('div', 'body-head'); head.append(btn('body-back', '‹', leave), h('h2', '', 'ÉCHAUFFEMENT'), h('span'));
    const clock = h('strong', 'warm-clock'); clock.setAttribute('role', 'timer');
    const minus = btn('', '− 1 min', () => add(-1)), plus = btn('', '+ 1 min', () => add(1));
    const steps = h('div', 'warm-steps'); steps.append(minus, plus);
    const play = btn('warm-play', '', () => { if (end) stop(); else run(); paint(); });
    const reset = btn('warm-reset', 'Remettre à zéro', () => { stop(); left = minutes * 60000; paint(); });
    const rest = () => end ? Math.max(0, end - Date.now()) : left;
    const stop = () => { left = rest(); end = 0; clearInterval(timer); };
    const run = () => {
      if (!left) left = minutes * 60000;
      end = Date.now() + left;
      timer = setInterval(() => {
        if (!root.isConnected) { clearInterval(timer); return; }
        if (!rest()) { stop(); window.heritageComfort?.chime(); }
        paint();
      }, 250);
    };
    const add = d => {
      const next = Math.min(30, Math.max(1, minutes + d)); if (next === minutes) return;
      const shift = (next - minutes) * 60000; minutes = next; set(WARM, minutes);
      if (end) end += shift; else left = Math.max(0, left + shift);
      paint();
    };
    const paint = () => {
      const s = Math.ceil(rest() / 1000);
      clock.textContent = Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0');
      clock.classList.toggle('is-ending', !!end && s <= 5);
      play.textContent = end ? 'PAUSE' : !left ? 'RECOMMENCER' : left < minutes * 60000 ? 'REPRENDRE' : 'DÉMARRER LE CHRONO';
    };
    const middle = h('div', 'warm-middle'); middle.append(clock, steps, play, reset);
    root.append(head, middle, btn('body-primary gym-start', 'ATTAQUER LA SÉANCE', e => { clearInterval(timer); shatter(root, e); go(); }));
    paint(); document.body.append(root);
  }

  // L'écran se brise comme une vitre depuis le point touché et dévoile le premier exercice.
  // Une seule image dessinée sur un seul canevas : recopier l'écran par éclat faisait planter l'iPhone.
  function picture(screen, box, scale) {
    const image = document.createElement('canvas'); image.width = box.width * scale; image.height = box.height * scale;
    const c = image.getContext('2d'); c.scale(scale, scale);
    c.fillStyle = '#020b18'; c.fillRect(0, 0, box.width, box.height);
    screen.querySelectorAll('h2,strong,button').forEach(el => {
      const r = el.getBoundingClientRect(), st = getComputedStyle(el), x = r.left - box.left, y = r.top - box.top;
      if (el.tagName === 'BUTTON') {
        c.beginPath();
        const radius = Math.min(parseFloat(st.borderTopLeftRadius) || 0, r.height / 2);
        c.roundRect ? c.roundRect(x, y, r.width, r.height, radius) : c.rect(x, y, r.width, r.height);
        if (st.backgroundColor !== 'rgba(0, 0, 0, 0)') { c.fillStyle = st.backgroundColor; c.fill(); }
        if (parseFloat(st.borderTopWidth)) { c.strokeStyle = st.borderTopColor; c.stroke(); }
      }
      c.fillStyle = st.color; c.font = st.fontWeight + ' ' + st.fontSize + ' ' + st.fontFamily;
      c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText(el.textContent, x + r.width / 2, y + r.height / 2, r.width);
    });
    return image;
  }
  function shatter(screen, event) {
    const box = screen.getBoundingClientRect(), W = box.width, H = box.height;
    if (matchMedia('(prefers-reduced-motion: reduce)').matches) { screen.remove(); return; }
    let layer;
    try {
      const scale = Math.min(devicePixelRatio || 1, 2), image = picture(screen, box, scale);
      layer = document.createElement('canvas'); layer.className = 'shatter'; layer.setAttribute('aria-hidden', 'true');
      layer.width = image.width; layer.height = image.height;
      layer.style.cssText = 'left:' + box.left + 'px;top:' + box.top + 'px;width:' + W + 'px;height:' + H + 'px';
      const c = layer.getContext('2d');
      const cx = event?.clientX ? event.clientX - box.left : W / 2, cy = event?.clientY ? event.clientY - box.top : H * .9;
      const RAYS = 11, RINGS = [0, .12, .3, .58, 2], far = Math.hypot(W, H), jit = n => 1 + (Math.random() - .5) * n;
      const rays = Array.from({ length: RAYS }, (_, i) => (i + (Math.random() - .5) * .6) / RAYS * Math.PI * 2);
      // Points partagés entre éclats voisins : aucun trou dans la vitre avant qu'elle tombe.
      const points = rays.map(a => RINGS.map((r, k) => { const d = far * r * (k && r < 1 ? jit(.35) : 1); return [cx + Math.cos(a) * d, cy + Math.sin(a) * d]; }));
      const shards = [];
      for (let i = 0; i < RAYS; i++) for (let k = 0; k < RINGS.length - 1; k++) {
        const n = (i + 1) % RAYS, shape = [points[i][k], points[i][k + 1], points[n][k + 1], points[n][k]];
        const x = shape.reduce((t, p) => t + p[0], 0) / 4, y = shape.reduce((t, p) => t + p[1], 0) / 4;
        shards.push({ shape, x, y, delay: k * 35, angle: Math.atan2(y - cy, x - cx), push: Math.random() * 70 + 30, fall: H * (.45 + Math.random() * .4), turn: (Math.random() - .5) * 1.9 });
      }
      let start = 0;
      const draw = now => {
        const t = now - (start ||= now);
        c.setTransform(scale, 0, 0, scale, 0, 0); c.clearRect(0, 0, W, H);
        shards.forEach(s => {
          const p = Math.max(0, Math.min(1, (t - s.delay) / 1000));
          if (p >= 1) return;
          // D'abord la fissure (les éclats s'écartent à peine), puis la chute.
          const open = Math.min(1, p / .22) * 4, q = Math.max(0, (p - .22) / .78) ** 2;
          c.save(); c.globalAlpha = 1 - q;
          c.translate(s.x + Math.cos(s.angle) * (open + s.push * q), s.y + Math.sin(s.angle) * (open + s.push * q) + s.fall * q);
          c.rotate(s.turn * q); c.translate(-s.x, -s.y);
          c.beginPath(); s.shape.forEach((pt, i) => i ? c.lineTo(pt[0], pt[1]) : c.moveTo(pt[0], pt[1])); c.closePath();
          c.strokeStyle = 'rgba(225,238,255,.8)'; c.lineWidth = 2; c.stroke();
          c.clip(); c.drawImage(image, 0, 0, W, H);
          c.restore();
        });
        if (t < 1140 && layer.isConnected) requestAnimationFrame(draw); else layer.remove();
      };
      document.body.append(layer); draw(performance.now()); requestAnimationFrame(draw);
      setTimeout(() => layer.remove(), 2000);
    } catch (e) { layer?.remove(); }
    screen.remove();
  }

  // ---------- Caféine : une ou plusieurs prises, avec la quantité pour les boissons ----------
  function caffeine(entry) {
    const c = entry.caffeine || { pre: entry.preworkout };
    return [c.pre ? 'Pre-workout' : '', c.monster ? c.monster + ' Monster' : '', c.redbull ? c.redbull + ' Red Bull' : '', c.cafe ? c.cafe + (c.cafe > 1 ? ' cafés' : ' café') : '', c.the ? c.the + (c.the > 1 ? ' thés' : ' thé') : ''].filter(Boolean).join(', ');
  }
  function caffeineSheet(s, done) {
    document.querySelector('.x-view')?.remove();
    const view = h('div', 'x-view caf-view'), card = h('div', 'x-card'); view.setAttribute('role', 'dialog'); view.setAttribute('aria-label', 'Caféine');
    const c = s.caffeine;
    const changed = () => { s.preworkout = c.pre; done(); };
    const row = (key, text) => {
      const line = h('div', 'caf-row'), box = btn('end-check', null, () => { c[key] = key === 'pre' ? !c.pre : c[key] ? 0 : 1; paint(); changed(); });
      box.append(h('i'), h('span', '', text));
      let qty = null;
      if (key === 'pre') line.append(h('span'));
      else {
        qty = h('input'); qty.type = 'text'; qty.inputMode = 'numeric'; qty.maxLength = 2; qty.placeholder = 'Qté'; qty.setAttribute('aria-label', 'Quantité : ' + text);
        qty.onfocus = () => qty.select();
        qty.oninput = () => { c[key] = parseInt(qty.value, 10) || 0; paint(true); changed(); };
        line.append(qty);
      }
      const paint = typing => { const on = !!c[key]; box.classList.toggle('is-checked', on); box.setAttribute('aria-pressed', on); box.firstChild.textContent = on ? '✓' : ''; if (qty && !typing) qty.value = c[key] || ''; };
      paint(); line.append(box); return line;
    };
    card.append(h('h3', '', 'Caféine'), h('p', '', 'Un ou plusieurs choix'), row('pre', 'Pre-workout'), row('monster', 'Monster'), row('redbull', 'Red Bull'), row('cafe', 'Café'), row('the', 'Thé'), btn('body-primary', 'OK', () => view.remove()));
    view.append(card); view.onclick = e => { if (e.target === view) view.remove(); }; document.body.append(view);
  }

  // ---------- Techniques d'intensification ----------
  function technique(ex) {
    const text = [ex[3], ex[1], ...(ex[5] || [])].join(' ');
    const t = { partial: /partiel|\+\s*P\b/i.test(text) };
    if (/drop|dégressi|\+\s*DS\b/i.test(text)) Object.assign(t, { kind: 'drop', name: 'Drop set', short: 'DS', unit: 'Palier' });
    else if (/rest.?pause|\+\s*RP\b/i.test(text)) Object.assign(t, { kind: 'reps', name: 'Rest-pause', short: 'RP', unit: 'Mini-série', count: true });
    else if (/myo/i.test(text)) Object.assign(t, { kind: 'reps', name: 'Myo-reps', short: 'MYO', unit: 'Mini-série', count: true });
    else if (/cluster/i.test(text)) Object.assign(t, { kind: 'reps', name: 'Cluster', short: 'CL', unit: 'Bloc', count: false });
    return t.kind || t.partial ? t : null;
  }
  const superA = ex => /super\s*-?\s*set\s*A\b/i.test(ex[3] || '');
  const filled = x => !!x && ((x.items || []).some(i => i.load || i.reps) || !!x.partial);
  // Volume des mini-séries (les blocs d'un cluster sont déjà comptés dans les répétitions).
  const volume = s => !s.extra ? 0 : (s.extra.items || []).reduce((t, i) => t + (s.extra.kind === 'drop' ? num(i.load) * num(i.reps) : s.extra.count ? (num(i.load) || num(s.load)) * num(i.reps) : 0), 0);
  function text(s) {
    const x = s.extra; if (!filled(x)) return '';
    const items = (x.items || []).filter(i => i.load || i.reps);
    let out = '';
    if (items.length) out += ' ' + (x.kind === 'drop' ? '· drop ' + items.map(i => (i.load || '—') + ' kg × ' + (i.reps || '—')).join(', ') : '+ ' + items.map(i => (i.load ? i.load + ' kg × ' : '') + (i.reps || '—')).join(' + '));
    if (x.partial) out += ' · ' + x.partial + ' partielles';
    return out;
  }

  // Quelles séries portent la technique : la dernière, sauf les clusters (toutes les séries ; « S4-S5 » = séries 4 et 5).
  function apply(slide, ex) {
    const tech = technique(ex), body = slide.querySelector('.entry-set-row')?.parentElement;
    if (!tech || !body) return;
    const late = /clusters?\s*S4\s*-\s*S5/i.test(ex[1]);
    const run = () => [...body.children].forEach((row, i, all) => {
      const on = tech.name === 'Cluster' ? !late || i === 3 || i === 4 : i === all.length - 1;
      // Une saisie déjà faite sur une autre série reste visible.
      if (on || filled(row._fields.extra)) attach(row, tech, ex[0]);
      else { row._fields.note.hidden = true; row._fields.note.parentElement.querySelector('.x-btn')?.remove(); }
    });
    run(); new MutationObserver(run).observe(body, { childList: true });
  }
  // Décharge du drop set : 20 % de moins, arrondie à 2,5 kg (1 kg sous 20 kg).
  const lighter = load => { const v = num(load) * .8, step = v < 20 ? 1 : 2.5; return v > 0 ? String(Math.round(v / step) * step) : ''; };
  const loadOf = row => row._fields.load.value || row._fields.load.placeholder;
  // Les charges calculées suivent la charge de la série tant qu'elles n'ont pas été tapées à la main.
  function recompute(row) {
    const x = row._fields.extra; if (x?.kind !== 'drop') return;
    let base = loadOf(row);
    x.items.forEach(i => { if (i.auto) i.load = lighter(base) || i.load; base = i.load; });
  }
  document.addEventListener('input', e => { const row = e.target.closest?.('.entry-set-row'); if (row?._fields?.load === e.target) recompute(row); }, true);

  // Petit bouton à la place de la note ; la saisie s'ouvre dans une fiche en haut de l'écran.
  function attach(row, tech, exercise) {
    const note = row._fields.note, cell = note.parentElement, label = tech.short || 'P';
    note.hidden = true; cell.querySelector('.x-btn')?.remove();
    const b = btn('x-btn', '', () => sheet(row, tech, exercise, paint));
    const paint = () => {
      const x = row._fields.extra, n = (x?.items || []).filter(i => i.load || i.reps).length;
      b.textContent = filled(x) ? label + (n ? ' ·' + n : ' ·P') + ' ✓' : '+ ' + label;
      b.classList.toggle('is-on', filled(x));
      b.setAttribute('aria-label', (tech.name || 'Répétitions partielles') + ', série ' + row.firstChild.textContent);
    };
    cell.append(b); paint();
    const table = row.closest('table');
    if (table) { table.classList.add('has-x'); table.querySelectorAll('th')[3].textContent = label; }
  }
  function sheet(row, tech, exercise, done) {
    document.querySelector('.x-view')?.remove();
    const old = row._fields.extra || {}, before = row._fields.prevExtra || {};
    const items = (old.items || []).map(i => ({ ...i, manual: !i.auto && !!i.load }));
    const slots = () => Math.max(items.length, (before.items || []).length, 1);
    let partial = old.partial || '';
    // Palier calculé : 20 % sous la série, puis sous le palier précédent.
    const auto = k => lighter(k ? (items[k - 1]?.manual && items[k - 1].load) || auto(k - 1) : loadOf(row));
    const save = () => {
      const kept = items.map((i, k) => i && (i.manual && i.load || i.reps) ? { load: i.load || '', reps: i.reps || '', ...(tech.kind === 'drop' && !i.manual ? { auto: true, load: auto(k) } : null) } : null).filter(Boolean);
      row._fields.extra = kept.length || partial ? { kind: tech.kind || '', count: !!tech.count, items: kept, partial } : null;
      done(); row.dispatchEvent(new Event('change', { bubbles: true }));
    };
    const view = h('div', 'x-view'), card = h('div', 'x-card'); view.setAttribute('role', 'dialog'); view.setAttribute('aria-label', tech.name || 'Répétitions partielles');
    const list = h('div', 'x-list');
    const field = (value, placeholder, mode, label, fn) => { const i = h('input'); i.type = 'number'; i.step = 'any'; i.inputMode = mode; i.value = value || ''; i.placeholder = placeholder; i.setAttribute('aria-label', label); i.oninput = () => { fn(i.value); save(); }; return i; };
    let shown = slots();
    const draw = () => {
      list.replaceChildren();
      for (let k = 0; k < shown; k++) {
        const line = h('div', 'x-line is-drop'), prev = (before.items || [])[k] || {};
        const at = () => (items[k] = items[k] || { load: '', reps: '' });
        line.append(h('span', '', tech.unit + ' ' + (k + 1)));
        const drop = tech.kind === 'drop';
        const weight = field(drop && !items[k]?.manual ? auto(k) : items[k]?.load, drop ? 'kg' : prev.load || loadOf(row).replace('kg', '') || 'kg', 'decimal', 'Charge ' + tech.unit.toLowerCase() + ' ' + (k + 1), v => { at().load = v; at().manual = v !== ''; });
        if (drop) weight.dataset.palier = k;
        line.append(weight);
        line.append(field(items[k]?.reps, prev.reps || 'reps', 'numeric', 'Répétitions ' + tech.unit.toLowerCase() + ' ' + (k + 1), v => { at().reps = v; }));
        list.append(line);
      }
    };
    list.addEventListener('input', () => list.querySelectorAll('[data-palier]').forEach(i => { const k = +i.dataset.palier; if (!items[k]?.manual && i !== document.activeElement) i.value = auto(k); }));
    card.append(h('h3', '', (tech.name || 'Partielles') + ' · série ' + row.firstChild.textContent), h('p', '', exercise));
    if (tech.kind) { draw(); card.append(list, btn('x-add', '+ ' + tech.unit.toUpperCase(), () => { if (shown < 6) { shown++; draw(); } })); }
    if (tech.partial) { const line = h('div', 'x-line'); line.append(h('span', '', 'Partielles'), field(partial, before.partial || 'reps', 'numeric', 'Répétitions partielles', v => { partial = v; })); card.append(line); }
    const note = h('input', 'x-note'); note.type = 'text'; note.placeholder = 'Note'; note.value = row._fields.note.value; note.setAttribute('aria-label', 'Note');
    note.oninput = () => { row._fields.note.value = note.value; save(); };
    card.append(note, btn('body-primary', 'OK', () => view.remove()));
    view.append(card); view.onclick = e => { if (e.target === view) view.remove(); }; document.body.append(view);
  }
  document.addEventListener('click', e => { if (e.target.closest('.nav-item')) { document.querySelector('.gym-screen')?.remove(); document.querySelector('.x-view')?.remove(); } });
  // Secouer le téléphone : l'annulation n'efface plus rien (la fenêtre iOS se désactive dans les Réglages de l'iPhone).
  document.addEventListener('beforeinput', e => { if (e.inputType === 'historyUndo' || e.inputType === 'historyRedo') e.preventDefault(); }, true);

  // Changer l'ordre des exercices en les faisant glisser.
  function reorder(blocks, save) {
    const root = h('section', 'body-screen gym-screen order-screen'); root.setAttribute('role', 'dialog'); root.setAttribute('aria-label', 'Ordre des exercices');
    const head = h('div', 'body-head'); head.append(btn('body-back', '‹', () => root.remove()), h('h2', '', 'ORDRE'), h('span'));
    const list = h('div', 'order-list');
    blocks.forEach(block => {
      const row = h('div', 'order-row' + (block.done ? ' is-done' : '')); row.ids = block.ids;
      const text = h('div'); block.names.forEach(n => text.append(h('b', '', n)));
      if (block.done || block.ids.length > 1) text.append(h('small', '', block.done ? 'Terminé' : 'Superset'));
      const grip = h('span', 'order-grip', '≡'); grip.setAttribute('aria-hidden', 'true');
      row.append(text, grip); list.append(row);
      row.onpointerdown = e => {
        e.preventDefault(); row.setPointerCapture(e.pointerId); row.classList.add('is-moving');
        let y = e.clientY;
        row.onpointermove = m => {
          let dy = m.clientY - y;
          const prev = row.previousElementSibling, next = row.nextElementSibling;
          // On échange avec la voisine quand on a dépassé sa moitié.
          if (prev && dy < -prev.offsetHeight / 2) { const step = prev.offsetHeight + 8; list.insertBefore(prev, row.nextSibling); y -= step; dy += step; }
          else if (next && dy > next.offsetHeight / 2) { const step = next.offsetHeight + 8; list.insertBefore(next, row); y += step; dy -= step; }
          row.style.transform = 'translateY(' + dy + 'px)';
        };
        row.onpointerup = row.onpointercancel = () => { row.onpointermove = null; row.style.transform = ''; row.classList.remove('is-moving'); };
      };
    });
    const ok = btn('body-primary gym-start', 'VALIDER L’ORDRE', () => { const order = [...list.children].flatMap(r => r.ids); root.remove(); save(order); });
    root.append(head, h('p', 'order-hint', 'Fais glisser un exercice. Ceux qui changent de place ne comptent pas pour les comparaisons, seulement pour tes records.'), list, ok);
    document.body.append(root);
  }

  function menu() {
    document.querySelector('.x-view')?.remove();
    const api = window.heritageSession; if (!api) return;
    const view = h('div', 'x-view'), card = h('div', 'x-card x-menu'); view.setAttribute('role', 'dialog'); view.setAttribute('aria-label', 'Options de la séance');
    const item = (text, hint, fn, cls) => { const b = btn(cls || '', null, () => { view.remove(); fn?.(); }); b.append(h('b', '', text)); if (hint) b.append(h('small', '', hint)); card.append(b); };
    card.append(h('h3', '', 'Séance'));
    item('Suspendre la séance', 'Tu la reprends plus tard, chrono en pause', api.suspend);
    item('Terminer et enregistrer', 'Enregistre ce qui est saisi', api.finish);
    if (!api.running()) item('Changer de salle', 'Salle, forme, caféine', api.changeGym);
    item('Annuler la séance', 'Efface la saisie en cours', () => { if (confirm('Annuler la séance ? Ce que tu as saisi sera effacé.')) api.cancel(); }, 'is-danger');
    item('Continuer', '', null, 'is-close');
    view.append(card); view.onclick = e => { if (e.target === view) view.remove(); }; document.body.append(view);
  }
  document.addEventListener('click', e => { if (e.target.closest('.session-more')) menu(); });

  window.heritageGym = { reorder, caffeine, ask, meta, clear, placeKey, placeName, technique, superA, attach, apply, volume, text, filled };
})();
