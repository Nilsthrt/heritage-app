// Confort en séance : carillon de fin de repos et écran maintenu allumé, réglables dans Réglages.
(function () {
  const KEY = 'heritage-prefs-v1';
  let prefs = { sound: true, awake: true, volume: 40 };
  try { Object.assign(prefs, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) {}
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(prefs)); } catch (e) {} };

  // iOS n'autorise le son qu'après un geste : on prépare le contexte audio au premier toucher.
  let ctx = null;
  function unlock() {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx || !prefs.sound) return;
    try {
      if (navigator.audioSession) navigator.audioSession.type = 'transient'; // ne coupe pas la musique
      ctx = ctx || new Ctx();
      if (ctx.state !== 'running') ctx.resume();
    } catch (e) {}
  }
  ['touchend', 'click'].forEach(t => document.addEventListener(t, unlock, { capture: true, passive: true }));
  // Sons synthétisés. Bambou : note boisée (partiels d'un tube frappé) + petit claquement sec.
  // Volume réglable : 40 correspond au niveau d'origine, 100 à deux fois et demie plus fort.
  let bus = null;
  function out(c) {
    if (!bus || bus.context !== c) { bus = c.createGain(); const limit = c.createDynamicsCompressor(); bus.connect(limit).connect(c.destination); }
    bus.gain.value = Math.max(10, Math.min(100, Number(prefs.volume) || 40)) / 40;
    return bus;
  }
  function bamboo(c, at, freq, vol) {
    const t = c.currentTime + 0.02 + at;
    [[1, 1, .32], [2.76, .38, .09], [5.4, .14, .04]].forEach(([ratio, level, len]) => {
      const o = c.createOscillator(), g = c.createGain();
      o.type = 'sine'; o.frequency.setValueAtTime(freq * ratio * 1.03, t); o.frequency.exponentialRampToValueAtTime(freq * ratio, t + .03);
      g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(vol * level, t + .004); g.gain.exponentialRampToValueAtTime(.0001, t + len);
      o.connect(g).connect(out(c)); o.start(t); o.stop(t + len + .05);
    });
    const n = c.createBuffer(1, Math.ceil(c.sampleRate * .02), c.sampleRate), d = n.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 3;
    const src = c.createBufferSource(), band = c.createBiquadFilter(), g = c.createGain();
    src.buffer = n; band.type = 'bandpass'; band.frequency.value = freq * 3; band.Q.value = 1.5; g.gain.value = vol * .5;
    src.connect(band).connect(g).connect(out(c)); src.start(t);
  }
  const SOUNDS = {
    bambou: ['Bambou', c => bamboo(c, 0, 587, .34)],
    double: ['Double bambou', c => { bamboo(c, 0, 587, .3); bamboo(c, .17, 784, .34); }],
    creux: ['Bambou creux', c => { bamboo(c, 0, 294, .4); bamboo(c, .26, 294, .4); }],
    cascade: ['Cascade de bambous', c => [523, 659, 784, 988].forEach((f, i) => bamboo(c, i * .11, f, .28))],
    fontaine: ['Fontaine zen', c => { bamboo(c, 0, 392, .4); bamboo(c, .42, 880, .16); bamboo(c, .55, 1175, .12); }],
    carillon: ['Carillon doux', c => [[659.25, 0], [880, .22]].forEach(([freq, at]) => {
      const o = c.createOscillator(), g = c.createGain(), t = c.currentTime + at;
      o.type = 'sine'; o.frequency.value = freq;
      g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.22, t + .03); g.gain.exponentialRampToValueAtTime(.0001, t + 1.1);
      o.connect(g).connect(out(c)); o.start(t); o.stop(t + 1.2);
    })]
  };
  if (!SOUNDS[prefs.tone]) prefs.tone = 'bambou';
  function chime() { if (prefs.sound && ctx) SOUNDS[prefs.tone][1](ctx); }

  // Choix du son : toucher un son le fait entendre et le retient.
  function chooser(done) {
    const view = document.createElement('div'); view.className = 'sound-view'; view.setAttribute('role', 'dialog'); view.setAttribute('aria-label', 'Son de fin de repos');
    const title = document.createElement('h3'); title.textContent = 'Son de fin de repos'; view.append(title);
    Object.entries(SOUNDS).forEach(([id, [name, play]]) => {
      const b = document.createElement('button'); b.type = 'button'; b.textContent = name; b.dataset.tone = id;
      b.className = id === prefs.tone ? 'is-on' : '';
      b.onclick = () => {
        prefs.tone = id; save(); view.querySelectorAll('[data-tone]').forEach(x => x.classList.toggle('is-on', x === b));
        const keep = prefs.sound; prefs.sound = true; unlock(); prefs.sound = keep; if (ctx) play(ctx); done();
      };
      view.append(b);
    });
    const close = document.createElement('button'); close.type = 'button'; close.className = 'sound-close'; close.textContent = 'TERMINÉ'; close.onclick = () => view.remove();
    view.append(close); document.body.append(view);
  }
  document.addEventListener('click', e => { if (e.target.closest('.nav-item')) document.querySelector('.sound-view')?.remove(); });
  window.heritageSounds = SOUNDS;

  // Écran allumé seulement pendant une séance affichée.
  let lock = null, asking = false;
  const inSession = () => prefs.awake && document.body.dataset.view === 'training' && document.body.classList.contains('session-selected') && document.visibilityState === 'visible';
  async function syncLock() {
    if (!navigator.wakeLock || asking) return;
    if (inSession() && !lock) {
      asking = true;
      try { lock = await navigator.wakeLock.request('screen'); lock.addEventListener('release', () => { lock = null; }); } catch (e) {}
      asking = false;
      if (lock && !inSession()) syncLock();
    } else if (!inSession() && lock) { const l = lock; lock = null; l.release().catch(() => {}); }
  }
  new MutationObserver(syncLock).observe(document.body, { attributes: true, attributeFilter: ['class', 'data-view'] });
  document.addEventListener('visibilitychange', syncLock);
  document.addEventListener('click', syncLock);

  const box = document.createElement('div');
  box.className = 'comfort';
  [['sound', 'Son de fin de repos'], ['awake', 'Écran allumé en séance']].forEach(([key, text]) => {
    const row = document.createElement('label'), span = document.createElement('span'), input = document.createElement('input');
    span.textContent = text; input.type = 'checkbox'; input.checked = prefs[key]; input.dataset.pref = key;
    input.onchange = () => { prefs[key] = input.checked; save(); if (key === 'sound' && input.checked) { unlock(); chime(); } syncLock(); };
    row.append(span, input); box.append(row);
  });
  const pick = document.createElement('button');
  pick.type = 'button'; pick.className = 'comfort-tone';
  const label = () => { pick.innerHTML = '<span>Choix du son</span><strong></strong>'; pick.querySelector('strong').textContent = SOUNDS[prefs.tone][0] + ' ›'; };
  label(); pick.onclick = () => chooser(label);
  box.children[0].after(pick);
  const level = document.createElement('label'); level.className = 'comfort-volume';
  const text = document.createElement('span'), slider = document.createElement('input');
  text.textContent = 'Volume de la sonnerie'; slider.type = 'range'; slider.min = '10'; slider.max = '100'; slider.step = '5'; slider.value = prefs.volume; slider.setAttribute('aria-label', 'Volume de la sonnerie');
  slider.oninput = () => { prefs.volume = Number(slider.value); save(); };
  // Au relâchement, on fait entendre le niveau choisi (même si le son est coupé).
  slider.onchange = () => { const keep = prefs.sound; prefs.sound = true; unlock(); chime(); prefs.sound = keep; };
  level.append(text, slider); pick.after(level);
  const panel = document.getElementById('profilePanel');
  panel?.querySelector('.backup-box')?.before(box);

  window.heritageComfort = { chime };
})();
