// Propose d'actualiser quand une version plus récente est en ligne (utile quand l'app reste ouverte en fond).
(() => {
  const loaded = Date.parse(document.lastModified);
  let button = null, last = 0;
  function show() {
    if (button) return;
    button = document.createElement('button'); button.type = 'button'; button.id = 'appUpdate';
    button.textContent = 'Nouvelle version · Actualiser';
    button.addEventListener('click', async () => {
      button.disabled = true; button.textContent = 'Mise à jour…';
      try { await (await navigator.serviceWorker?.getRegistration())?.update(); } catch (e) {}
      location.reload();
    });
    document.body.append(button);
  }
  async function check() {
    if (button || document.visibilityState !== 'visible' || Date.now() - last < 30000) return;
    last = Date.now();
    try {
      // Requête HEAD : elle ne passe jamais par le cache de l'application.
      const answer = await fetch('./index.html?maj=' + last, { method: 'HEAD', cache: 'no-store' });
      const online = Date.parse(answer.headers.get('last-modified'));
      if (answer.ok && online - loaded > 5000) show();
    } catch (e) { /* hors ligne : on réessaiera */ }
  }
  document.addEventListener('visibilitychange', check);
  window.addEventListener('online', check);
  setTimeout(check, 4000);
  setInterval(check, 600000);
})();
