/* HÉRITAGE — renommer un exercice, noter un exercice ou une séance. */
(() => {
  const KEY = 'heritage-renames-v1';
  const read = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch (e) { return {}; } };
  const h = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const btn = (cls, text, fn) => { const b = h('button', cls, text); b.type = 'button'; b.onclick = fn; return b; };
  // Le nom d'origine reste la référence (historique, charges, records) ; seul l'affichage change.
  const label = name => read()[name] || name;
  function rename(name, value) {
    const all = read(), next = String(value || '').trim();
    if (next && next !== name) all[name] = next; else delete all[name];
    try { localStorage.setItem(KEY, JSON.stringify(all)); } catch (e) { return; }
    window.dispatchEvent(new Event('heritage-saved'));
  }

  // Fiche en haut de l'écran, pour que le clavier ne la cache pas.
  function sheet({ title, sub, value, placeholder, multiline, done }) {
    document.querySelector('.x-view')?.remove();
    const view = h('div', 'x-view'), card = h('div', 'x-card'); view.setAttribute('role', 'dialog'); view.setAttribute('aria-label', title);
    const field = h(multiline ? 'textarea' : 'input', 'x-text'); field.value = value || ''; field.placeholder = placeholder || ''; field.maxLength = multiline ? 400 : 70; field.setAttribute('aria-label', title);
    if (multiline) field.rows = 4; else field.onkeydown = e => { if (e.key === 'Enter') ok.click(); };
    const ok = btn('body-primary', 'OK', () => { view.remove(); done(field.value.trim()); });
    card.append(h('h3', '', title), h('p', '', sub || ''), field, ok);
    view.append(card); view.onclick = e => { if (e.target === view) view.remove(); };
    document.body.append(view); field.focus();
  }

  const pencil = (name, onChange) => {
    const b = btn('name-edit', '✎', () => sheet({ title: 'Nom de l’exercice', sub: 'Nom d’origine : ' + name + '. Vide = revenir à l’origine.', value: label(name), done: v => { rename(name, v); onChange(label(name)); } }));
    b.setAttribute('aria-label', 'Modifier le nom de l’exercice'); return b;
  };

  // Dernière note laissée sur cet exercice, d'abord dans la même séance.
  function previous(history, name, sessionTitle) {
    const past = history.map((s, i) => ({ s, i })).filter(x => x.s.kind !== 'running').sort((a, b) => String(b.s.date).localeCompare(String(a.s.date)) || b.i - a.i);
    const find = list => { for (const { s } of list) { const item = (s.items || []).find(x => x.name === name && x.comment); if (item) return item.comment; } return ''; };
    return find(past.filter(x => String(x.s.title || '').split(' · ')[0].toUpperCase() === sessionTitle)) || find(past);
  }
  const EFFORTS = [['Léger', 'light'], ['Dur', 'hard'], ['Très dur', 'max']];
  const effort = n => EFFORTS[n - 1] ? h('b', 'effort-tag is-' + EFFORTS[n - 1][1], EFFORTS[n - 1][0]) : null;

  // Note d'un exercice : le ressenti de chaque série (facultatif) et un commentaire libre.
  function noteSheet(slide, name, last, done) {
    document.querySelector('.x-view')?.remove();
    const view = h('div', 'x-view'), card = h('div', 'x-card note-card'); view.setAttribute('role', 'dialog'); view.setAttribute('aria-label', 'Note');
    const list = h('div', 'effort-list');
    const rows = [...slide.querySelectorAll('.entry-set-row')], picked = rows.map(r => r._fields.effort || 0);
    rows.forEach((row, i) => {
      const line = h('div', 'effort-row'); line.append(h('span', '', 'Série ' + (i + 1)));
      const choices = EFFORTS.map(([text, tone], k) => {
        const b = btn('effort is-' + tone, text, () => { picked[i] = picked[i] === k + 1 ? 0 : k + 1; choices.forEach((c, j) => c.setAttribute('aria-pressed', picked[i] === j + 1)); });
        b.setAttribute('aria-pressed', picked[i] === k + 1); return b;
      });
      line.append(...choices); list.append(line);
    });
    const field = h('textarea', 'x-text'); field.rows = 2; field.maxLength = 400; field.value = slide._comment || ''; field.placeholder = last || 'Commentaire (facultatif)'; field.setAttribute('aria-label', 'Commentaire');
    const ok = btn('body-primary', 'OK', () => { view.remove(); rows.forEach((row, i) => { row._fields.effort = picked[i]; }); done(field.value.trim()); });
    card.append(h('h3', '', 'Note'), h('p', '', label(name)), list, field, ok);
    view.append(card); view.onclick = e => { if (e.target === view) view.remove(); };
    document.body.append(view);
  }

  // Ligne sous l'exercice : la note du jour, sinon celle de la dernière fois en grisé.
  function line(slide, name, last) {
    const b = btn('ex-note', '', () => noteSheet(slide, name, last, v => { b.set(v); b.dispatchEvent(new Event('change', { bubbles: true })); }));
    b.set = v => {
      slide._comment = v || '';
      b.textContent = '✎ ' + (slide._comment || (last || 'Ajouter une note'));
      b.classList.toggle('is-ghost', !slide._comment);
    };
    b.set(''); return b;
  }

  window.heritageNotes = { label, pencil, previous, line, effort, all: read };
})();
