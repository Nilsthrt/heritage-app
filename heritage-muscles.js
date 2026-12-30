/* HÉRITAGE — corps face et dos : chaque muscle coloré selon ses séries par semaine. */
(() => {
  const NAMES = { pecs: 'Pectoraux', delts: 'Épaules', biceps: 'Biceps', triceps: 'Triceps', forearms: 'Avant-bras', abs: 'Abdominaux', quads: 'Quadriceps', calves: 'Mollets', traps: 'Trapèzes', back: 'Dos', lower: 'Lombaires', glutes: 'Fessiers', hams: 'Ischio-jambiers', adductors: 'Adducteurs' };
  // Muscle principal : 1 série. Muscle d'appoint : une demi-série. La première règle qui correspond l'emporte.
  const RULES = [
    // Exercices ajoutés à la main dans les séances perso.
    [/adduct/, { adductors: 1 }], [/upright row|tirage menton/, { delts: 1, traps: .5 }], [/bench press/, { pecs: 1, delts: .5, triceps: .5 }], [/arnold/, { delts: 1, triceps: .5 }],
    [/leg press|step.?up/, { quads: 1, glutes: .5 }], [/glute bridge/, { glutes: 1, hams: .5 }], [/good.?morning/, { hams: 1, lower: .5, glutes: .5 }],
    [/hyper.?extension/, { lower: 1, glutes: .5 }], [/extension (a la )?nuque/, { triceps: 1 }], [/russian|ab.?wheel|roulette abdo/, { abs: 1 }],
    [/kettlebell swing/, { glutes: 1, hams: .5 }], [/vis.?a.?vis|croix|machine convergente/, { pecs: 1 }],
    [/oiseau|reverse|face pull/, { delts: 1, traps: .5 }], [/pec deck|butterfly|ecarte/, { pecs: 1 }], [/pull.?over/, { back: 1 }],
    [/developpe (militaire|epaule)|shoulder press/, { delts: 1, triceps: .5 }], [/developpe|chest press|pompe/, { pecs: 1, delts: .5, triceps: .5 }], [/dips/, { pecs: 1, triceps: .5 }],
    [/elevation/, { delts: 1 }], [/abduction/, { glutes: 1 }], [/mollet|calf/, { calves: 1 }],
    [/bulgar|fente|hack|presse|squat/, { quads: 1, glutes: .5 }], [/leg extension/, { quads: 1 }], [/leg curl/, { hams: 1 }],
    [/souleve|rdl|deadlift/, { hams: 1, glutes: .5, lower: .5 }], [/hip.?thrust/, { glutes: 1, hams: .5 }],
    [/traction|pull.?up|tirage vertical|lat pulldown/, { back: 1, biceps: .5 }], [/rowing|tirage/, { back: 1, biceps: .5, traps: .5 }], [/shrug/, { traps: 1 }],
    [/push.?down|triceps|skull|barre au front/, { triceps: 1 }], [/marteau/, { biceps: 1, forearms: .5 }], [/poignet|avant.?bras/, { forearms: 1 }], [/curl|biceps/, { biceps: 1 }],
    [/crunch|releve|gainage|planche|abdo/, { abs: 1 }], [/lombaire|extension.*dos/, { lower: 1 }],
    // Noms courts, essayés en dernier.
    [/militaire/, { delts: 1, triceps: .5 }], [/incline|decline|couche|pecto/, { pecs: 1, delts: .5, triceps: .5 }]];
  const plain = s => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const of = name => (RULES.find(([re]) => re.test(plain(name))) || [0, {}])[1];

  // Moitié gauche de chaque silhouette (largeur 100) ; la droite est son reflet.
  const BODY = 'M50 4C43 4 40 10 40 17C40 23 42 27 45 30L44 37C38 40 30 40 25 44C18 48 17 56 17 64L13 86L7 112L5 122C4 128 8 132 11 128L15 116L22 94L28 72L31 92L32 110C30 120 29 130 30 142L33 170L32 186L35 210L32 222C31 226 40 227 44 224L45 214L45 186L47 170L50 128Z';
  const FRONT = {
    delts: 'M30 43C23 44 19 50 19 61C24 60 29 54 33 45Z',
    pecs: 'M49 46C42 43 34 44 31 49C29 57 32 64 39 65C45 66 49 63 49 61Z',
    biceps: 'M20 62C25 60 29 62 28 69L24 84C20 87 17 84 17 80Z',
    forearms: 'M16 87C20 86 23 89 22 93L14 113L9 112L13 92Z',
    abs: 'M49 68L41 69L39 79L40 96L44 108L49 112Z',
    quads: 'M37 117C32 125 31 140 34 158L38 167C43 169 46 164 46 156L48 132L43 120Z',
    adductors: 'M49 113L40.5 117L45 135L46.5 158L49.3 152Z',
    calves: 'M34 176C32 186 35 196 38 206L43 205C45 194 45 184 43 175Z',
    traps: 'M44 33L45 40L34 41C39 39 42 36 44 33Z'
  };
  const BACK = {
    traps: 'M49 30L45 32L44 38L32 43L42 50L49 68Z',
    delts: 'M30 43C23 44 19 50 19 61C24 60 29 55 34 46Z',
    back: 'M32 49L41 52L48 70L49 82L40 88L34 74L30 60Z',
    lower: 'M49 85L41 90L40 104L49 108Z',
    triceps: 'M20 62C25 60 29 62 28 70L24 85C20 87 17 85 17 80Z',
    forearms: 'M16 88C20 87 23 90 22 94L14 113L9 112L13 93Z',
    glutes: 'M49 110C41 106 33 110 32 120C32 130 40 133 49 129Z',
    hams: 'M33 134C38 137 44 136 48 133L47 150L44 168C40 171 36 169 35 164C32 154 32 143 33 134Z',
    calves: 'M34 176C31 184 33 193 39 197C45 194 46 184 44 175Z'
  };

  // Seuils des couleurs : sur une séance, puis sur une semaine.
  const SCALES = { session: [4, 8], week: [10, 20], cycle: [10, 20] };
  const color = (n, [low, high]) => n <= 0 ? '#22344f' : n < low ? '#6fa8f5' : n <= high ? '#1f5fd0' : '#e63946';
  const MODES = [['session', 'SÉANCE'], ['week', 'SEMAINE'], ['cycle', 'CYCLE']];
  let mode = 'week', back = 0, chosen = '';
  const cycleOf = s => Object.keys(window.heritageCycles?.colors || {}).find(n => (String(s.phase || '') + ' ' + String(s.title || '')).includes(n)) || '';
  const day = iso => String(iso).slice(8, 10) + '/' + String(iso).slice(5, 7);
  const monday = iso => { const d = new Date(iso + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() - (d.getUTCDay() + 6) % 7); return d.toISOString().slice(0, 10); };
  const gap = (a, b) => (Date.parse(b) - Date.parse(a)) / 864e5;

  // Les séances (triées par date) découpées en séances, semaines ou passages de cycle.
  function periods(list) {
    if (mode === 'session') return list.map(s => ({ label: String(s.title || 'Séance').split(' · ')[0] + ' · ' + day(s.date), list: [s], weeks: 1 }));
    const out = [];
    list.forEach(s => {
      const last = out[out.length - 1];
      if (mode === 'week') {
        const key = monday(s.date);
        if (last?.key === key) last.list.push(s); else out.push({ key, label: 'Semaine du ' + day(key), list: [s], weeks: 1 });
      } else {
        const key = cycleOf(s);
        if (!key) return;
        if (last?.key === key && gap(last.list[last.list.length - 1].date, s.date) <= 21) last.list.push(s); else out.push({ key, list: [s] });
      }
    });
    if (mode === 'cycle') out.forEach(p => { p.weeks = Math.floor(gap(monday(p.list[0].date), p.list[p.list.length - 1].date) / 7) + 1; p.label = p.key + ' · ' + p.weeks + ' sem.'; });
    return out;
  }
  const h = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const fr = n => n.toLocaleString('fr-FR', { maximumFractionDigits: 1 });
  const filled = x => !!x.done || String(x.load ?? '') !== '' || String(x.reps ?? '') !== '';

  // sessions : historique hors running, de la plus ancienne à la plus récente.
  function render(page, sessions, redraw) {
    const all = periods(sessions);
    back = Math.max(0, Math.min(back, all.length - 1));
    const period = all[all.length - 1 - back] || { label: 'Aucune séance', list: [], weeks: 1 };
    const total = {}, detail = {};
    period.list.forEach(s => (s.items || []).forEach(item => {
      const sets = (item.sets?.length ? item.sets : [item]).filter(filled).length;
      if (sets) Object.entries(of(item.name)).forEach(([m, part]) => {
        total[m] = (total[m] || 0) + sets * part;
        (detail[m] = detail[m] || {})[item.name] = (detail[m][item.name] || 0) + sets * part;
      });
    }));
    const amount = m => (total[m] || 0) / period.weeks, scale = SCALES[mode], unit = mode === 'cycle' ? ' séries / sem.' : ' séries';

    const chips = h('div', 'body-ranges');
    MODES.forEach(([id, label]) => { const b = h('button', id === mode ? 'is-on' : '', label); b.type = 'button'; b.onclick = () => { mode = id; back = 0; redraw(); }; chips.append(b); });
    const nav = h('div', 'muscle-nav');
    const arrow = (text, label, step, off) => { const b = h('button', '', text); b.type = 'button'; b.setAttribute('aria-label', label); b.disabled = off; b.onclick = () => { back += step; redraw(); }; return b; };
    nav.append(arrow('‹', 'Précédent', 1, back >= all.length - 1), h('b', '', period.label), arrow('›', 'Suivant', -1, !back));

    const NS = 'http://www.w3.org/2000/svg';
    const make = (tag, attrs, parent) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); parent.append(e); return e; };
    const figure = h('div', 'body-figure'), svg = make('svg', { viewBox: '0 0 220 244', role: 'group', 'aria-label': 'Muscles travaillés, face et dos' }, figure);
    const info = h('div', 'muscle-info'); info.setAttribute('aria-live', 'polite');
    const show = () => {
      svg.querySelectorAll('[data-muscle]').forEach(p => p.classList.toggle('is-on', p.dataset.muscle === chosen));
      info.replaceChildren();
      if (!chosen) {
        const done = Object.keys(NAMES).filter(m => total[m]).sort((a, b) => amount(b) - amount(a));
        info.append(h('b', '', mode === 'cycle' ? 'Séries par muscle et par semaine' : 'Séries par muscle'), h('p', '', done.length ? done.map(m => NAMES[m] + ' ' + fr(amount(m))).join(' · ') : 'Aucune série enregistrée.'));
        return;
      }
      const top = Object.entries(detail[chosen] || {}).sort((a, b) => b[1] - a[1]).slice(0, 2);
      info.append(h('b', '', NAMES[chosen]), h('strong', '', fr(amount(chosen)) + unit),
        h('p', '', top.length ? top.map(([n, v]) => (window.heritageNotes?.label(n) ?? n) + ' (' + fr(v) + ')').join(' · ') : 'Aucune série sur la période.'));
    };
    [[FRONT, 0, 'FACE'], [BACK, 120, 'DOS']].forEach(([shapes, x, caption]) => {
      const g = make('g', { transform: `translate(${x} 0)` }, svg);
      ['', 'translate(100 0) scale(-1 1)'].forEach(mirror => {
        const side = make('g', mirror ? { transform: mirror } : {}, g);
        make('path', { d: BODY, class: 'skin' }, side);
        Object.entries(shapes).forEach(([m, d]) => {
          const p = make('path', { d, fill: color(amount(m), scale), class: 'muscle', 'data-muscle': m }, side);
          p.addEventListener('click', () => { chosen = chosen === m ? '' : m; show(); });
          make('title', {}, p).textContent = NAMES[m] + ' : ' + fr(amount(m)) + unit;
        });
      });
      make('text', { x: 50, y: 240, 'text-anchor': 'middle' }, g).textContent = caption;
    });

    const legend = h('div', 'muscle-legend');
    [['#22344f', 'Aucune'], ['#6fa8f5', 'Moins de ' + scale[0]], ['#1f5fd0', scale[0] + ' à ' + scale[1]], ['#e63946', 'Plus de ' + scale[1]]].forEach(([c, t]) => { const s = h('span'), dot = h('i'); dot.style.background = c; s.append(dot, t); legend.append(s); });
    page.append(chips, nav, figure, legend, info);
    show();
  }
  // Séries par muscle sur les séances données.
  function totals(sessions) {
    const t = {};
    sessions.forEach(s => (s.items || []).forEach(item => {
      const sets = (item.sets?.length ? item.sets : [item]).filter(filled).length;
      if (sets) Object.entries(of(item.name)).forEach(([m, part]) => { t[m] = (t[m] || 0) + sets * part; });
    }));
    return t;
  }
  // La dernière semaine entraînée, en image seule.
  function preview(sessions) {
    if (!sessions.length) return null;
    const keep = [mode, back, chosen], page = h('div'); mode = 'week'; back = 0; chosen = '';
    render(page, sessions, () => {});
    [mode, back, chosen] = keep;
    const figure = page.querySelector('.body-figure'), last = monday(sessions[sessions.length - 1].date), now = new Date();
    const today = new Date(now.getTime() - now.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
    figure.querySelector('svg').removeAttribute('role');
    return { figure, label: last === monday(today) ? 'Cette semaine' : 'Semaine du ' + day(last) };
  }
  // Séance à venir : séries prévues par muscle et durée estimée.
  // Durée = pour chaque série, temps sous tension (reps × tempo) + repos ; 30 s de mise en place par exercice ; + échauffement.
  const WARMUP_MIN = 12;
  const restSeconds = text => {
    const all = [...String(text || '').matchAll(/(\d+)\s*(min(?:ute)?s?|m|sec(?:onde)?s?|s)(?:\s*(\d{1,2}))?\b/gi)];
    if (!all.length) return 60;
    const x = all[all.length - 1], n = Number(x[1]);
    return /^m/i.test(x[2]) ? n * 60 + Number(x[3] || 0) : n;
  };
  const tempoSeconds = text => {
    const d = String(text || '').split('·')[0].match(/\d+|X/gi);
    return d && d.length === 3 ? d.reduce((a, x) => a + (/x/i.test(x) ? 1 : Number(x)), 0) : 3;
  };
  const readTarget = text => {
    const m = /(\d+)\s*[×x]\s*(\d+)(?:\s*[-–]\s*(\d+))?\s*(s\b)?\s*(\/\s*jambe)?/i.exec(String(text || ''));
    if (!m) return { sets: parseInt(text, 10) || 3, reps: 10, hold: false, sided: false };
    const lo = Number(m[2]), hi = m[3] ? Number(m[3]) : lo;
    return { sets: Number(m[1]), reps: (lo + hi) / 2, hold: !!m[4], sided: !!m[5] };
  };
  function planned(exercises, week) {
    const muscles = {}; let sets = 0, seconds = 0;
    (exercises || []).forEach(ex => {
      const t = readTarget(ex[5]?.[week] || ex[1]), tempo = ex[2] || '';
      let rest = restSeconds(tempo); if (rest === 0) rest = 15; // premier exercice d'un superset : le temps de changer de poste
      const work = (t.hold ? t.reps : t.reps * tempoSeconds(tempo)) * (t.sided ? 2 : 1);
      seconds += t.sets * (work + rest) + 30; sets += t.sets;
      Object.entries(of(ex[0])).forEach(([m, part]) => { muscles[m] = (muscles[m] || 0) + t.sets * part; });
    });
    const SIZE = ['back', 'pecs', 'quads', 'glutes', 'hams', 'delts', 'triceps', 'biceps', 'adductors']; // du plus gros au plus petit
    const sets_ = Object.keys(NAMES).filter(m => !['abs', 'traps', 'forearms', 'lower', 'calves'].includes(m) && muscles[m] >= (m === 'delts' ? 4 : 3)).sort((a, b) => SIZE.indexOf(a) - SIZE.indexOf(b));
    const minutes = Math.round((seconds / 60 + WARMUP_MIN) / 5) * 5;
    const clock = m => (m >= 60 ? Math.floor(m / 60) + ' h' + (m % 60 ? ' ' + String(m % 60).padStart(2, '0') : '') : m + ' min');

    const box = h('section', 'session-plan'); box.setAttribute('aria-label', 'Muscles travaillés et durée estimée');
    const row = (label, value) => { const r = h('p', 'session-plan-row'); r.append(h('span', '', label), h('strong', '', value)); return r; };
    box.append(row('Muscles', sets_.map(m => NAMES[m]).join(', ')), row('Durée estimée', clock(minutes).replace(/^(\d+) h (\d+)$/, '$1h$2').replace(/^(\d+) h$/, '$1h')));
    return box;
  }
  window.heritageMuscles = { names: NAMES, render, of, totals, preview, planned };
})();
