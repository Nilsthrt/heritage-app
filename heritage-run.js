/* HÉRITAGE — écran Running en cartes. */
(() => {
  const num = v => Number(String(v || '').replace(',', '.'));
  const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  // « 42 », « 42:30 » ou « 1:02:30 » → secondes.
  const seconds = v => { const p = String(v || '').trim().split(/[:h']/).map(num); if (!p.length || p.some(x => !Number.isFinite(x))) return 0; return p.length === 1 ? p[0] * 60 : p.reduce((a, x) => a * 60 + x, 0); };
  const pace = (km, time) => { const d = num(km), s = seconds(time); if (!(d > 0) || !s) return ''; const t = Math.round(s / d); return Math.floor(t / 60) + ':' + String(t % 60).padStart(2, '0'); };

  function field(id, label, unit, placeholder, type) {
    const card = el('label', 'run-card' + (id === 'runningKm' ? ' is-main' : '')), input = el('input'), row = el('span', 'run-value');
    input.id = id; input.type = type; input.placeholder = placeholder; input.autocomplete = 'off';
    if (type === 'number') { input.min = '0'; input.step = '0.01'; input.inputMode = 'decimal'; }
    row.append(input, el('em', '', unit)); card.append(el('small', '', label), row); return card;
  }

  // Détails de la course importée ; ils ne s'appliquent que si distance et temps n'ont pas été changés.
  const KEY = 'heritage-run-import';
  const stored = () => { try { return JSON.parse(localStorage.getItem(KEY)); } catch (e) { return null; } };
  const meta = (km, time) => { const m = stored(); return m && m.km === String(km) && m.time === String(time) ? m : null; };
  const clear = () => { try { localStorage.removeItem(KEY); } catch (e) {} };
  const describe = m => ['Course du ' + (m.date ? m.date.slice(8, 10) + '/' + m.date.slice(5, 7) : 'jour'), m.hr && 'FC ' + m.hr + ' bpm', m.ascent && 'D+ ' + m.ascent + ' m'].filter(Boolean).join(' · ');

  function render(box, history) {
    const root = el('div', 'run-screen'), duo = el('div', 'run-duo'), stats = el('div', 'run-stats');
    duo.append(field('runningTime', 'TEMPS', '', '00:00', 'text'), field('runningPace', 'ALLURE', '/km', '0:00', 'text'));
    const runs = history.map((s, i) => ({ s, i })).filter(x => x.s.kind === 'running' && x.s.running).sort((a, b) => String(b.s.date).localeCompare(String(a.s.date)) || b.i - a.i).map(x => x.s);
    const now = new Date(), month = now.getFullYear() + '-' + String(now.getMonth() + 1).padStart(2, '0');
    const inMonth = runs.filter(s => String(s.date).startsWith(month)), total = inMonth.reduce((a, s) => a + (num(s.running.km) || 0), 0);
    const fr = n => String(Math.round(n * 10) / 10).replace('.', ',');
    for (const [k, v] of [['CE MOIS', fr(total) + ' km'], ['SORTIES', String(inMonth.length)], ['DERNIÈRE', runs[0] ? fr(num(runs[0].running.km) || 0) + ' km' : '—'], ['SON ALLURE', runs[0]?.running.pace || '—']]) {
      const c = el('div'); c.append(el('small', '', k), el('strong', '', v)); stats.append(c);
    }
    const file = el('input'), pick = el('button', 'run-import', 'Importer une course Garmin'), info = el('p', 'run-info');
    file.type = 'file'; file.hidden = true; pick.type = 'button'; pick.onclick = () => file.click(); info.setAttribute('aria-live', 'polite');
    file.onchange = async () => {
      if (!file.files[0]) return;
      try {
        const m = await window.heritageImport.read(file.files[0]);
        try { localStorage.setItem(KEY, JSON.stringify(m)); } catch (e) {}
        for (const [id, v] of [['runningKm', m.km], ['runningTime', m.time], ['runningPace', m.pace]]) { const i = root.querySelector('#' + id); i.value = v; i.dispatchEvent(new Event('change', { bubbles: true })); }
        info.textContent = describe(m);
      } catch (e) { info.textContent = 'Fichier non reconnu : choisis un .fit, .tcx, .gpx ou le .zip de Garmin.'; }
      file.value = '';
    };
    root.append(field('runningKm', 'DISTANCE', 'km', '0,0', 'number'), duo, stats, pick, file, info);
    box.append(root);
    // L'allure se calcule seule, sauf si elle a été saisie à la main.
    let manual = false;
    const km = root.querySelector('#runningKm'), time = root.querySelector('#runningTime'), out = root.querySelector('#runningPace');
    out.oninput = () => { manual = out.value !== ''; };
    km.oninput = time.oninput = () => { if (manual) return; out.value = pace(km.value, time.value); out.dispatchEvent(new Event('change', { bubbles: true })); };
  }
  window.heritageRun = { render, pace, meta, clear };
})();
