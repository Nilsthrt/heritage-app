/* HÉRITAGE — curseur à glisser sur les graphiques : la valeur exacte du point le plus proche. */
window.heritageScrub = (svg, points) => {
  if (!points.length) return;
  const NS = 'http://www.w3.org/2000/svg', box = svg.viewBox.baseVal;
  const make = (tag, attrs, parent) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); parent.append(e); return e; };
  const cursor = make('g', { visibility: 'hidden', 'pointer-events': 'none' }, svg);
  const line = make('line', { y1: 0, y2: box.height, stroke: '#4ea2ff', 'stroke-width': 1, 'stroke-dasharray': '3 3' }, cursor);
  const dot = make('circle', { r: 5.5, fill: '#4ea2ff', stroke: '#fff', 'stroke-width': 2 }, cursor);
  const tip = make('rect', { height: 20, rx: 6, fill: '#f4f7fb' }, cursor);
  const label = make('text', { 'text-anchor': 'middle', style: 'fill:#071224;font-size:11px;font-weight:800' }, cursor);
  // Seul le contenu du nœud change ensuite : la mise en page n'est pas recalculée pendant le glissement.
  const words = label.appendChild(document.createTextNode(''));
  const move = e => {
    const m = svg.getScreenCTM(); if (!m) return;
    const at = new DOMPoint(e.clientX, e.clientY).matrixTransform(m.inverse());
    const p = points.reduce((a, b) => Math.abs(b.x - at.x) < Math.abs(a.x - at.x) ? b : a);
    cursor.setAttribute('visibility', 'visible');
    line.setAttribute('x1', p.x); line.setAttribute('x2', p.x); dot.setAttribute('cx', p.x); dot.setAttribute('cy', p.y);
    words.data = p.text;
    const w = label.getComputedTextLength() + 14, x = Math.max(w / 2, Math.min(box.width - w / 2, p.x));
    const y = p.y > 34 ? p.y - 30 : p.y + 12;
    tip.setAttribute('width', w); tip.setAttribute('x', x - w / 2); tip.setAttribute('y', y);
    label.setAttribute('x', x); label.setAttribute('y', y + 14);
  };
  svg.style.touchAction = 'none';
  svg.addEventListener('pointerdown', e => { try { svg.setPointerCapture(e.pointerId); } catch (x) {} move(e); });
  svg.addEventListener('pointermove', e => { if (e.pointerType === 'mouse' || e.buttons) move(e); });
};
