/* HÉRITAGE — Créer ma propre séance : choisir les exercices, régler chacun, nommer, puis lancer. */
(() => {
  const KEY = 'heritage-custom-v1';
  const read = () => { try { const d = JSON.parse(localStorage.getItem(KEY)); return { sessions: d?.sessions || {}, exercises: d?.exercises || [] }; } catch (e) { return { sessions: {}, exercises: [] }; } };
  const write = data => {
    try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (e) { alert('Enregistrement impossible sur cet appareil.'); return false; }
    window.heritageCustom.inject(); window.dispatchEvent(new Event('heritage-saved')); return true;
  };
  const h = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const btn = (cls, text, fn, label) => { const b = h('button', cls, text); b.type = 'button'; b.onclick = fn; if (label) b.setAttribute('aria-label', label); return b; };
  const input = (value, placeholder, label, on) => { const i = h('input'); i.type = 'text'; i.autocomplete = 'off'; i.value = value; i.placeholder = placeholder; i.setAttribute('aria-label', label); i.oninput = () => on(i.value); return i; };
  const restText = s => s < 60 ? s + ' s' : Math.floor(s / 60) + ' min' + (s % 60 ? ' ' + (s % 60) : '');
  const plain = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
  const FILTERS = ['TOUS', 'PUSH', 'PULL', 'LEGS', 'UPPER', 'LOWER', 'PERSO'];

  let root, body, title, back, draft, filter = 'TOUS', query = '', page = 0;

  function close() { root?.remove(); root = null; }
  function screen(name, onBack) { title.textContent = name; back.onclick = onBack; body.replaceChildren(); }
  function open() {
    close();
    root = h('section', 'body-screen custom-screen'); root.setAttribute('role', 'dialog'); root.setAttribute('aria-label', 'Créer ma séance');
    const head = h('div', 'body-head'); back = btn('body-back', '‹', close, 'Retour'); title = h('h2'); head.append(back, title, h('span'));
    body = h('div', 'body-content'); root.append(head, body); document.body.append(root);
    saved().length ? home() : create();
  }
  const saved = () => Object.entries(read().sessions).filter(([, s]) => !s.deleted);
  function create() { draft = { id: null, name: '', exercises: [] }; filter = 'TOUS'; query = ''; page = 0; pick(); }
  function launch(id) { close(); window.heritageStart(id); }

  // Mes séances enregistrées
  function home(at = 0) {
    screen('MES SÉANCES', close);
    const all = saved(), size = innerHeight < 700 ? 6 : 8, pages = Math.max(1, Math.ceil(all.length / size));
    at = Math.min(at, pages - 1);
    const list = h('div', 'custom-list');
    all.slice(at * size, at * size + size).forEach(([id, s]) => {
      const row = h('div', 'custom-saved');
      const go = btn('custom-go', null, () => launch(id), 'Commencer ' + s.name);
      go.append(h('b', '', s.name), h('small', '', s.exercises.length + (s.exercises.length > 1 ? ' exercices' : ' exercice')));
      row.append(go,
        btn('', '✎', () => { draft = { id, name: s.name, exercises: s.exercises.map(e => ({ ...e })) }; filter = 'TOUS'; query = ''; page = 0; pick(); }, 'Modifier ' + s.name),
        btn('', '×', () => { if (!confirm('Supprimer la séance « ' + s.name + ' » ? L’historique est conservé.')) return; const d = read(); d.sessions[id].deleted = true; if (write(d)) home(at); }, 'Supprimer ' + s.name));
      list.append(row);
    });
    body.append(list);
    if (pages > 1) body.append(pager(at, pages, home));
    body.append(btn('body-primary custom-main', '+ NOUVELLE SÉANCE', create));
  }
  function pager(at, pages, go) {
    const p = h('div', 'body-pager'), prev = btn('', '‹', () => go(at - 1), 'Page précédente'), next = btn('', '›', () => go(at + 1), 'Page suivante');
    prev.disabled = at === 0; next.disabled = at === pages - 1;
    p.append(prev, h('span', '', (at + 1) + ' / ' + pages), next); return p;
  }

  // Étape 1 : cocher les exercices
  function catalog() {
    const list = window.heritageCustom.catalog();
    read().exercises.forEach(name => { if (!list.some(e => e.name === name)) list.push({ name, groups: ['PERSO'] }); });
    return list.sort((a, b) => a.name.localeCompare(b.name, 'fr'));
  }
  function pick() {
    screen('EXERCICES', () => saved().length ? home() : close());
    const search = input(query, 'Chercher ou ajouter un exercice', 'Chercher ou ajouter un exercice', v => { query = v; page = 0; fill(); });
    search.className = 'custom-search';
    const chips = h('div', 'body-ranges custom-filters');
    FILTERS.forEach(f => chips.append(btn(f === filter ? 'is-on' : '', f, () => { filter = f; page = 0; [...chips.children].forEach(c => c.classList.toggle('is-on', c.textContent === f)); fill(); })));
    const list = h('div', 'custom-list custom-pick'), nav = h('div', 'custom-nav-pages');
    const next = btn('body-primary custom-main', '', () => { if (draft.exercises.length) settings(0); });
    body.append(search, chips, list, nav, next);
    const chosen = name => draft.exercises.findIndex(e => e.name === name);
    const count = () => { const n = draft.exercises.length; next.textContent = n ? 'RÉGLER ' + n + (n > 1 ? ' EXERCICES' : ' EXERCICE') : 'COCHE TES EXERCICES'; next.disabled = !n; };
    const toggle = name => { const i = chosen(name); if (i < 0) draft.exercises.push({ name, sets: 3, reps: '8-12', rest: 120, tempo: '', note: '' }); else draft.exercises.splice(i, 1); fill(); };
    function fill() {
      const q = plain(query), all = catalog();
      const items = all.filter(e => (filter === 'TOUS' || e.groups.includes(filter)) && (!q || plain(e.name).includes(q)));
      const rows = items.map(e => {
        const on = chosen(e.name) >= 0, row = btn('custom-ex' + (on ? ' is-checked' : ''), null, () => toggle(e.name));
        row.setAttribute('role', 'checkbox'); row.setAttribute('aria-checked', on);
        row.append(h('i', '', on ? '✓' : ''), h('span', '', e.name)); return row;
      });
      if (q && !all.some(e => plain(e.name) === q)) rows.unshift(btn('custom-ex custom-add', '+ Ajouter « ' + query.trim() + ' »', () => {
        const name = query.trim(), d = read(); d.exercises.push(name);
        if (!write(d)) return;
        query = search.value = ''; filter = 'TOUS'; page = 0; [...chips.children].forEach(c => c.classList.toggle('is-on', c.textContent === filter));
        search.blur(); toggle(name);
      }));
      // Autant de lignes que l'écran le permet, le reste en pages (glisser ou ‹ ›).
      list.replaceChildren(); nav.replaceChildren();
      const size = Math.max(3, Math.floor(list.clientHeight / 46)), pages = Math.max(1, Math.ceil(rows.length / size));
      page = Math.max(0, Math.min(page, pages - 1));
      list.append(...rows.slice(page * size, page * size + size));
      if (!rows.length) list.append(h('p', 'custom-empty', 'Aucun exercice ici. Tape son nom pour l’ajouter.'));
      nav.append(pager(page, pages, to => { page = to; fill(); }));
      list.onswipe = dir => { if (page + dir >= 0 && page + dir < pages) { page += dir; fill(); } };
      count();
    }
    let x = 0, y = 0, swiped = 0;
    list.addEventListener('touchstart', e => { x = e.touches[0].clientX; y = e.touches[0].clientY; }, { passive: true });
    list.addEventListener('touchend', e => { const dx = e.changedTouches[0].clientX - x, dy = e.changedTouches[0].clientY - y; if (Math.abs(dx) > 45 && Math.abs(dx) > Math.abs(dy) * 1.5) { swiped = Date.now(); list.onswipe(dx < 0 ? 1 : -1); } }, { passive: true });
    list.addEventListener('click', e => { if (Date.now() - swiped < 400) e.stopPropagation(); }, true);
    fill();
  }

  // Étape 2 : un exercice par écran, puis le nom de la séance
  function settings(start) {
    screen('RÉGLAGES', pick);
    const progress = h('div', 'custom-progress'), count = h('span'), bar = h('div', 'plan-like-bar'), fill = h('span');
    bar.append(fill); progress.append(count, bar);
    const track = h('div', 'custom-track'), nav = h('div', 'custom-footer');
    const total = draft.exercises.length;
    const stepper = (label, value, show, step, min, max, set) => {
      const box = h('div', 'custom-step'), out = h('strong', '', show(value));
      const move = d => { value = Math.max(min, Math.min(max, value + d)); out.textContent = show(value); set(value); };
      box.append(h('small', '', label), btn('', '−', () => move(-step), 'Moins : ' + label), out, btn('', '+', () => move(step), 'Plus : ' + label));
      return box;
    };
    const field = (label, control) => { const f = h('label', 'custom-field'); f.append(h('small', '', label), control); return f; };
    draft.exercises.forEach((ex, i) => {
      const slide = h('div', 'custom-slide');
      const two = h('div', 'custom-two');
      two.append(field('RÉPÉTITIONS', input(ex.reps, '8-12', 'Répétitions', v => ex.reps = v)), field('TEMPO (FACULTATIF)', input(ex.tempo, '3-0-1', 'Tempo', v => ex.tempo = v)));
      slide.append(h('h3', '', ex.name), two, field('NOTE (FACULTATIVE)', input(ex.note, 'Technique, réglage…', 'Note', v => ex.note = v)),
        stepper('SÉRIES', ex.sets, String, 1, 1, 12, v => ex.sets = v),
        stepper('REPOS', ex.rest, restText, 15, 15, 600, v => ex.rest = v),
        btn('custom-remove', 'Retirer de la séance', () => { draft.exercises.splice(i, 1); draft.exercises.length ? settings(Math.min(i, draft.exercises.length - 1)) : pick(); }));
      track.append(slide);
    });
    const last = h('div', 'custom-slide');
    const name = input(draft.name, 'Ex. : Haut du corps express', 'Nom de la séance', v => { draft.name = v; });
    const recap = h('ul', 'custom-recap');
    const summary = () => recap.replaceChildren(...draft.exercises.slice(0, 8).map(e => h('li', '', e.sets + ' × ' + (e.reps || '—') + ' · ' + e.name)), ...(total > 8 ? [h('li', '', '+ ' + (total - 8) + ' autres')] : []));
    last.append(h('h3', '', 'Nom de la séance'), field('TITRE', name), recap);
    track.append(last);

    const save = () => {
      const data = read(), id = draft.id || 'custom:' + Date.now().toString(36);
      const taken = saved().filter(([k]) => k !== id).map(([, s]) => s.name);
      const base = draft.name.trim() || 'Ma séance';
      let title = base; for (let n = 2; taken.includes(title); n++) title = base + ' ' + n;
      data.sessions[id] = { name: title, exercises: draft.exercises.map(e => ({ ...e, reps: e.reps.trim() || '8-12' })) };
      draft.id = id;
      return write(data) ? id : null;
    };
    let at = start;
    const prev = btn('custom-prev', '‹', () => goTo(at - 1), 'Précédent'), next = btn('body-primary', 'SUIVANT', () => goTo(at + 1));
    const go = btn('body-primary', 'COMMENCER LA SÉANCE', () => { const id = save(); if (id) launch(id); });
    const later = btn('custom-later', 'ENREGISTRER POUR PLUS TARD', () => { if (save()) home(); });
    const line = h('div', 'custom-line'); line.append(prev, next, go); nav.append(line, later);
    const update = () => {
      const end = at === total;
      count.textContent = end ? 'Dernière étape' : (at + 1) + ' / ' + total + (total > 1 ? ' exercices' : ' exercice');
      fill.style.width = (end ? 100 : (at + 1) / total * 100) + '%';
      prev.disabled = at === 0; next.hidden = end; go.hidden = later.hidden = !end;
      if (end) summary();
    };
    const goTo = i => { at = Math.max(0, Math.min(total, i)); document.activeElement?.blur(); track.scrollTo({ left: at * track.clientWidth, behavior: 'smooth' }); update(); };
    let frame = false;
    track.addEventListener('scroll', () => { if (frame) return; frame = true; requestAnimationFrame(() => { at = Math.round(track.scrollLeft / track.clientWidth); update(); frame = false; }); }, { passive: true });
    body.append(progress, track, nav);
    track.scrollLeft = at * track.clientWidth; update();
  }

  document.addEventListener('click', e => {
    if (e.target.closest('.program-custom')) open();
    else if (e.target.closest('.nav-item')) close();
  });
})();
