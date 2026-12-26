/* HÉRITAGE — grands graphiques animés des statistiques : grand chiffre, tracé, curseur au doigt. */
(() => {
  const NS = 'http://www.w3.org/2000/svg';
  const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
  const h = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
  const S = (tag, attrs, parent, text) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); if (text != null) e.textContent = text; parent?.append(e); return e; };
  const ease = 'cubic-bezier(.22,.8,.24,1)';
  const move = (el, frames, ms, delay = 0) => { if (!calm() && el.animate) el.animate(frames, { duration: ms, delay, easing: ease, fill: 'backwards' }); };

  // Chiffre qui défile jusqu'à sa valeur.
  function count(el, value, format) {
    el.textContent = format(value);
    if (calm()) return;
    const start = performance.now(), token = el.dataset.token = String(start);
    const step = now => {
      if (el.dataset.token !== token) return;
      const p = Math.max(0, Math.min(1, (now - start) / 700));
      el.textContent = format(value * (.6 + .4 * (1 - (1 - p) ** 3)));
      if (p < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  function header(big, sub) {
    const box = h('div', 'st-head'), value = h('strong'), text = h('span', '', sub);
    box.append(value, text);
    return { box, value, text };
  }

  function cards(list) {
    const row = h('div', 'st-cards');
    list.forEach(([value, label], i) => {
      const card = h('div'); card.append(h('b', '', value), h('small', '', label)); row.append(card);
      move(card, [{ opacity: 0, transform: 'translateY(10px)' }, { opacity: 1, transform: 'none' }], 420, 120 + i * 80);
    });
    return row;
  }

  // Zone qui se dessine à la taille disponible.
  function area(label, draw) {
    const box = h('div', 'st-chart');
    requestAnimationFrame(() => {
      const W = box.clientWidth, H = box.clientHeight;
      if (!W || !H) return;
      const svg = S('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': label });
      box.append(svg);
      draw(svg, W, H);
    });
    return box;
  }

  // Curseur : le doigt choisit un point, le grand chiffre suit.
  function scrub(svg, H, xs, pick, rest) {
    const line = S('line', { y1: 0, y2: H, class: 'st-cursor', visibility: 'hidden' }, svg);
    const at = e => {
      const m = svg.getScreenCTM(); if (!m) return;
      const x = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse()).x;
      let i = 0; xs.forEach((v, k) => { if (Math.abs(v - x) < Math.abs(xs[i] - x)) i = k; });
      line.setAttribute('x1', xs[i]); line.setAttribute('x2', xs[i]); line.setAttribute('visibility', 'visible'); pick(i);
    };
    const off = () => { line.setAttribute('visibility', 'hidden'); rest(); };
    svg.style.touchAction = 'none';
    svg.addEventListener('pointerdown', e => { try { svg.setPointerCapture(e.pointerId); } catch (x) {} at(e); });
    svg.addEventListener('pointermove', e => { if (e.pointerType === 'mouse' || e.buttons) at(e); });
    svg.addEventListener('pointerup', off); svg.addEventListener('pointercancel', off);
  }

  function path(svg, pts, cls, delay = 0) {
    const p = S('path', { d: 'M' + pts.map(a => a.join(' ')).join(' L'), class: cls }, svg);
    const len = p.getTotalLength();
    p.style.strokeDasharray = len;
    move(p, [{ strokeDashoffset: len }, { strokeDashoffset: 0 }], 900, delay);
    return p;
  }

  const grow = (el, base, delay) => { el.style.transformOrigin = `0 ${base}px`; move(el, [{ transform: 'scaleY(0)' }, { transform: 'scaleY(1)' }], 550, delay); };
  const fade = (el, delay, ms = 500) => move(el, [{ opacity: 0 }, { opacity: 1 }], ms, delay);

  window.heritageCharts = { h, S, count, header, cards, area, scrub, path, grow, fade };
})();
