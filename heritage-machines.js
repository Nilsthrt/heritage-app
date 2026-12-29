/* HÉRITAGE — photos de machines (salle Corona Gym), visibles depuis la note de l'exercice. */
(() => {
  const plain = s => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
  const PHOTOS = {
    'ecarte a la machine : bras qui s\'ouvrent et se referment': { src: './photos/machine-ecarte.jpg', caption: 'Machine aux gros bras noirs, près du mur « PUSH »' },
    'tirage horizontal assis (rowing)': { src: './photos/machine-rowing-assis.jpg', caption: 'Rowing assis à plaques : siège, pieds sur les plateaux' }
  };
  window.heritageMachines = { photoFor: name => PHOTOS[plain(name)] || null };
})();
