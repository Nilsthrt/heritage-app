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

  const color = n => n <= 0 ? '#22344f' : n < 10 ? '#6fa8f5' : n <= 20 ? '#1f5fd0' : '#e63946';
  const RANGES = [['7 JOURS', 7], ['4 SEM.', 28], ['3 MOIS', 91]];
  let range = 1, chosen = '';
  const h = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const fr = n => n.toLocaleString('fr-FR', { maximumFractionDigits: 1 });
  const filled = x => !!x.done || String(x.load ?? '') !== '' || String(x.reps ?? '') !== '';

  // sessions : historique hors running. Rend la page dans le conteneur donné.
  function render(page, sessions, redraw, mini) {
    const days = RANGES[range][1], d = new Date(); d.setDate(d.getDate() - (days - 1));
    const from = new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10);
    const total = {}, detail = {};
    sessions.filter(s => s.date >= from).forEach(s => (s.items || []).forEach(item => {
      const sets = (item.sets?.length ? item.sets : [item]).filter(filled).length;
      if (sets) Object.entries(of(item.name)).forEach(([m, part]) => {
        total[m] = (total[m] || 0) + sets * part;
        (detail[m] = detail[m] || {})[item.name] = (detail[m][item.name] || 0) + sets * part;
      });
    }));
    const weekly = m => (total[m] || 0) / (days / 7);

    const chips = h('div', 'body-ranges');
    RANGES.forEach(([label], i) => { const b = h('button', i === range ? 'is-on' : '', label); b.type = 'button'; b.onclick = () => { range = i; redraw(); }; chips.append(b); });

    const NS = 'http://www.w3.org/2000/svg';
    const make = (tag, attrs, parent) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); parent.append(e); return e; };
    const figure = h('div', 'body-figure'), svg = make('svg', { viewBox: '0 0 220 244', role: 'group', 'aria-label': 'Muscles travaillés, face et dos' }, figure);
    const info = h('div', 'muscle-info'); info.setAttribute('aria-live', 'polite');
    const show = () => {
      svg.querySelectorAll('[data-muscle]').forEach(p => p.classList.toggle('is-on', p.dataset.muscle === chosen));
      info.replaceChildren();
      if (!chosen) { info.append(h('p', '', 'Touche un muscle pour voir le détail.')); return; }
      const top = Object.entries(detail[chosen] || {}).sort((a, b) => b[1] - a[1]).slice(0, 2);
      info.append(h('b', '', NAMES[chosen]), h('strong', '', fr(weekly(chosen)) + ' séries / sem.'),
        h('p', '', top.length ? top.map(([n, v]) => (window.heritageNotes?.label(n) ?? n) + ' (' + fr(v) + ')').join(' · ') : 'Aucune série sur la période.'));
    };
    [[FRONT, 0, 'FACE'], [BACK, 120, 'DOS']].forEach(([shapes, x, caption]) => {
      const g = make('g', { transform: `translate(${x} 0)` }, svg);
      ['', 'translate(100 0) scale(-1 1)'].forEach(mirror => {
        const side = make('g', mirror ? { transform: mirror } : {}, g);
        make('path', { d: BODY, class: 'skin' }, side);
        Object.entries(shapes).forEach(([m, d]) => {
          const p = make('path', { d, fill: color(weekly(m)), class: 'muscle', 'data-muscle': m }, side);
          p.addEventListener('click', () => { chosen = chosen === m ? '' : m; show(); });
          make('title', {}, p).textContent = NAMES[m] + ' : ' + fr(weekly(m)) + ' séries par semaine';
        });
      });
      if (!mini) make('text', { x: 50, y: 240, 'text-anchor': 'middle' }, g).textContent = caption;
    });

    if (mini) { page.append(figure); return; }
    const legend = h('div', 'muscle-legend');
    [['#22344f', 'Aucune'], ['#6fa8f5', 'Moins de 10'], ['#1f5fd0', '10 à 20'], ['#e63946', 'Plus de 20']].forEach(([c, t]) => { const s = h('span'), dot = h('i'); dot.style.background = c; s.append(dot, t); legend.append(s); });
    page.append(chips, figure, legend, info);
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
  window.heritageMuscles = { render, of, totals };
})();
