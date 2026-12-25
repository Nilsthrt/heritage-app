/* HÉRITAGE — bilan de fin de séance : poids total, durée, forme et pre-workout. */
(() => {
  const TIMER = 'heritage-session-timer-v1', HOUR = 3600000;
  const PLACES = ['SPORTFIT', 'BASIC-FIT', 'AUTRES'];
  const FORMS = ['Très fatigué', 'Fatigué', 'Normal', 'En forme', 'Très en forme'];
  const read = () => { try { return JSON.parse(localStorage.getItem(TIMER)) || {}; } catch (e) { return {}; } };
  const write = t => { try { localStorage.setItem(TIMER, JSON.stringify(t)); } catch (e) {} };
  const num = v => { const n = parseFloat(String(v ?? '').replace(',', '.')); return Number.isFinite(n) ? n : 0; };
  // Poids total : charge × répétitions des séries cochées.
  const volume = entry => (entry.items || []).reduce((t, x) => t + (x.sets || []).reduce((s, set) => s + (set.done ? num(set.load) * num(set.reps) : 0), 0), 0);
  const kg = v => Math.round(v).toLocaleString('fr-FR') + ' kg';
  const length = min => min == null ? '—' : min < 60 ? min + ' min' : Math.floor(min / 60) + ' h ' + String(min % 60).padStart(2, '0');
  const h = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };

  window.heritageEnd = {
    // Le chrono part à l'ouverture de la séance et reste enregistré si l'on quitte l'application.
    start(key) { const t = read(); if (!t[key] || Date.now() - t[key] > 5 * HOUR) { t[key] = Date.now(); write(t); } },
    cancel(key) { const t = read(); delete t[key]; write(t); },
    // Minutes écoulées, ou rien si le départ remonte à trop longtemps pour être fiable.
    stop(key) { const t = read(), from = t[key]; this.cancel(key); return from && Date.now() - from < 6 * HOUR ? Math.max(1, Math.round((Date.now() - from) / 60000)) : null; },
    summary(entry) {
      if (entry.kind === 'running') return '';
      const total = volume(entry);
      return [total ? 'Poids total : ' + kg(total) : '', entry.duration ? 'Durée : ' + length(entry.duration) : '', entry.form ? 'Forme : ' + FORMS[entry.form - 1] : '', entry.preworkout ? 'Pre-workout' : '', entry.place ? 'Lieu : ' + (entry.place === 'AUTRES' && entry.placeNote || entry.place) : ''].filter(Boolean).join(' · ');
    },
    // La séance est déjà enregistrée : chaque case cochée ici la complète aussitôt.
    show(entry, save) {
      const root = h('section', 'body-screen end-screen'); root.setAttribute('role', 'dialog'); root.setAttribute('aria-label', 'Bilan de la séance');
      const head = h('div', 'end-head'); head.append(h('h2', '', 'Séance terminée'), h('i'));
      const stats = h('div', 'end-stats');
      [['POIDS TOTAL', kg(volume(entry))], ['DURÉE', length(entry.duration)]].forEach(([label, value]) => { const c = h('div'); c.append(h('small', '', label), h('strong', '', value)); stats.append(c); });
      const forms = h('div', 'end-forms'); forms.setAttribute('role', 'radiogroup'); forms.setAttribute('aria-label', 'Ma forme');
      const check = (role, text, on) => { const b = h('button', 'end-check' + (on ? ' is-checked' : '')); b.type = 'button'; b.setAttribute('role', role); b.setAttribute('aria-checked', on); b.append(h('i', '', on ? '✓' : ''), h('span', '', text)); return b; };
      const mark = (b, on) => { b.classList.toggle('is-checked', on); b.setAttribute('aria-checked', on); b.firstChild.textContent = on ? '✓' : ''; };
      FORMS.forEach((text, i) => {
        const b = check('radio', text, entry.form === i + 1);
        b.onclick = () => { entry.form = entry.form === i + 1 ? 0 : i + 1; [...forms.children].forEach((x, j) => mark(x, entry.form === j + 1)); save(); };
        forms.append(b);
      });
      const pre = check('checkbox', 'Pre-workout', !!entry.preworkout); pre.classList.add('end-pre');
      pre.onclick = () => { entry.preworkout = !entry.preworkout; mark(pre, entry.preworkout); save(); };
      // Lieu de la séance ; « Autres » ouvre un champ libre.
      const place = h('div', 'end-place'), row = h('div', 'end-places');
      const where = h('input'); where.type = 'text'; where.autocomplete = 'off'; where.maxLength = 60; where.placeholder = 'Écris le lieu'; where.setAttribute('aria-label', 'Lieu de la séance');
      where.value = entry.placeNote || ''; where.hidden = entry.place !== 'AUTRES';
      where.oninput = () => { entry.placeNote = where.value.trim(); save(); };
      // La fiche monte avant l'ouverture du clavier, pour que le champ reste visible.
      const up = () => root.classList.add('is-typing');
      where.addEventListener('touchend', e => { if (document.activeElement !== where) { e.preventDefault(); up(); where.focus({ preventScroll: true }); } });
      where.onfocus = up; where.onblur = () => setTimeout(() => { if (document.activeElement !== where) root.classList.remove('is-typing'); }, 300);
      where.onkeydown = e => { if (e.key === 'Enter') where.blur(); };
      PLACES.forEach(name => {
        const b = h('button', entry.place === name ? 'is-on' : '', name); b.type = 'button'; b.setAttribute('aria-pressed', entry.place === name);
        b.onclick = () => {
          entry.place = entry.place === name ? '' : name; where.hidden = entry.place !== 'AUTRES'; if (where.hidden) where.blur();
          [...row.children].forEach(x => { const on = x.textContent === entry.place; x.classList.toggle('is-on', on); x.setAttribute('aria-pressed', on); }); save();
        };
        row.append(b);
      });
      place.append(h('small', 'end-label', 'LIEU'), row, where);
      const done = h('button', 'body-primary end-done', 'TERMINER'); done.type = 'button'; done.onclick = () => root.remove();
      root.append(head, stats, h('small', 'end-label', 'MA FORME'), forms, pre, place, done); document.body.append(root);
    }
  };
})();
