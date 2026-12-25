/* HÉRITAGE — Guide : cycle actuel, techniques en fiches plein écran, règles en clair. */
(() => {
  // Les données arrivent après le chargement : l'app les décompresse d'abord.
  const init = () => {
  const data = window.HERITAGE_GUIDE;
  const h = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const btn = (cls, text, fn, label) => { const b = h('button', cls, text); b.type = 'button'; b.onclick = fn; if (label) b.setAttribute('aria-label', label); return b; };
  // La première ligne du tableau n'est qu'un en-tête de colonnes.
  const techs = data.t.slice(1).map(([title, principle, steps, use]) => {
    const [when, example] = String(use || '').split(/Ex\s*:/);
    const code = (title.match(/\(([A-Z]+)\)\s*$/) || [])[1] || '';
    return { name: title.replace(/\s*\([A-Z]+\)\s*$/, ''), code, principle, steps: String(steps || '').split('\n').map(s => s.replace(/^\d+\.\s*/, '')).filter(Boolean), when: (when || '').trim(), example: (example || '').trim() };
  });

  let root;
  const close = () => { root?.remove(); root = null; };
  function open(start) {
    close();
    let at = start;
    root = h('section', 'body-screen tech-screen'); root.setAttribute('role', 'dialog'); root.setAttribute('aria-label', 'Technique');
    const head = h('div', 'body-head'), count = h('h2'); head.append(btn('body-back', '‹', close, 'Retour'), count, h('span'));
    const track = h('div', 'tech-track');
    techs.forEach(t => {
      const slide = h('article', 'tech-slide');
      slide.append(h('h3', '', t.name), h('i', 'tricolore'), h('p', 'tech-principle', t.principle), h('small', '', 'COMMENT FAIRE'));
      const list = h('ol', 'tech-steps'); t.steps.forEach((s, i) => { const li = h('li'); li.append(h('b', '', i + 1), h('span', '', s)); list.append(li); });
      slide.append(list);
      if (t.when) { const box = h('div', 'tech-box'); box.append(h('small', '', 'QUAND'), h('p', '', t.when)); slide.append(box); }
      if (t.example) { const box = h('div', 'tech-box'); box.append(h('small', '', 'EXEMPLES'), h('p', '', t.example.replace(/\.$/, ''))); slide.append(box); }
      track.append(slide);
    });
    const nav = h('div', 'tech-nav');
    const prev = btn('', '‹', () => go(at - 1), 'Technique précédente'), next = btn('body-primary', '', () => at === techs.length - 1 ? close() : go(at + 1));
    nav.append(prev, next);
    const update = () => { count.textContent = (at + 1) + ' / ' + techs.length; prev.disabled = at === 0; next.textContent = at === techs.length - 1 ? 'TERMINER' : 'SUIVANTE'; };
    const go = i => { at = Math.max(0, Math.min(techs.length - 1, i)); track.scrollTo({ left: at * track.clientWidth, behavior: 'smooth' }); update(); };
    track.addEventListener('scroll', () => { const i = Math.round(track.scrollLeft / track.clientWidth); if (i !== at) { at = i; update(); } }, { passive: true });
    root.append(head, track, nav); document.body.append(root);
    track.scrollLeft = at * track.clientWidth; update();
  }

  const list = document.getElementById('techniques');
  techs.forEach((t, i) => {
    const row = btn('guide-row', null, () => open(i));
    const copy = h('span'); copy.append(h('b', '', t.name), h('small', '', t.principle));
    row.append(copy, h('em', '', '›')); list.append(row);
  });
  const rules = document.getElementById('rules');
  const rulesTitle = document.querySelector('#rulesPanel > h2');
  // Deux affirmations du tableau d'origine contredisaient les séances : corrigées ici.
  const FIX = {
    'Jambes': 'Quadriceps le mercredi (Legs), chaîne postérieure le vendredi (Lower)',
    'Cardio': 'Vélo Z2 : 25 min vendredi (après Lower) · 20 min samedi léger',
    'Reps cibles': '5 à 12 reps sur les composés · techniques sur les isolations'
  };
  const over = data.i.map(text => {
    const [title, ...rest] = String(text || '').split(' — ');
    return [title.trim(), FIX[title.trim()] || rest.join(' — ').trim()];
  }).filter(r => r[1]);

  // Règles communes aux quatre blocs, reprises de l'onglet « Infos » de chaque fichier.
  const COMMON = [
    ['Progression', '+1 à 2,5 kg (haut) ou +2,5 à 5 kg (bas) quand toutes les séries passent avec au moins le RIR visé. Sinon, garder.'],
    ['Tempo', '1er chiffre : retour (on retient) · 2e : pause en étirement · 3e : effort (X = explosif)'],
    ['Cardio', 'Vélo Z2 : 25 min vendredi après la séance · 20 min samedi. Pas de mollets.'],
    ['Confort', 'Gêne sous la clavicule : haltères ou variante sans douleur. Gain de temps : enchaîner deux isolations de muscles différents.']
  ];
  const START = ['Charges de départ', 'Tirées de tes carnets. Ajuste dès la 1re série selon le RIR.'];
  const DELOAD = 'mêmes séances, moitié des séries, charges -10 à -30 %, RIR 4, aucune technique';
  const BLOCKS = {
    f1: [['Objectif', 'Force · 4 semaines · 5 séances de 70 à 85 min'], ['Intensité', 'S1 ~80 % 4×5 · S2 ~84 % 4×4 · S3 ~88 % 5×3 · S4 ~88 % 3×3 (indicatif)'], ['RIR (reps en réserve)', 'S1 2-3 · S2 2 · S3 1-2 · S4 2'], START, ['Ensuite', 'Semaine de test 3RM (affûtage, volume -50 %)']],
    hy: [['Objectif', 'Hypertrophie · 5 semaines · 6 à 20 reps'], ['Intensité', '60 à 75 % (indicatif) · isolations proches de l’échec'], ['RIR (reps en réserve)', 'S1 3 · S2 2 · S3 2 · S4 1 · S5 0-1'], START, ['Ensuite', 'Deload : ' + DELOAD.replace('-10 à -30', '-10 à -20')]],
    sm: [['Objectif', 'Stress mécanique · 4 semaines'], ['Reps', '6 à 10 sur les composés · 10 à 15 en isolation'], ['Intensité', '70 à 82 % (indicatif)'], ['RIR (reps en réserve)', 'S1 3 · S2 2 · S3 1-2 · S4 1'], START, ['Ensuite', 'Surcharge optionnelle (2 semaines max, à sauter si sommeil, douleurs ou perfs en baisse), puis deload obligatoire']],
    f2: [['Objectif', 'Force · 5 semaines'], ['Intensité', 'S1 ~80 % 4×5 · S2 ~84 % 4×4 · S3 ~87 % 5×3 · S4 ~90 % 4×2-3 · S5 ~90 % 3×2 (indicatif)'], ['RIR (reps en réserve)', 'S1 3 · S2 2 · S3 2 · S4 1 · S5 2'], ['Charges de départ', 'Environ 80 % du meilleur 1RM estimé.'], ['Ensuite', 'Test 1RM ou 3RM, puis bilan et repos actif']]
  };
  // Séries par semaine, comptées directement dans les séances de l'application.
  const volume = id => {
    const out = [];
    ['Push', 'Pull', 'Legs', 'Upper', 'Lower'].forEach(d => (window.HERITAGE_PROGRAMS?.p[id + ':' + d]?.[3] || []).forEach(ex => ex[5].forEach((t, w) => { out[w] = (out[w] || 0) + (parseInt(t, 10) || 0); })));
    return out.map((n, i) => 'S' + (i + 1) + ' ' + n).join(' · ');
  };

  const TABS = [['tech', 'TECHNIQUES'], ['over', 'OVERREACHING'], ['f1', 'FORCE 1'], ['hy', 'HYPERTROPHIE'], ['sm', 'STRESS MÉCA'], ['f2', 'FORCE 2']];
  const bar = h('div'); bar.id = 'guideTabs';
  document.getElementById('techniquesPanel').before(bar);
  const select = id => {
    document.body.dataset.guideTab = id;
    [...bar.children].forEach((b, i) => { b.classList.toggle('is-on', TABS[i][0] === id); b.setAttribute('aria-pressed', TABS[i][0] === id); });
    const list = id === 'over' || id === 'tech' ? over : [...BLOCKS[id], ['Séries par semaine', volume(id)], ...COMMON];
    if (rulesTitle) rulesTitle.textContent = 'RÈGLES ' + (TABS.find(t => t[0] === (id === 'tech' ? 'over' : id))[1]);
    rules.replaceChildren(...list.map(([title, text]) => { const row = h('div', 'guide-rule'); row.append(h('b', '', title), h('p', '', text)); return row; }));
  };
  TABS.forEach(([id, label]) => bar.append(btn('', label, () => select(id))));
  select('tech');

  // Cycle actuel : la semaine choisie dans le plan 6 mois.
  function cycle() {
    const now = window.heritageCycle?.(); if (!now) return;
    const set = (sel, text) => { const e = document.querySelector('.cycle-banner ' + sel); if (e && e.textContent !== text) e.textContent = text; };
    set('.cycle-name', now.name.toUpperCase()); set('.cycle-caption', now.caption);
  }
  cycle();
  window.addEventListener('heritage-saved', cycle);
  document.addEventListener('click', e => { if (e.target.closest('.nav-item')) close(); });
  };
  if (window.HERITAGE_GUIDE) init(); else window.addEventListener('heritage-guide', init, { once: true });
})();
