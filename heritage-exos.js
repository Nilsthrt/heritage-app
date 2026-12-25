// Photos des exercices (free-exercise-db, domaine public : https://github.com/yuhonas/free-exercise-db).
(function () {
  const MAP = {"Développé incliné haltères (30°)": ["incline-dumbbell-press", 1], "Pec deck / Butterfly machine": ["butterfly", 1], "Écartés câble bas → haut": ["low-cable-crossover", 1], "Développé épaules haltères assis": ["seated-dumbbell-press", 1], "Élévations latérales câble unilatéral": ["standing-low-pulley-deltoid-raise", 0], "Pushdown câble barre droite": ["triceps-pushdown", 0], "Extension triceps overhead câble (corde)": ["cable-rope-overhead-triceps-extension", 0], "Tractions prise large (pronation)": ["pullups", 1], "Rowing barre pronation (penché)": ["bent-over-barbell-row", 1], "Rowing haltère unilatéral": ["one-arm-dumbbell-row", 1], "Face pull câble (corde, poulie haute)": ["face-pull", 1], "Curl haltères incliné (45°)": ["incline-dumbbell-curl", 1], "Curl marteau câble (corde)": ["cable-hammer-curls-rope-attachment", 1], "Crunch poulie haute (corde à genoux)": ["cable-crunch", 0], "Squat barre haut": ["barbell-squat", 1], "Presse à cuisses (pieds centre)": ["leg-press", 0], "Leg extension machine": ["leg-extensions", 1], "Leg curl allongé (machine)": ["lying-leg-curls", 1], "Relevés de jambes en suspension": ["hanging-leg-raise", 1], "Développé militaire haltères assis": ["seated-dumbbell-press", 1], "Développé incliné barre (45°)": ["barbell-incline-bench-press-medium-grip", 0], "Tirage vertical poulie prise neutre": ["v-bar-pulldown", 0], "Rowing machine chest supported": ["lying-t-bar-row", 0], "Élévations latérales haltères (assis)": ["seated-side-lateral-raise", 1], "Élévations latérales câble (penché 30°)": ["standing-low-pulley-deltoid-raise", 0], "Curl EZ barre (prise large)": ["ez-bar-curl", 1], "Skull crushers EZ barre": ["ez-bar-skullcrusher", 0], "Soulevé de terre roumain (RDL)": ["romanian-deadlift", 0], "Hip thrust barre": ["barbell-hip-thrust", 1], "Bulgarian split squat haltères": ["split-squat-with-dumbbells", 1], "Leg curl assis (machine)": ["seated-leg-curl", 0], "Abduction câble debout": ["cable-hip-adduction", 0], "Gainage dynamique (planche)": ["plank", 1]};
  const src = (slug, i) => './ex/' + slug + '-' + i + '.jpg';
  function open(name) {
    const [slug] = MAP[name];
    const box = document.createElement('div');
    box.className = 'exo-view'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', name);
    const h = document.createElement('h3'); h.textContent = name; box.append(h);
    [0, 1].forEach(i => { const img = document.createElement('img'); img.src = src(slug, i); img.alt = name + ', position ' + (i + 1); box.append(img); });
    const close = document.createElement('button'); close.type = 'button'; close.textContent = 'FERMER'; box.append(close);
    box.onclick = () => box.remove();
    document.body.append(box);
  }
  document.addEventListener('click', e => { if (e.target.closest('.nav-item')) document.querySelector('.exo-view')?.remove(); });
  window.heritageExos = {
    decorate(row, name) {
      if (!MAP[name]) return;
      const [slug] = MAP[name];
      const img = document.createElement('img'); img.className = 'exo-thumb'; img.src = './ex/' + slug + '-t.jpg'; img.alt = '';
      row.prepend(img); row.onclick = () => open(name);
    }
  };
})();
