/* HÉRITAGE — animation d'ouverture : monogramme, anneau doré, drapeau, mot-symbole.
   Autonome (style et balisage injectés ici), s'efface seule, se passe d'un toucher.
   Jouée une fois par ouverture de l'app ; version très sobre si l'animation est réduite dans les réglages de l'appareil. */
(() => {
  const KEY = 'heritage-intro-vue';
  try { if (sessionStorage.getItem(KEY)) return; sessionStorage.setItem(KEY, '1'); } catch (e) { /* stockage indisponible : on joue quand même */ }

  const reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const WORD = 'HÉRITAGE';
  const SERIF = `"Bodoni 72","Didot","Bodoni MT","Playfair Display","Times New Roman",serif`;

  const css = `
  .hi{position:fixed;inset:0;z-index:2147483000;display:flex;flex-direction:column;align-items:center;justify-content:center;overflow:hidden;
    background:radial-gradient(ellipse 80% 60% at 50% 42%,#0d1a4a 0%,#070f33 45%,#03071c 100%);color:#f6f1e7;cursor:pointer;
    padding:env(safe-area-inset-top) env(safe-area-inset-right) env(safe-area-inset-bottom) env(safe-area-inset-left);
    animation:hi-out .62s cubic-bezier(.4,0,.2,1) 3.3s forwards;-webkit-tap-highlight-color:transparent}
  .hi.is-leaving{animation:hi-out .5s cubic-bezier(.4,0,.2,1) forwards}
  .hi::before{content:"";position:absolute;left:50%;top:41%;width:130vmin;height:130vmin;margin:-65vmin 0 0 -65vmin;border-radius:50%;
    background:radial-gradient(circle,rgba(198,166,106,.20) 0%,rgba(198,166,106,.06) 32%,transparent 62%);opacity:0;animation:hi-glow 2.6s ease-out .1s forwards}
  .hi::after{content:"";position:absolute;inset:0;background:radial-gradient(ellipse at center,transparent 55%,rgba(0,0,0,.55) 100%);pointer-events:none}
  .hi-stage{position:relative;width:min(58vmin,300px);aspect-ratio:1;display:grid;place-items:center}
  .hi-ring{position:absolute;inset:0;width:100%;height:100%;overflow:visible}
  .hi-ring circle{fill:none;stroke:#c6a66a}
  .hi-ring .r1{stroke-width:1.2;stroke-dasharray:100;stroke-dashoffset:100;transform-origin:center;transform:rotate(-90deg);animation:hi-draw 1.25s cubic-bezier(.65,0,.25,1) .15s forwards}
  .hi-ring .r2{stroke-width:.55;stroke:rgba(198,166,106,.45);stroke-dasharray:2 7;opacity:0;transform-origin:center;animation:hi-fade .8s ease-out .9s forwards,hi-spin 24s linear 0s infinite}
  .hi-ring .tick{stroke:#e5cf9f;stroke-width:2;opacity:0;animation:hi-fade .5s ease-out 1.25s forwards}
  .hi-h{position:relative;font-family:${SERIF};font-size:min(36vmin,190px);line-height:1;font-weight:400;margin-top:-.04em;
    background:linear-gradient(105deg,#f6f1e7 0%,#f6f1e7 40%,#ffffff 49%,#e5cf9f 52%,#f6f1e7 62%,#f6f1e7 100%);background-size:260% 100%;background-position:100% 0;
    -webkit-background-clip:text;background-clip:text;-webkit-text-fill-color:transparent;color:transparent;
    opacity:0;filter:blur(10px);transform:translateY(10px) scale(.94);
    animation:hi-rise 1s cubic-bezier(.2,.7,.2,1) .4s forwards,hi-shine 1s ease-in-out 1.05s forwards}
  .hi-flag{display:flex;width:min(34vmin,160px);height:3px;margin-top:clamp(16px,3.4vmin,28px);gap:0}
  .hi-flag i{flex:1;transform:scaleX(0);transform-origin:left center;animation:hi-line .42s cubic-bezier(.3,.7,.2,1) forwards}
  .hi-flag i:nth-child(1){background:#2f63d6;animation-delay:1.2s}
  .hi-flag i:nth-child(2){background:#f7f5ef;animation-delay:1.36s}
  .hi-flag i:nth-child(3){background:#ed2939;animation-delay:1.52s}
  .hi-word{display:flex;margin-top:clamp(18px,4vmin,34px);font:800 clamp(24px,7.4vmin,40px)/1 -apple-system,BlinkMacSystemFont,"Segoe UI",Inter,sans-serif;letter-spacing:.19em;margin-right:-.19em;text-shadow:0 2px 22px rgba(0,0,0,.6)}
  .hi-word span{display:inline-block;opacity:0;transform:translateY(.55em);filter:blur(5px);animation:hi-letter .62s cubic-bezier(.2,.7,.2,1) forwards}
  .hi-tag{margin-top:clamp(14px,3.2vmin,26px);font:500 clamp(9px,2.5vmin,12px)/1.4 -apple-system,BlinkMacSystemFont,"Segoe UI",Inter,sans-serif;letter-spacing:.34em;text-transform:uppercase;color:#b8ad99;opacity:0;text-align:center;padding:0 22px;animation:hi-fade .8s ease-out 1.95s forwards}
  .hi-dust{position:absolute;inset:0;pointer-events:none}
  .hi-dust b{position:absolute;bottom:-8px;width:var(--s);height:var(--s);border-radius:50%;background:#e5cf9f;opacity:0;box-shadow:0 0 8px 1px rgba(229,207,159,.7);animation:hi-up var(--d) ease-out var(--t) forwards}
  @keyframes hi-draw{to{stroke-dashoffset:0}}
  @keyframes hi-fade{to{opacity:1}}
  @keyframes hi-spin{to{transform:rotate(360deg)}}
  @keyframes hi-glow{0%{opacity:0;transform:scale(.7)}40%{opacity:1}100%{opacity:.8;transform:scale(1.05)}}
  @keyframes hi-rise{to{opacity:1;filter:blur(0);transform:none}}
  @keyframes hi-shine{to{background-position:0 0}}
  @keyframes hi-line{to{transform:scaleX(1)}}
  @keyframes hi-letter{to{opacity:1;transform:none;filter:blur(0)}}
  @keyframes hi-up{0%{opacity:0;transform:translate(0,0)}15%{opacity:.9}100%{opacity:0;transform:translate(var(--x),-72vh)}}
  @keyframes hi-out{to{opacity:0;transform:scale(1.045);filter:blur(6px);visibility:hidden}}
  @media (prefers-reduced-motion:reduce){
    .hi{animation:hi-out .5s ease 1.1s forwards}.hi::before,.hi-dust{display:none}
    .hi-ring .r1{animation:none;stroke-dashoffset:0}.hi-ring .r2{animation:none;opacity:1}.hi-ring .tick{animation:none;opacity:1}
    .hi-h,.hi-word span,.hi-tag{animation:none;opacity:1;filter:none;transform:none;background-position:0 0}
    .hi-flag i{animation:none;transform:none}}`;

  const root = document.createElement('div');
  root.className = 'hi';
  root.setAttribute('role', 'presentation');
  root.setAttribute('aria-hidden', 'true');

  const style = document.createElement('style');
  style.textContent = css;
  root.append(style);

  // Anneau : cercle principal qui se dessine, couronne pointillée qui tourne, repère doré en haut.
  const ns = 'http://www.w3.org/2000/svg';
  const stage = document.createElement('div');
  stage.className = 'hi-stage';
  const svg = document.createElementNS(ns, 'svg');
  svg.setAttribute('class', 'hi-ring');
  svg.setAttribute('viewBox', '0 0 200 200');
  const circle = (cls, r) => { const c = document.createElementNS(ns, 'circle'); c.setAttribute('class', cls); c.setAttribute('cx', 100); c.setAttribute('cy', 100); c.setAttribute('r', r); return c; };
  const tick = document.createElementNS(ns, 'path');
  tick.setAttribute('class', 'tick'); tick.setAttribute('d', 'M100 1.5V9');
  const main = circle('r1', 95); main.setAttribute('pathLength', '100'); // longueur normalisée : le tracé se termine toujours pile
  svg.append(circle('r2', 92), main, tick);
  const h = document.createElement('div');
  h.className = 'hi-h'; h.textContent = 'H';
  stage.append(svg, h);

  const flag = document.createElement('div');
  flag.className = 'hi-flag';
  flag.append(document.createElement('i'), document.createElement('i'), document.createElement('i'));

  const word = document.createElement('div');
  word.className = 'hi-word';
  [...WORD].forEach((ch, i) => { const s = document.createElement('span'); s.textContent = ch; s.style.animationDelay = (1.38 + i * 0.065).toFixed(3) + 's'; word.append(s); });

  const tag = document.createElement('div');
  tag.className = 'hi-tag';
  tag.textContent = 'Programme · Progression · Discipline';

  // Poussière dorée : quelques points qui montent et s'effacent.
  const dust = document.createElement('div');
  dust.className = 'hi-dust';
  if (!reduced) {
    for (let i = 0; i < 22; i++) {
      const b = document.createElement('b');
      b.style.left = (6 + Math.random() * 88).toFixed(1) + '%';
      b.style.setProperty('--s', (1.5 + Math.random() * 2.6).toFixed(1) + 'px');
      b.style.setProperty('--d', (1.6 + Math.random() * 1.4).toFixed(2) + 's');
      b.style.setProperty('--t', (0.6 + Math.random() * 1.7).toFixed(2) + 's');
      b.style.setProperty('--x', ((Math.random() - .5) * 60).toFixed(0) + 'px');
      dust.append(b);
    }
  }

  root.append(dust, stage, flag, word, tag);

  let done = false;
  const remove = () => { if (done) return; done = true; root.remove(); };
  const leave = () => { if (done || root.classList.contains('is-leaving')) return; root.classList.add('is-leaving'); setTimeout(remove, 560); };
  root.addEventListener('click', leave);
  root.addEventListener('touchstart', leave, { passive: true });
  root.addEventListener('animationend', e => { if (e.target === root && e.animationName === 'hi-out') remove(); });
  setTimeout(remove, reduced ? 2000 : 4700); // garde-fou : l'intro ne bloque jamais l'app

  const mount = () => document.documentElement.appendChild(root);
  mount();
})();
