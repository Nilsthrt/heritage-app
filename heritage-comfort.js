// Confort en séance : carillon de fin de repos et écran maintenu allumé, réglables dans Réglages.
(function () {
  const KEY = 'heritage-prefs-v1';
  let prefs = { sound: true, awake: true };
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
  // Deux notes claires et douces (mi puis la), attaque progressive et longue résonance.
  function chime() {
    if (!prefs.sound || !ctx) return;
    [[659.25, 0], [880, 0.22]].forEach(([freq, at]) => {
      const o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime + at;
      o.type = 'sine'; o.frequency.value = freq;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.22, t + 0.03);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 1.1);
      o.connect(g).connect(ctx.destination); o.start(t); o.stop(t + 1.2);
    });
  }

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
  const panel = document.getElementById('profilePanel');
  panel?.querySelector('.backup-box')?.before(box);

  window.heritageComfort = { chime };
})();
