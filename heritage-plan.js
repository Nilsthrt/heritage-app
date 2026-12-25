/* HÉRITAGE — Plan 6 mois, consultable depuis le Guide. Données reprises du fichier Excel. */
(() => {
  const PLAN = {"start":"2026-12-28","motto":"On réduit, on n’arrête pas.","note":"Les pourcentages, séries et dates sont des choix de programmation, pas des résultats d’études.","weeks":[["Deload","Sortie d’overreaching","Overreaching actuel, allégé","-50 %","4","-10 à -30 % sur les charges",""],["Force 1","Semaine 1/4","Force 1","bas-modéré","2-3","~80 % · 4×5",""],["Force 1","Semaine 2/4","Force 1","modéré","2","~84 % · 4×4",""],["Force 1","Semaine 3/4","Force 1","modéré","1-2","~88 % · 5×3",""],["Force 1","Semaine 4/4","Force 1","réduit","2","~88 % · 3×3",""],["Test 1","Affûtage + test 3RM","Protocole « Deload et tests »","-50 %","0-1 au test","3RM",""],["Hypertrophie","Semaine 1/5","Hypertrophie","modéré","3","60-75 %",""],["Hypertrophie","Semaine 2/5","Hypertrophie","modéré","2","60-75 %",""],["Hypertrophie","Semaine 3/5","Hypertrophie","élevé","2","60-75 %",""],["Hypertrophie","Semaine 4/5","Hypertrophie","élevé","1","60-75 %",""],["Hypertrophie","Semaine 5/5","Hypertrophie","pic","0-1","60-75 %",""],["Deload","Récupération","Hypertrophie, allégée","-50 %","4","-10 à -20 %",""],["Stress méca","Semaine 1/4","Stress mécanique","modéré","3","70-82 %",""],["Stress méca","Semaine 2/4","Stress mécanique","modéré","2","70-82 %",""],["Stress méca","Semaine 3/4","Stress mécanique","élevé","1-2","70-82 %",""],["Stress méca","Semaine 4/4","Stress mécanique","élevé","1","70-82 %",""],["Surcharge (option)","Semaine 1/2","Ta fiche Overreaching, colonnes S2 puis S3","très élevé","0-2","70-80 %","À sauter si sommeil, douleurs ou perfs en baisse"],["Surcharge (option)","Semaine 2/2","Ta fiche Overreaching, colonnes S2 puis S3","très élevé","0-2","70-80 %","À sauter si sommeil, douleurs ou perfs en baisse"],["Deload","Récupération obligatoire","Stress méca, allégé","-50 %","4","-10 à -30 %",""],["Force 2","Semaine 1/5","Force 2","bas-modéré","3","~80 % · 4×5",""],["Force 2","Semaine 2/5","Force 2","modéré","2","~84 % · 4×4",""],["Force 2","Semaine 3/5","Force 2","modéré","2","~87 % · 5×3",""],["Force 2","Semaine 4/5","Force 2","réduit","1","~90 % · 4×2-3",""],["Force 2","Semaine 5/5","Force 2","bas","2","~90 % · 3×2",""],["Test 2","Affûtage + test 1RM ou 3RM","Protocole « Deload et tests »","-50 %","0-1 au test","max",""],["Bilan / deload","Repos actif","Séances légères","-50 %","4","libre","Décider du cycle suivant"]],"tests":[["Deload","Lun-Ven","Mêmes séances, moitié des séries","Charges -10 à -30 %, RIR 4, aucune technique d’intensification"],["Test","Lundi","Développé incliné haltères : 3RM","Montée : 40 % ×8, 60 % ×5, 75 % ×3, 85 % ×1, puis 2-4 essais, 4 min de repos"],["Test","Mardi","Tractions lestées : 3RM","Même montée, puis face pull et curls légers"],["Test","Mercredi","Squat : 3RM (1RM possible au Test 2)","Barres de sécurité ou pareur ; arrêter si la technique se dégrade"],["Test","Jeudi","Développé militaire haltères : 3RM","Puis dos léger"],["Test","Vendredi","RDL : 5RM propre","Puis repos le week-end"]],"why":[["Plus de volume hebdomadaire = plus d’hypertrophie et de force, avec des rendements décroissants (plus marqués pour la force).","Volume bas à modéré en Force, élevé en Hypertrophie.","https://sportrxiv.org/index.php/server/preprint/view/460"],["L’hypertrophie augmente en s’approchant de l’échec ; la force dépend peu du RIR.","Lourd avec 1 à 3 reps en réserve ; isolations plus près de l’échec.","https://sportrxiv.org/index.php/server/preprint/download/295/699/654"],["À volume égal, la périodisation améliore davantage le 1RM qu’un entraînement non périodisé.","Alternance de blocs Force / Hypertrophie / Stress mécanique.","https://pubmed.ncbi.nlm.nih.gov/35044672/"],["Des durées de répétition très variées donnent une hypertrophie comparable.","Fin du tempo 4 à 6 s obligatoire : descente contrôlée 2-3 s, plus de charge.","https://pubmed.ncbi.nlm.nih.gov/25601394/"],["Une semaine sans entraînement au milieu d’un bloc a pénalisé la force (pas l’hypertrophie).","Deload allégé, pas d’arrêt complet.","https://peerj.com/articles/16777"],["Les données sur l’overreaching en musculation sont limitées.","La semaine de surcharge est optionnelle et limitée à 2 semaines.","https://pubmed.ncbi.nlm.nih.gov/31820373/"]]};
  const h = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const btn = (cls, text, fn, label) => { const b = h('button', cls, text); b.type = 'button'; b.onclick = fn; if (label) b.setAttribute('aria-label', label); return b; };
  const DAY = 864e5, START = Date.parse(PLAN.start);
  const fmt = (t, o = { day: 'numeric', month: 'short' }) => new Date(t).toLocaleDateString('fr-FR', { ...o, timeZone: 'UTC' });
  const monday = i => START + i * 7 * DAY;
  // Jours écoulés depuis le début du plan (date locale du téléphone).
  const elapsed = () => { const d = new Date(); return Math.round((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - START) / DAY); };
  const current = () => { const e = elapsed(); return e < 0 || e >= PLAN.weeks.length * 7 ? -1 : Math.floor(e / 7); };
  // Blocs : semaines consécutives du même nom.
  const BLOCKS = [];
  PLAN.weeks.forEach((w, i) => { const b = BLOCKS[BLOCKS.length - 1]; if (b && b.name === w[0]) b.to = i; else BLOCKS.push({ name: w[0], from: i, to: i }); });

  let root, body, tabs, week = 0;
  const TABS = [['week', 'SEMAINE'], ['blocks', 'BLOCS'], ['tests', 'TESTS'], ['why', 'POURQUOI']];

  function close() { root?.remove(); root = null; }
  function open() {
    close();
    week = current() >= 0 ? current() : elapsed() < 0 ? 0 : PLAN.weeks.length - 1;
    root = h('section', 'body-screen plan-screen'); root.setAttribute('role', 'dialog'); root.setAttribute('aria-label', 'Plan 6 mois');
    const head = h('div', 'body-head'); head.append(btn('body-back', '‹', close, 'Retour'), h('h2', '', 'PLAN 6 MOIS'), h('span'));
    tabs = h('div', 'body-tabs');
    TABS.forEach(([id, label]) => tabs.append(btn('', label, () => go(id))));
    body = h('div', 'body-content');
    root.append(head, tabs, body);
    document.body.append(root);
    go('week');
  }
  function go(id) {
    [...tabs.children].forEach((c, i) => c.classList.toggle('is-on', TABS[i][0] === id));
    body.replaceChildren();
    ({ week: renderWeek, blocks: renderBlocks, tests: renderTests, why: renderWhy })[id]();
  }

  function status() {
    const e = elapsed(), now = current();
    if (e < 0) return 'Début dans ' + -e + (e === -1 ? ' jour' : ' jours');
    return now < 0 ? 'Plan terminé' : 'Tu es en semaine ' + (now + 1) + ' sur ' + PLAN.weeks.length;
  }

  function renderWeek() {
    const [bloc, content, program, volume, rir, intensity, note] = PLAN.weeks[week];
    const block = BLOCKS.find(b => week >= b.from && week <= b.to), now = current();

    const where = h('div', 'plan-where');
    where.append(h('span', '', status()));
    const bar = h('div', 'plan-bar'), fill = h('span');
    fill.style.width = (elapsed() < 0 ? 0 : now < 0 ? 100 : (now + 1) / PLAN.weeks.length * 100) + '%';
    bar.append(fill); where.append(bar);

    const nav = h('div', 'body-datebar');
    const prev = btn('', '‹', () => { week--; go('week'); }, 'Semaine précédente');
    const next = btn('', '›', () => { week++; go('week'); }, 'Semaine suivante');
    prev.disabled = week === 0; next.disabled = week === PLAN.weeks.length - 1;
    const title = h('div', 'plan-weeknum');
    title.append(h('b', '', 'Semaine ' + (week + 1) + ' / ' + PLAN.weeks.length), h('small', '', fmt(monday(week)) + ' → ' + fmt(monday(week) + 6 * DAY, { day: 'numeric', month: 'short', year: 'numeric' })));
    nav.append(prev, title, next);

    const card = h('div', 'plan-card' + (week === now ? ' is-now' : ''));
    card.append(h('h3', '', bloc), h('p', 'plan-content', content), h('p', 'plan-program', program));

    const stats = h('div', 'plan-stats');
    [['VOLUME', volume], ['RIR', rir], ['INTENSITÉ (% 1RM, indicatif)', intensity]].forEach(([k, v], i) => {
      const s = h('div', i === 2 ? 'is-wide' : ''); s.append(h('small', '', k), h('strong', '', v)); stats.append(s);
    });
    body.append(where, nav, card, stats);
    if (note) body.append(h('p', 'plan-note', note));

    if (block.to > block.from) {
      const chips = h('div', 'body-ranges');
      for (let i = block.from; i <= block.to; i++) chips.append(btn(i === week ? 'is-on' : '', 'S' + (i - block.from + 1), () => { week = i; go('week'); }));
      body.append(chips);
    }
    if (/^(Deload|Test|Bilan)/.test(bloc)) body.append(btn('body-primary plan-protocol', 'VOIR LE PROTOCOLE', () => go('tests')));
    if (now >= 0 && week !== now) body.append(btn('plan-back', 'REVENIR À MA SEMAINE', () => { week = now; go('week'); }));
  }

  function renderBlocks() {
    const now = current(), past = elapsed() >= 0 ? (now < 0 ? PLAN.weeks.length : now) : 0;
    const list = h('div', 'plan-blocks');
    BLOCKS.forEach(b => {
      const isNow = now >= b.from && now <= b.to;
      const row = btn('plan-block' + (isNow ? ' is-now' : b.to < past ? ' is-past' : ''), null, () => { week = isNow ? now : b.from; go('week'); });
      const n = b.to - b.from + 1;
      row.append(h('b', '', b.name), h('small', '', fmt(monday(b.from)) + ' → ' + fmt(monday(b.to) + 6 * DAY)),
        h('em', '', isNow ? 'EN COURS' : b.to < past ? '✓' : n + ' sem.'));
      list.append(row);
    });
    body.append(list);
  }

  // Répartit les fiches en pages ‹ 1 / 2 › pour ne jamais avoir à défiler.
  function paged(intro, items) {
    const list = h('div', 'plan-list'), pager = h('div', 'body-pager'), label = h('span');
    const pages = []; let at = 0;
    const prev = btn('', '‹', () => show(at - 1), 'Page précédente'), next = btn('', '›', () => show(at + 1), 'Page suivante');
    pager.append(prev, label, next);
    body.append(h('p', 'plan-intro', intro), list, pager);
    const show = i => {
      at = i; list.replaceChildren(...pages[i]); label.textContent = (i + 1) + ' / ' + pages.length;
      prev.disabled = i === 0; next.disabled = i === pages.length - 1;
    };
    let page = [];
    items.forEach(item => {
      list.append(item); page.push(item);
      if (page.length > 1 && list.scrollHeight > list.clientHeight + 1) { page.pop(); pages.push(page); page = [item]; list.replaceChildren(item); }
    });
    pages.push(page);
    show(0);
    if (pages.length === 1) pager.remove();
  }

  function renderTests() {
    paged(PLAN.motto, PLAN.tests.map(([type, day, what, detail]) => {
      const c = h('article', 'plan-item');
      c.append(h('small', '', type.toUpperCase() + ' · ' + day), h('strong', '', what), h('p', '', detail));
      return c;
    }));
  }
  function renderWhy() {
    paged(PLAN.note, PLAN.why.map(([finding, effect, url]) => {
      const c = h('article', 'plan-item'), a = h('a', '', 'Source ↗');
      a.href = url; a.target = '_blank'; a.rel = 'noopener';
      c.append(h('strong', '', finding), h('p', '', effect), a);
      return c;
    }));
  }

  document.addEventListener('click', e => {
    if (e.target.closest('#openPlan')) open();
    else if (e.target.closest('.nav-item')) close();
  });
})();
