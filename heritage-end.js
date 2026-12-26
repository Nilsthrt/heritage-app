/* HÉRITAGE — bilan de fin de séance : poids total, durée, forme et pre-workout. */
(() => {
  const TIMER = 'heritage-session-timer-v1', HOUR = 3600000;
  const FORMS = ['Très fatigué', 'Fatigué', 'Normal', 'En forme', 'Très en forme'];
  const RATINGS = ['Très mauvaise séance', 'Mauvaise séance', 'Séance correcte', 'Bonne séance', 'Très bonne séance'];
  const read = () => { try { return JSON.parse(localStorage.getItem(TIMER)) || {}; } catch (e) { return {}; } };
  const write = t => { try { localStorage.setItem(TIMER, JSON.stringify(t)); } catch (e) {} };
  const num = v => { const n = parseFloat(String(v ?? '').replace(',', '.')); return Number.isFinite(n) ? n : 0; };
  // Tonnage : charge × répétitions des séries cochées ; sans aucune coche (anciennes séances), toutes les séries remplies.
  const volume = entry => {
    const sets = (entry.items || []).flatMap(x => x.sets?.length ? x.sets : [x]), done = sets.filter(set => set.done);
    return (done.length ? done : sets).reduce((t, set) => t + num(set.load) * num(set.reps) + (window.heritageGym?.volume(set) || 0), 0);
  };
  const kg = v => Math.round(v).toLocaleString('fr-FR') + ' kg';
  const length = min => min == null ? '—' : min < 60 ? min + ' min' : Math.floor(min / 60) + ' h ' + String(min % 60).padStart(2, '0');
  const h = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };

  window.heritageEnd = {
    // Le chrono part à l'ouverture de la séance et reste enregistré si l'on quitte l'application.
    pause(key) { const t = read(); if (t[key]) { t['pause:' + key] = Date.now() - t[key]; delete t[key]; write(t); } },
    start(key) { const t = read(); const held = t['pause:' + key]; if (held != null) { t[key] = Date.now() - held; delete t['pause:' + key]; write(t); } if (!t[key] || Date.now() - t[key] > 5 * HOUR) { t[key] = t['first:' + key] = Date.now(); write(t); } },
    cancel(key) { const t = read(); delete t[key]; delete t['pause:' + key]; delete t['first:' + key]; write(t); },
    startedAt(key) { const at = read()['first:' + key]; return at ? new Date(at).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }) : ''; },
    // Minutes écoulées, ou rien si le départ remonte à trop longtemps pour être fiable.
    stop(key) { const t = read(), from = t[key]; this.cancel(key); return from && Date.now() - from < 6 * HOUR ? Math.max(1, Math.round((Date.now() - from) / 60000)) : null; },
    summary(entry) {
      if (entry.kind === 'running') return '';
      const total = volume(entry);
      return [total ? 'Tonnage : ' + kg(total) : '', entry.time ? 'Début : ' + entry.time : '', entry.duration ? 'Durée : ' + length(entry.duration) : '', entry.form ? 'Forme : ' + FORMS[entry.form - 1] : '', entry.rating ? RATINGS[entry.rating - 1] : '', window.heritageGym?.caffeine(entry) ? 'Caféine : ' + window.heritageGym.caffeine(entry) : '', entry.place ? 'Lieu : ' + (entry.place === 'AUTRES' && entry.placeNote || entry.place) : ''].filter(Boolean).join(' · ');
    },
    // La séance est déjà enregistrée : chaque case cochée ici la complète aussitôt.
    show(entry, save) {
      const root = h('section', 'body-screen end-screen'); root.setAttribute('role', 'dialog'); root.setAttribute('aria-label', 'Bilan de la séance');
      const head = h('div', 'end-head'); head.append(h('h2', '', 'Séance terminée'), h('i'));
      const stats = h('div', 'end-stats');
      [['TONNAGE', kg(volume(entry))], ['DURÉE', length(entry.duration)]].forEach(([label, value]) => { const c = h('div'); c.append(h('small', '', label), h('strong', '', value)); stats.append(c); });
      const forms = h('div', 'end-forms'); forms.setAttribute('role', 'radiogroup'); forms.setAttribute('aria-label', 'Ma note');
      const check = (text, on) => { const b = h('button', 'end-check' + (on ? ' is-checked' : '')); b.type = 'button'; b.setAttribute('role', 'radio'); b.setAttribute('aria-checked', on); b.append(h('i', '', on ? '✓' : ''), h('span', '', text)); return b; };
      const mark = (b, on) => { b.classList.toggle('is-checked', on); b.setAttribute('aria-checked', on); b.firstChild.textContent = on ? '✓' : ''; };
      RATINGS.forEach((text, i) => {
        const b = check(text, entry.rating === i + 1);
        b.onclick = () => { entry.rating = entry.rating === i + 1 ? 0 : i + 1; [...forms.children].forEach((x, j) => mark(x, entry.rating === j + 1)); save(); };
        forms.append(b);
      });
      const done = h('button', 'body-primary end-done', 'TERMINER'); done.type = 'button'; done.onclick = () => root.remove();
      const note = h('textarea', 'end-note'); note.rows = 2; note.maxLength = 600; note.placeholder = 'Quelque chose à retenir ?'; note.value = entry.notes || ''; note.setAttribute('aria-label', 'Commentaire sur la séance');
      note.oninput = () => { entry.notes = note.value; save(); };
      root.append(head, stats, h('small', 'end-label', 'MA NOTE'), forms, h('small', 'end-label', 'COMMENTAIRE'), note, done); document.body.append(root);
    }
  };
})();
