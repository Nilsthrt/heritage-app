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
  const rulesTitle = document.querySelector('#rulesPanel > h2'); if (rulesTitle) rulesTitle.textContent = 'RÈGLES OVERREACHING';
  data.i.forEach(text => {
    const [title, ...rest] = String(text || '').split(' — ');
    if (!rest.join('').trim()) return;
    const row = h('div', 'guide-rule'); row.append(h('b', '', title.trim()), h('p', '', rest.join(' — ').trim())); rules.append(row);
  });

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
