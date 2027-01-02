/* HÉRITAGE — Créer ma propre séance : choisir les exercices, régler chacun, nommer, puis lancer. */
(() => {
  const KEY = 'heritage-custom-v1';
  const read = () => { try { const d = JSON.parse(localStorage.getItem(KEY)); return { sessions: d?.sessions || {}, exercises: d?.exercises || [], folders: d?.folders || [] }; } catch (e) { return { sessions: {}, exercises: [], folders: [] }; } };
  const write = data => {
    try { localStorage.setItem(KEY, JSON.stringify(data)); } catch (e) { alert('Enregistrement impossible sur cet appareil.'); return false; }
    window.heritageCustom.inject(); window.dispatchEvent(new Event('heritage-saved')); return true;
  };
  const h = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const btn = (cls, text, fn, label) => { const b = h('button', cls, text); b.type = 'button'; b.onclick = fn; if (label) b.setAttribute('aria-label', label); return b; };
  const input = (value, placeholder, label, on) => { const i = h('input'); i.type = 'text'; i.autocomplete = 'off'; i.value = value; i.placeholder = placeholder; i.setAttribute('aria-label', label); i.oninput = () => on(i.value); return i; };
  const field = (label, control) => { const f = h('label', 'custom-field'); f.append(h('small', '', label), control); return f; };
  const restText = s => s < 60 ? s + ' s' : Math.floor(s / 60) + ' min' + (s % 60 ? ' ' + (s % 60) : '');
  const plain = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
  // Propositions : chaque mot tapé doit se retrouver dans le nom ; les noms qui commencent par ces lettres passent devant.
  const rank = (name, q) => {
    const n = plain(name), words = n.split(/[^a-z0-9]+/), typed = q.split(/\s+/);
    if (n.startsWith(q)) return 0;
    if (typed.every(t => words.some(w => w.startsWith(t)))) return 1;
    return typed.every(t => t.length > 1 && n.includes(t)) ? 2 : -1;
  };
  const marked = (name, q) => {
    const span = h('span'), n = plain(name), hit = [];
    q.split(/\s+/).filter(Boolean).forEach(t => {
      let i = 0; while (i >= 0 && !(n.startsWith(t, i) && (!i || /[^a-z0-9]/.test(n[i - 1])))) { i = n.indexOf(t, i + 1); }
      if (i < 0) i = n.indexOf(t);
      for (let k = i; i >= 0 && k < i + t.length; k++) hit[k] = true;
    });
    for (let i = 0, j; i < name.length; i = j) {
      for (j = i + 1; j < name.length && !hit[j] === !hit[i]; j++);
      span.append(hit[i] ? h('mark', '', name.slice(i, j)) : name.slice(i, j));
    }
    return span;
  };
  // Séances fournies avec l'app : ajoutées une seule fois (si on la supprime, elle ne revient pas).
  const SEEDS = [{ id: 'custom:seed-corona-dos-pecs-bras', rev: 3, name: 'Dos · Pecs · Bras (Corona Gym)', exercises: [
    { name: 'Développé incliné aux haltères', sets: 3, reps: '6-10', rest: 150, tempo: '2-1-1', note: 'Banc à 30° environ, coudes à 45° du corps. Descends jusqu\'à un étirement confortable pour l\'épaule.' },
    { name: 'Tirage vertical (machine à disques)', sets: 4, reps: '8-12', rest: 120, tempo: '2-1-1', note: 'Assis face à la machine, tire les poignées vers la poitrine, coudes vers le bas. Près du mur « PULL ».' },
    { name: 'Développé machine à bras indépendants', sets: 3, reps: '8-12', rest: 120, tempo: '2-1-1', note: 'Machine aux gros bras noirs, près du mur « PUSH ». Assis, dos contre le dossier, pousse les deux bras.' },
    { name: 'Rowing buste penché à la machine (Megamass)', sets: 4, reps: '8-12', rest: 120, tempo: '2-1-1', note: 'Dos plat, tire vers le ventre, serre les omoplates 1 s. Charge prudente au début : le bas du dos travaille aussi.' },
    { name: 'Écarté debout à la machine, front sur la tablette', sets: 3, reps: '12-15', rest: 75, tempo: '2-1-1', note: 'Debout, front posé sur la tablette, saisis les deux poignées sur les côtés et resserre-les en arc de cercle sous les pecs. Étirement contrôlé, 1 rep en réserve. À défaut : poulies croisées.' },
    { name: 'Tirage horizontal assis (rowing)', sets: 3, reps: '10-12', rest: 120, tempo: '2-1-1', note: 'Assis, pieds sur les plateaux, tire les poignées vers le ventre. Pause 1 s en contraction.' },
    { name: 'Curl biceps à la poulie basse', sets: 3, reps: '10-12', rest: 15, tempo: '2-1-1', note: 'SUPERSET A : enchaîne avec le triceps (7B), sans repos. Coudes collés au corps, sans balancer.' },
    { name: 'Triceps à la poulie, bras au-dessus de la tête', sets: 3, reps: '10-12', rest: 90, tempo: '2-1-1', note: 'SUPERSET B : après le curl, puis repos. Dos à la poulie, mains derrière la tête, tends les bras vers le haut.' }
  ] }, { id: 'custom:seed-deload-push', rev: 1, name: 'PUSH Deload', exercises: [
    { name: 'Développé incliné haltères (30°)', sets: 2, reps: '6-8', rest: 180, tempo: '2-1-1', note: 'DELOAD : 34 kg. 4 reps en réserve, aucune technique.' },
    { name: 'Pec deck / Butterfly machine', sets: 2, reps: '10-12', rest: 120, tempo: '2-1-1', note: 'DELOAD : 35 kg. 4 reps en réserve, aucune technique.' },
    { name: 'Écartés câble bas → haut', sets: 2, reps: '10-12', rest: 120, tempo: '2-1-1', note: 'DELOAD : 6 kg. 4 reps en réserve, aucune technique.' },
    { name: 'Développé épaules haltères assis', sets: 2, reps: '8-10', rest: 150, tempo: '2-1-1', note: 'DELOAD : 30 kg. 4 reps en réserve, aucune technique.' },
    { name: 'Élévations latérales câble unilatéral', sets: 2, reps: '15', rest: 90, tempo: '2-1-1', note: 'DELOAD : 6 kg. 4 reps en réserve, aucune technique.' },
    { name: 'Pushdown câble barre droite', sets: 2, reps: '10-12', rest: 120, tempo: '2-1-1', note: 'DELOAD : 20 kg. 4 reps en réserve, aucune technique.' },
    { name: 'Extension triceps overhead câble (corde)', sets: 2, reps: '10-12', rest: 120, tempo: '2-1-1', note: 'DELOAD : 17,5 kg. 4 reps en réserve, aucune technique.' }
  ] }, { id: 'custom:seed-deload-pull', rev: 1, name: 'PULL Deload', exercises: [
    { name: 'Tractions prise large (pronation)', sets: 2, reps: '6-8', rest: 180, tempo: '2-1-1', note: 'DELOAD : poids du corps. 4 reps en réserve, aucune technique.' },
    { name: 'Rowing barre pronation (penché)', sets: 2, reps: '6-8', rest: 150, tempo: '2-1-1', note: 'DELOAD : 27,5 kg. 4 reps en réserve, aucune technique.' },
    { name: 'Rowing haltère unilatéral', sets: 2, reps: '8-10', rest: 120, tempo: '2-1-1', note: 'DELOAD : 48 kg. 4 reps en réserve, aucune technique.' },
    { name: 'Face pull câble (corde, poulie haute)', sets: 2, reps: '12-15', rest: 90, tempo: '2-1-1', note: 'DELOAD : 20 kg. 4 reps en réserve, aucune technique.' },
    { name: 'Curl haltères incliné (45°)', sets: 2, reps: '8-10', rest: 120, tempo: '2-1-1', note: 'DELOAD : 8 kg. 4 reps en réserve, aucune technique.' },
    { name: 'Curl marteau câble (corde)', sets: 2, reps: '12-15', rest: 90, tempo: '2-1-1', note: 'DELOAD : 14 kg. 4 reps en réserve, aucune technique.' },
    { name: 'Crunch poulie haute (corde à genoux)', sets: 2, reps: '15-20', rest: 60, tempo: '2-1-1', note: 'DELOAD : 17,5 kg. 4 reps en réserve, aucune technique.' }
  ] }];
  (() => {
    try {
      const d = read(); let added = false;
      // La gêne à la clavicule est passée : on retire la consigne des notes déjà enregistrées.
      Object.values(d.sessions).forEach(s => (s.exercises || []).forEach(x => { const note = x.note?.replace(' Évite de partir trop bas si la clavicule tire.', ''); if (note !== x.note) { x.note = note; added = true; } }));
      SEEDS.forEach(x => { const cur = d.sessions[x.id]; if (!cur || (cur.seed && (cur.rev || 1) < x.rev && !cur.deleted)) { d.sessions[x.id] = { name: x.name, exercises: x.exercises, updated: Date.now(), seed: true, rev: x.rev, ...(cur?.folder ? { folder: cur.folder } : {}) }; added = true; } });
      if (added) { localStorage.setItem(KEY, JSON.stringify(d)); window.heritageCustom?.inject?.(); }
    } catch (e) {}
  })();

  const FILTERS = ['TOUS', 'PUSH', 'PULL', 'LEGS', 'UPPER', 'LOWER', 'PERSO'];

  let root, body, title, back, draft, filter = 'TOUS', query = '', page = 0, folder = '';

  // Une séance déjà créée s'enregistre d'elle-même à chaque retour ou fermeture.
  function keep() {
    if (!root || !draft?.id || !draft.exercises.length) return;
    const data = read(), old = data.sessions[draft.id];
    if (!old || old.deleted) return;
    const next = { ...old, name: draft.name.trim() || old.name, exercises: draft.exercises.map(e => ({ ...e, reps: String(e.reps).trim() || '8-12' })) };
    if (JSON.stringify(next) === JSON.stringify(old)) return;
    data.sessions[draft.id] = { ...next, updated: Date.now() }; write(data);
  }
  function close() { keep(); root?.remove(); root = null; draft = null; }
  function screen(name, onBack) { title.textContent = name; back.onclick = onBack; body.replaceChildren(); }
  function open(mode) {
    close();
    root = h('section', 'body-screen custom-screen'); root.setAttribute('role', 'dialog'); root.setAttribute('aria-label', 'Créer ma séance');
    const head = h('div', 'body-head'); back = btn('body-back', '‹', close, 'Retour'); title = h('h2'); head.append(back, title, h('span'));
    body = h('div', 'body-content'); root.append(head, body); document.body.append(root);
    folder = '';
    mode === 'list' ? home() : create();
  }
  // Dernière modification d'abord ; les anciennes séances prennent la date de leur création.
  const changed = (id, s) => s.updated || parseInt(id.split(':')[1], 36) || 0;
  const saved = () => Object.entries(read().sessions).filter(([, s]) => !s.deleted).sort((a, b) => changed(...b) - changed(...a));
  function create() { draft = { id: null, name: '', exercises: [] }; filter = 'TOUS'; query = ''; page = 0; pick(); }
  function launch(id) { close(); window.heritageStart(id); }
  const edit = id => { const s = read().sessions[id]; draft = { id, name: s.name, exercises: s.exercises.map(e => ({ ...e })) }; filter = 'TOUS'; query = ''; page = 0; };

  // Contenu d'une séance : retirer, ajouter, régler, puis lancer.
  function view(id, at = 0) {
    edit(id);
    screen(draft.name.toUpperCase(), () => home());
    const all = draft.exercises, size = innerHeight < 700 ? 4 : innerHeight < 800 ? 7 : 8, pages = Math.max(1, Math.ceil(all.length / size));
    at = Math.max(0, Math.min(at, pages - 1));
    // Titre modifiable : enregistré dès qu'on quitte le champ.
    const rename = input(draft.name, 'Nom de la séance', 'Nom de la séance', v => { draft.name = v; });
    rename.addEventListener('change', () => { if (!rename.value.trim()) rename.value = draft.name = read().sessions[id].name; keep(); title.textContent = draft.name.trim().toUpperCase(); });
    rename.addEventListener('keydown', e => { if (e.key === 'Enter') rename.blur(); });
    const named = field('TITRE', rename);
    const pick_ = h('select'); pick_.setAttribute('aria-label', 'Dossier');
    const data = read(), inside = data.sessions[id].folder || '';
    [['', 'Aucun'], ...data.folders.map(f => [f, f]), ['\n', '+ Nouveau…']].forEach(([value, text]) => { const o = h('option', '', text); o.value = value; pick_.append(o); });
    pick_.value = inside;
    pick_.onchange = () => {
      let target = pick_.value;
      if (target === '\n') target = addFolder();
      if (target === null) { pick_.value = inside; return; }
      const d = read(); if (target) d.sessions[id].folder = target; else delete d.sessions[id].folder;
      if (write(d)) { folder = target; view(id, at); }
    };
    const top = h('div', 'custom-rename'); top.append(named, field('DOSSIER', pick_)); body.append(top);
    const list = h('div', 'custom-list');
    all.slice(at * size, at * size + size).forEach((ex, k) => {
      const i = at * size + k, row = h('div', 'custom-saved custom-exo');
      const go = btn('custom-go', null, () => settings(i), 'Régler ' + ex.name);
      const thumb = h('span', 'exo-mini'); thumb.innerHTML = window.heritageExos?.svg(ex.name) || '';
      go.append(thumb, h('b', '', ex.name), h('small', '', ex.sets + ' × ' + ex.reps + ' · repos ' + restText(ex.rest)));
      row.append(go, btn('custom-del', '×', () => {
        if (all.length === 1) { alert('Une séance garde au moins un exercice. Ajoutes-en un autre, ou supprime la séance.'); return; }
        if (!confirm('Retirer « ' + ex.name + ' » de la séance ?')) return;
        draft.exercises.splice(i, 1); keep(); view(id, at);
      }, 'Retirer ' + ex.name));
      list.append(row);
    });
    body.append(list);
    if (pages > 1) body.append(pager(at, pages, p => view(id, p)));
    const plan = window.heritageMuscles?.planned?.(all.map(e => [e.name, e.sets + ' × ' + e.reps, (e.tempo || 'libre') + ' · ' + restText(e.rest), e.note || '', [], [], '']), 0);
    if (plan) body.append(plan);
    body.append(btn('custom-import-open', '+ AJOUTER UN EXERCICE', pick), btn('body-primary custom-main', 'COMMENCER LA SÉANCE', () => launch(id)));
  }

  // Dossiers : seulement un classement, les séances elles-mêmes ne changent pas.
  const clean = v => String(v || '').replace(/\s+/g, ' ').trim().slice(0, 30);
  function addFolder() {
    const name = clean(prompt('Nom du dossier'));
    if (!name) return null;
    const data = read();
    if (!data.folders.includes(name)) { data.folders.push(name); if (!write(data)) return null; }
    return name;
  }
  function renameFolder(old) {
    const name = clean(prompt('Nouveau nom du dossier', old));
    if (!name || name === old) return;
    const data = read();
    data.folders = [...new Set(data.folders.map(f => f === old ? name : f))];
    Object.values(data.sessions).forEach(s => { if (s.folder === old) s.folder = name; });
    if (write(data)) home();
  }
  function removeFolder(name) {
    if (!confirm('Supprimer le dossier « ' + name + ' » ? Les séances qu’il contient sont conservées.')) return;
    const data = read();
    data.folders = data.folders.filter(f => f !== name);
    Object.values(data.sessions).forEach(s => { if (s.folder === name) delete s.folder; });
    if (write(data)) home();
  }

  // Mes séances enregistrées : les dossiers d'abord, puis les séances sans dossier.
  function home(at = 0) {
    draft = null;
    const data = read(), sessions = saved();
    if (folder && !data.folders.includes(folder)) folder = '';
    screen(folder ? folder.toUpperCase() : 'AUTRE SÉANCE', folder ? () => { folder = ''; home(); } : close);
    const rows = [
      ...(folder ? [] : data.folders.map(f => ({ name: f }))),
      ...sessions.filter(([, s]) => folder ? s.folder === folder : !data.folders.includes(s.folder)).map(([id, s]) => ({ id, s }))
    ];
    const size = innerHeight < 700 ? 5 : 8, pages = Math.max(1, Math.ceil(rows.length / size));
    at = Math.max(0, Math.min(at, pages - 1));
    const list = h('div', 'custom-list');
    rows.slice(at * size, at * size + size).forEach(({ id, s, name }) => {
      const row = h('div', 'custom-saved');
      if (!id) {
        const n = sessions.filter(([, x]) => x.folder === name).length;
        const go = btn('custom-go', null, () => { folder = name; home(); }, 'Ouvrir le dossier ' + name);
        go.append(h('b', '', '▸ ' + name), h('small', '', 'Dossier · ' + n + (n > 1 ? ' séances' : ' séance')));
        row.classList.add('is-folder');
        row.append(go, btn('', '✎', () => renameFolder(name), 'Renommer le dossier ' + name), btn('', '×', () => removeFolder(name), 'Supprimer le dossier ' + name));
      } else {
        const go = btn('custom-go', null, () => view(id), 'Ouvrir ' + s.name);
        go.append(h('b', '', s.name), h('small', '', s.exercises.length + (s.exercises.length > 1 ? ' exercices' : ' exercice') + ' · modifiée le ' + new Date(changed(id, s)).toLocaleDateString('fr-FR')));
        row.append(go,
          btn('', '✎', () => view(id), 'Modifier ' + s.name),
          btn('', '×', () => { if (!confirm('Supprimer la séance « ' + s.name + ' » ? L’historique est conservé.')) return; const d = read(); d.sessions[id].deleted = true; if (write(d)) home(at); }, 'Supprimer ' + s.name));
      }
      list.append(row);
    });
    if (!rows.length) list.append(h('p', 'custom-empty', folder ? 'Dossier vide. Ouvre une séance et choisis ce dossier.' : 'Aucune séance pour le moment.'));
    body.append(list);
    if (pages > 1) body.append(pager(at, pages, home));
    const tools = h('div', 'custom-two');
    if (!folder) tools.append(btn('custom-import-open', '+ DOSSIER', () => { if (addFolder()) home(); }));
    tools.append(btn('custom-import-open', 'IMPORTER', () => importer(home)));
    body.append(tools, btn('body-primary custom-main', '+ NOUVELLE SÉANCE', create));
  }
  function pager(at, pages, go) {
    const p = h('div', 'body-pager'), prev = btn('', '‹', () => go(at - 1), 'Page précédente'), next = btn('', '›', () => go(at + 1), 'Page suivante');
    prev.disabled = at === 0; next.disabled = at === pages - 1;
    p.append(prev, h('span', '', (at + 1) + ' / ' + pages), next); return p;
  }

  // Importer une séance écrite ailleurs : fichier ou texte collé, vérifiée avant d'être enregistrée.
  function importer(returnTo) {
    screen('IMPORTER', () => returnTo());
    const area = h('textarea', 'custom-paste');
    area.placeholder = 'Colle ta séance ici\n\nTitre: Haut du corps\nDéveloppé couché | 4 | 6-8 | 180\nTractions 4x8 repos 2 min';
    area.setAttribute('aria-label', 'Séance à importer');
    const note = h('p', 'custom-empty custom-import-note');
    const file = h('input'); file.type = 'file'; file.accept = '.txt,.json,.csv,.md,text/plain,application/json,text/csv'; file.hidden = true;
    file.onchange = async () => {
      const f = file.files[0]; file.value = '';
      if (!f) return;
      if (f.size > 100000) { note.textContent = 'Fichier trop volumineux pour une séance.'; return; }
      area.value = await f.text(); load();
    };
    const load = () => {
      const found = window.heritageParseSession(area.value);
      if (!found.exercises.length) { note.textContent = 'Aucun exercice reconnu. Chaque ligne doit indiquer les séries et les répétitions (ex. 4x8).'; return; }
      if (found.ignored && !confirm(found.exercises.length + ' exercice(s) lu(s), ' + found.ignored + ' ligne(s) non reconnue(s). Continuer ?')) return;
      // Même orthographe que le catalogue quand l'exercice existe déjà, pour garder son historique.
      const known = new Map(catalog().map(e => [plain(e.name), e.name])), data = read();
      found.exercises.forEach(e => { const k = plain(e.name); if (known.has(k)) e.name = known.get(k); else { data.exercises.push(e.name); known.set(k, e.name); } });
      if (!write(data)) return;
      draft = { id: null, name: found.name, exercises: found.exercises };
      settings(draft.exercises.length);
    };
    const paste = btn('custom-import-open', 'COLLER', async () => { try { area.value = await navigator.clipboard.readText(); note.textContent = ''; } catch (e) { note.textContent = 'Appuie longuement dans la case, puis « Coller ».'; area.focus(); } });
    const pickFile = btn('custom-import-open', 'CHOISIR UN FICHIER', () => file.click());
    const tools = h('div', 'custom-two'); tools.append(paste, pickFile);
    const copy = btn('custom-later', 'COPIER LA CONSIGNE POUR CLAUDE', async () => { try { await navigator.clipboard.writeText(window.HERITAGE_IMPORT_PROMPT); copy.textContent = 'CONSIGNE COPIÉE ✓'; } catch (e) { note.textContent = 'Copie impossible sur cet appareil.'; } });
    body.append(area, tools, note, file, btn('body-primary custom-main', 'IMPORTER', load), copy);
  }

  // Étape 1 : cocher les exercices
  function catalog() {
    const list = window.heritageCustom.catalog();
    read().exercises.forEach(name => { if (!list.some(e => e.name === name)) list.push({ name, groups: ['PERSO'] }); });
    return list.sort((a, b) => a.name.localeCompare(b.name, 'fr'));
  }
  function pick() {
    screen('EXERCICES', () => { if (draft.id) { keep(); view(draft.id); } else saved().length ? home() : close(); });
    const search = input(query, 'Chercher ou ajouter un exercice', 'Chercher ou ajouter un exercice', v => { query = v; page = 0; if (v.trim()) select('TOUS'); fill(); });
    search.className = 'custom-search';
    const bar2 = h('div', 'custom-searchbar'), clear = btn('custom-clear', '×', () => { query = search.value = ''; page = 0; fill(); search.focus(); }, 'Effacer la recherche');
    clear.onpointerdown = e => e.preventDefault();
    bar2.append(search, clear);
    const select = f => { filter = f; [...chips.children].forEach(c => c.classList.toggle('is-on', c.textContent === f)); };
    const chips = h('div', 'body-ranges custom-filters');
    FILTERS.forEach(f => chips.append(btn(f === filter ? 'is-on' : '', f, () => { select(f); query = search.value = ''; page = 0; fill(); })));
    const list = h('div', 'custom-list custom-pick'), nav = h('div', 'custom-nav-pages');
    const next = btn('body-primary custom-main', '', () => { if (!draft.exercises.length) return; if (draft.id) { keep(); view(draft.id); } else settings(0); });
    body.append(btn('custom-import-open', 'IMPORTER UNE SÉANCE', () => importer(pick)), bar2, chips, list, nav, next);
    const chosen = name => draft.exercises.findIndex(e => e.name === name);
    const count = () => { const n = draft.exercises.length; next.textContent = n ? (draft.id ? 'ENREGISTRER ' : 'RÉGLER ') + n + (n > 1 ? ' EXERCICES' : ' EXERCICE') : 'COCHE TES EXERCICES'; next.disabled = !n; };
    const toggle = name => { const i = chosen(name); if (i < 0) draft.exercises.push({ name, sets: 3, reps: '8-12', rest: 120, tempo: '', note: '' }); else draft.exercises.splice(i, 1); fill(); };
    function fill() {
      const q = plain(query), all = catalog();
      // Pendant la saisie, on cherche dans tous les exercices, les plus proches en premier.
      const items = q ? all.map(e => [rank(e.name, q), e]).filter(([r]) => r >= 0).sort((a, b) => a[0] - b[0]).map(([, e]) => e)
        : all.filter(e => filter === 'TOUS' || e.groups.includes(filter));
      clear.hidden = !search.value;
      const rows = items.map(e => {
        const on = chosen(e.name) >= 0, row = btn('custom-ex' + (on ? ' is-checked' : ''), null, () => toggle(e.name));
        row.setAttribute('role', 'checkbox'); row.setAttribute('aria-checked', on);
        row.append(h('i', '', on ? '✓' : ''), marked(e.name, q)); return row;
      });
      const add = q && !all.some(e => plain(e.name) === q) && btn('custom-ex custom-add', '+ Ajouter « ' + query.trim() + ' »', () => {
        const name = query.trim(), d = read(); d.exercises.push(name);
        if (!write(d)) return;
        query = search.value = ''; select('TOUS'); page = 0;
        search.blur(); toggle(name);
      });
      // Autant de lignes que l'écran le permet, le reste en pages (glisser ou ‹ ›).
      list.replaceChildren(); nav.replaceChildren();
      const size = Math.max(3, Math.floor(list.clientHeight / 46));
      // « Ajouter » reste en première page, juste après les propositions.
      if (add) rows.splice(Math.min(rows.length, size - 1), 0, add);
      const pages = Math.max(1, Math.ceil(rows.length / size));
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
    screen('RÉGLAGES', () => { if (draft.id) { keep(); view(draft.id); } else pick(); });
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
      data.sessions[id] = { name: title, folder: (data.sessions[id] ? data.sessions[id].folder : folder) || undefined, updated: Date.now(), exercises: draft.exercises.map(e => ({ ...e, reps: e.reps.trim() || '8-12' })) };
      draft.id = id;
      return write(data) ? id : null;
    };
    let at = start;
    const prev = btn('custom-prev', '‹', () => goTo(at - 1), 'Précédent'), next = btn('body-primary', 'SUIVANT', () => goTo(at + 1));
    const go = btn('body-primary', 'COMMENCER LA SÉANCE', () => { const id = save(); if (id) launch(id); });
    const later = btn('custom-later', draft.id ? 'ENREGISTRER' : 'ENREGISTRER POUR PLUS TARD', () => { const id = save(); if (id) view(id); });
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
    if (e.target.closest('.program-custom')) open('new');
    else if (e.target.closest('.program-other')) open('list');
    else if (e.target.closest('.nav-item')) close();
  });
})();
