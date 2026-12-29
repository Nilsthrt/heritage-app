// Pictogrammes des exercices : profil (vers la droite) ou face, flèche bleue = trajet de la charge.
(function () {
  const stroke = (d, color, w, extra = '') => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"${extra}/>`;
  const T = d => stroke(d, '#f4f7fb', 7.5);            // buste
  const L = d => stroke(d, '#f4f7fb', 4.4);            // membre au premier plan
  const F = d => stroke(d, '#7189b0', 4.2);            // membre au second plan
  const E = (d, w = 2.4) => stroke(d, '#4f6c99', w);   // matériel
  const C = d => stroke(d, '#8ea6cc', 1.1);            // câble
  const H = (x, y) => `<circle cx="${x}" cy="${y}" r="5.2" fill="#f4f7fb"/>`;
  const disc = (x, y, r) => `<circle cx="${x}" cy="${y}" r="${r}" fill="none" stroke="#b9c8e0" stroke-width="2.6"/><circle cx="${x}" cy="${y}" r="1.8" fill="#b9c8e0"/>`;
  const db = (x, y) => stroke(`M${x - 5} ${y}H${x + 5}`, '#b9c8e0', 2) + stroke(`M${x - 6} ${y - 3}V${y + 3}M${x + 6} ${y - 3}V${y + 3}`, '#b9c8e0', 3.4);
  const roll = (x, y) => `<circle cx="${x}" cy="${y}" r="3.6" fill="#4f6c99"/>`;
  // Flèche droite ou courbe ; la pointe suit la tangente d'arrivée. both = aller-retour.
  function A(x1, y1, x2, y2, cx, cy, both) {
    const head = (x, y, fx, fy) => { const a = Math.atan2(y - fy, x - fx), p = d => `${(x - 5 * Math.cos(a + d)).toFixed(1)} ${(y - 5 * Math.sin(a + d)).toFixed(1)}`; return stroke(`M${p(.6)}L${x} ${y}L${p(-.6)}`, '#4ea2ff', 2.3); };
    const curve = cx !== undefined && cx !== null;
    return stroke(curve ? `M${x1} ${y1}Q${cx} ${cy} ${x2} ${y2}` : `M${x1} ${y1}L${x2} ${y2}`, '#4ea2ff', 2.3)
      + head(x2, y2, curve ? cx : x1, curve ? cy : y1) + (both ? head(x1, y1, x2, y2) : '');
  }
  const ANGLE = (x, y, t) => `<text x="${x}" y="${y}" fill="#4ea2ff" font-size="8.5" font-weight="800" font-family="system-ui,sans-serif">${t}</text>`;
  const floor = E('M6 61.5H90', 1);
  const post = x => E(`M${x} 4V60`, 3);

  // Briques communes
  const seatFront = E('M36 46H60M48 46V60', 3);
  const legsFront = L('M44 42L37 47V59') + L('M52 42L59 47V59');
  const standFront = L('M46 39L40 59') + L('M50 39L56 59');
  const seatSide = E('M22 16L25 42H48M30 42V60M44 42V60', 3);
  const inclineBench = (deg) => deg === 30
    ? E('M16 34L49 53H62M34 45V60M58 53V60', 3) + stroke('M49 53H36', '#4ea2ff', 1, ' stroke-dasharray="2 2"') + ANGLE(18, 56, '30°')
    : E('M20 27L48 55H62M32 39V60M58 55V60', 3) + stroke('M48 55H34', '#4ea2ff', 1, ' stroke-dasharray="2 2"') + ANGLE(17, 56, '45°');

  const shoulderPress = seatFront + E('M48 26V46', 9) + legsFront + T('M48 30V42') + H(48, 19)
    + L('M45 29L33 31V17') + L('M51 29L63 31V17') + db(33, 15) + db(63, 15) + A(20, 30, 20, 9) + A(76, 30, 76, 9);

  const P = {
    'Développé incliné haltères (30°)': inclineBench(30) + H(22, 25) + T('M30 33L49 44') + L('M49 44L65 40L69 59H74') + L('M32 33L32 13') + disc(32, 11, 5) + A(45, 31, 45, 8),
    'Pec deck / Butterfly machine': E('M22 16V40M74 16V40', 3.4) + E('M22 14H74', 1.6) + seatFront + legsFront + T('M48 26V42') + H(48, 15)
      + L('M45 26L34 31L24 27') + L('M51 26L62 31L72 27') + A(24, 17, 40, 19, 33, 9) + A(72, 17, 56, 19, 63, 9),
    'Écartés câble hauteur d\'épaules': post(8) + post(88) + floor + standFront + T('M48 23V39') + H(48, 12)
      + C('M9 26L33 34M87 26L63 34') + L('M45 24L38 30L33 34') + L('M51 24L58 30L63 34') + A(22, 42, 38, 40, 30, 44) + A(74, 42, 58, 40, 66, 44),
    'Adduction machine': floor + E('M34 46H62M48 46V60', 3) + E('M25 40V55M71 40V55', 4.5) + T('M48 25V43') + H(48, 15)
      + L('M45 27L40 38') + L('M51 27L56 38') + L('M45 43L31 49V59') + L('M51 43L65 49V59') + A(14, 48, 22, 48) + A(82, 48, 74, 48),
    'Écartés câble bas → haut': post(8) + post(88) + standFront + T('M48 23V39') + H(48, 12)
      + C('M9 56L34 37M87 56L62 37') + L('M45 23L36 32L34 37') + L('M51 23L60 32L62 37') + A(25, 37, 42, 18, 26, 20) + A(71, 37, 54, 18, 70, 20),
    'Développé épaules haltères assis': shoulderPress,
    'Développé militaire haltères assis': shoulderPress,
    'Élévations latérales câble unilatéral': post(86) + floor + standFront + T('M48 23V39') + H(48, 12)
      + L('M51 23L61 31L52 38') + C('M85 56L22 24') + L('M45 23L33 25L22 24') + roll(21, 24) + A(27, 47, 14, 30, 13, 45),
    'Pushdown câble barre droite': post(80) + floor + C('M79 7L55 43') + E('M70 7H80', 3) + F('M40 40L34 59H39') + L('M40 40L43 59H48') + T('M43 25L40 39') + H(45, 15)
      + L('M43 25L43 37L54 44') + disc(55, 44, 3) + A(60, 33, 60, 52, 68, 43),
    'Extension triceps overhead câble (corde)': post(10) + floor + E('M10 9H18', 3) + C('M17 10L66 13') + F('M38 42L27 59H32') + L('M38 42L50 59H55') + T('M44 29L38 41') + H(48, 23)
      + L('M44 28L50 13L66 13') + roll(67, 13) + A(36, 7, 68, 6, 52, -2),
    'Tractions prise large (pronation)': E('M14 8H82', 3.4) + E('M14 8V60M82 8V60', 1.6) + T('M48 25V39') + H(48, 14)
      + L('M45 25L31 25L28 8') + L('M51 25L65 25L68 8') + L('M46 41L43 50L48 58') + L('M50 41L53 50L49 55') + A(88, 40, 88, 16),
    'Rowing barre pronation (penché)': floor + disc(49, 40, 9) + F('M36 34L40 47L33 59') + L('M36 34L46 46L42 59H48') + T('M38 33L57 25') + H(66, 20)
      + L('M57 26L43 23L49 39') + A(68, 50, 68, 31),
    'Rowing haltère unilatéral': floor + E('M44 42H86M50 42V60M80 42V60', 3) + F('M38 30L50 41H36') + T('M37 30L60 28') + H(70, 25) + F('M60 29L68 40')
      + L('M37 31L28 45L30 59H35') + L('M57 29L44 21L50 38') + db(50, 41) + A(62, 58, 62, 46),
    'Face pull câble (corde, poulie haute)': post(86) + floor + E('M76 13H86', 3) + C('M77 14L48 20') + F('M35 41L27 59H31') + L('M35 41L43 59H48') + T('M35 26V40') + H(34, 13)
      + L('M35 27L21 24L45 21') + roll(48, 20) + A(72, 27, 50, 27),
    'Curl haltères incliné (45°)': inclineBench(45) + H(27, 19) + T('M33 28L48 43') + L('M48 43L66 41L70 59H75') + L('M35 29L35 45L47 39') + disc(49, 38, 4.6) + A(37, 56, 56, 39, 56, 56),
    'Curl marteau câble (corde)': post(80) + floor + C('M79 56L53 31') + F('M40 40L34 59H39') + L('M40 40L43 59H48') + T('M42 24L40 39') + H(43, 14)
      + L('M42 24L42 38L52 31') + roll(53, 30) + A(56, 47, 62, 27, 70, 39),
    'Crunch poulie haute (corde à genoux)': post(82) + floor + E('M72 5H82', 3) + C('M73 6L66 40') + L('M27 58H44L37 40') + T('M38 39Q45 27 57 38') + H(62, 46)
      + L('M55 38L58 52L66 41') + A(52, 16, 74, 38, 72, 18),
    'Squat barre haut': floor + disc(39, 22, 10) + F('M33 38L50 46L42 59') + L('M33 38L54 43L48 59H54') + T('M43 24L33 37') + H(50, 14)
      + L('M43 24L48 33L40 24') + A(72, 16, 72, 48, null, null, true),
    'Presse à cuisses (pieds centre)': floor + E('M10 33L27 56H36', 4) + E('M38 58L86 12', 1.8) + E('M52 24L65 40', 4) + disc(72, 30, 7) + H(15, 26) + T('M19 35L30 50')
      + L('M30 51L39 33L56 34') + L('M22 40L32 46') + A(68, 50, 86, 33, null, null, true),
    'Leg extension machine': floor + seatSide + H(31, 13) + T('M29 23L31 36') + F('M31 39H52L54 56') + L('M31 38H53L73 31') + roll(72, 37) + L('M30 25L38 37') + A(62, 57, 82, 34, 82, 53),
    'Leg curl allongé (machine)': floor + E('M14 42H68M24 42V60M58 42V60', 3) + H(14, 31) + T('M21 36L43 36') + L('M44 36H64L58 19') + L('M22 37L26 48H16') + roll(63, 18) + A(80, 34, 67, 10, 82, 14),
    'Leg curl assis (machine)': floor + seatSide + E('M46 31H56', 4) + H(31, 13) + T('M29 23L31 36') + stroke('M54 38L73 33', '#7189b0', 3, ' stroke-dasharray="3 4"') + L('M31 38H53L46 56') + roll(52, 57) + L('M30 25L40 33') + A(76, 39, 58, 57, 74, 55),
    'Relevés de jambes en suspension': E('M26 6H66', 3.4) + E('M26 6V60', 1.6) + H(52, 18) + T('M44 24V39') + L('M45 23L44 6') + F('M44 40L67 45') + L('M44 40L70 39') + A(62, 59, 79, 43, 79, 58),
    'Développé incliné barre (45°)': inclineBench(45) + H(26, 20) + T('M33 28L48 43') + L('M48 43L66 41L70 59H75') + L('M35 29L35 13') + disc(35, 11, 8) + A(50, 29, 50, 7),
    'Tirage vertical poulie prise neutre': floor + E('M26 46H48M34 46V60', 3) + E('M50 38H60M56 38V60', 3) + E('M58 4H76V60', 2) + C('M58 5L48 30') + H(37, 18) + T('M37 28L40 42')
      + L('M40 44H55V58H60') + L('M38 29L31 41L47 31') + E('M44 30H52', 3) + A(68, 12, 68, 34),
    'Rowing machine chest supported': floor + E('M42 46L62 27', 5) + E('M52 37V60', 3) + E('M84 60L57 41', 2.4) + disc(74, 53, 6) + H(60, 17) + T('M35 40L52 25')
      + L('M35 41L30 50L24 59H29') + L('M51 26L37 27L56 40') + roll(57, 41) + A(78, 38, 70, 19),
    'Élévations latérales haltères (assis)': seatFront + legsFront + T('M48 29V42') + H(48, 18) + L('M45 29L33 31L21 29') + L('M51 29L63 31L75 29')
      + disc(19, 29, 4.6) + disc(77, 29, 4.6) + A(24, 53, 12, 36, 11, 50) + A(72, 53, 84, 36, 85, 50),
    'Élévations latérales câble (penché 30°)': post(84) + floor + stroke('M64 59V14', '#4ea2ff', 1, ' stroke-dasharray="2 2.5"') + ANGLE(65, 16, '30°') + C('M83 56L21 33')
      + L('M54 42L64 59') + F('M52 42L57 59') + T('M44 26L53 40') + H(38, 17) + L('M45 24L65 27L83 26') + L('M43 25L32 31L21 33') + roll(20, 33) + A(23, 53, 10, 39, 9, 52),
    'Curl EZ barre (prise large)': floor + standFront + T('M48 23V39') + H(48, 12) + L('M44 23L36 37L30 27') + L('M52 23L60 37L66 27')
      + stroke('M20 27H38L43 30L48 26L53 30L58 27H76', '#b9c8e0', 2) + E('M20 22V32M76 22V32', 4) + A(84, 46, 84, 22),
    'Extension triceps unilatérale poulie': post(80) + floor + E('M70 7H80', 3) + C('M79 7L47 51') + F('M40 40L34 59H39') + L('M40 40L43 59H48') + T('M43 25L40 39') + H(45, 15)
      + L('M43 25L43 37L47 51') + roll(47, 51) + A(60, 28, 60, 52, 68, 42),
    'Curl pupitre (pupitre ou concentré)': floor + E('M14 43H36M22 43V60', 3) + E('M42 28L64 48', 5) + E('M52 44V60', 3) + H(28, 12) + T('M28 22L31 40') + F('M31 42H47L49 59H54') + L('M31 41H49L51 59H56')
      + L('M30 25L56 38') + L('M56 38L66 21') + disc(68, 19, 4.6) + A(72, 44, 78, 23, 80, 37),
    'Skull crushers EZ barre': floor + E('M14 46H64M22 46V60M56 46V60', 3) + H(19, 36) + T('M26 40L46 41') + L('M46 41L62 33L70 59H75') + L('M29 39L29 20L13 29') + disc(12, 29, 6) + A(9, 17, 30, 8, 14, 4),
    'Soulevé de terre roumain (RDL)': floor + F('M34 33L35 46L30 59') + L('M34 33L40 46L38 59H44') + T('M36 32L57 27') + H(66, 23) + L('M57 28L54 46') + disc(54, 48, 9) + A(72, 52, 72, 30),
    'Hip thrust barre': floor + E('M10 39H26M13 39V60M23 39V60', 3.4) + H(18, 28) + T('M25 35H46') + L('M47 36L64 34V59H70') + L('M27 35L43 31') + disc(47, 33, 10) + A(47, 19, 47, 3),
    'Bulgarian split squat haltères': floor + E('M8 46H28M11 46V60M25 46V60', 3.4) + F('M43 33L36 52L22 44') + L('M45 32L61 42L58 59H65') + T('M46 18L44 31') + H(49, 9)
      + L('M46 19L47 36') + db(47, 39) + A(76, 16, 76, 48, null, null, true),
    'Abduction câble debout': post(84) + floor + C('M83 56L27 53') + L('M51 40L55 59H60') + L('M47 40L27 53') + roll(27, 53) + T('M50 23V39') + H(50, 12) + L('M53 23L68 30L83 29')
      + L('M47 23L40 31L47 37') + A(34, 62, 15, 47, 17, 61),
    'Gainage dynamique (planche)': floor + stroke('M14 52L82 29', '#4ea2ff', 1, ' stroke-dasharray="3 3"') + H(75, 33) + T('M64 40L41 47') + L('M41 47L17 57V60') + L('M64 41V58H77') + ANGLE(28, 30, 'ALIGNÉ')
  };

  Object.assign(P, {
    'machine inclinée': floor + E('M22 20L40 46H56M38 46V60', 3) + E('M70 60V14', 3) + H(25, 17) + T('M30 27L44 44') + L('M44 44L61 44L62 59H68') + L('M31 29L42 38L56 24') + C('M70 46L56 24') + disc(70, 46, 5) + A(52, 20, 66, 10),
    'hack squat': floor + E('M20 14L58 56', 3.4) + E('M50 59L82 47', 4) + H(27, 12) + T('M31 21L46 37') + L('M46 37L66 36L68 52') + L('M32 22L39 17') + disc(22, 24, 5) + A(72, 12, 86, 34, null, null, true),
    'oiseau machine': E('M48 6V60', 2) + seatFront + legsFront + T('M48 26V42') + H(48, 15) + L('M45 26L32 27L20 28') + L('M51 26L64 27L76 28') + A(40, 14, 16, 18, 26, 8) + A(56, 14, 80, 18, 70, 8),
    'pull-over': post(84) + floor + C('M84 7L55 14') + F('M40 40L34 59H39') + L('M40 40L43 59H48') + T('M45 25L40 39') + H(42, 14) + L('M46 26L57 15') + roll(58, 14) + A(68, 17, 57, 46, 74, 36),
    'tirage horizontal': floor + post(86) + E('M24 50H52M32 50V60', 3) + C('M86 38L54 36') + T('M34 26L36 46') + H(33, 16) + L('M36 47L56 40L68 56') + L('M35 29L27 38L52 36') + A(74, 27, 56, 27),
    'écartés haltères': inclineBench(30) + H(22, 25) + T('M30 33L49 44') + L('M49 44L65 40L69 59H74') + L('M32 33L22 22L20 14') + L('M33 33L43 22L45 14') + db(20, 12) + db(45, 12) + A(16, 24, 30, 6, 14, 8) + A(50, 24, 36, 6, 52, 8),
    'haltère': floor + db(48, 32) + stroke('M36 32H60', '#f4f7fb', 3) + disc(32, 32, 8) + disc(64, 32, 8)
  });
  // Toutes les variantes d'un même mouvement partagent son dessin.
  const RULES = [[/bras independants/, 'machine inclinée'], [/buste penche/, 'Rowing barre pronation (penché)'], [/ecarte debout/, 'Écartés câble hauteur d\'épaules'], [/ecarte.*machine/, 'Pec deck / Butterfly machine'], [/tirage horizontal assis/, 'Rowing machine chest supported'], [/oiseau|reverse/, 'oiseau machine'], [/pec deck|butterfly/, 'Pec deck / Butterfly machine'], [/pull.?over/, 'pull-over'], [/ecartes.*(haltere|inclin)/, 'écartés haltères'], [/ecartes.*bas/, 'Écartés câble bas → haut'], [/ecartes/, 'Écartés câble hauteur d\'épaules'], [/adduction/, 'Adduction machine'],
    [/convergent|chest press/, 'machine inclinée'], [/incline.*barre/, 'Développé incliné barre (45°)'], [/developpe (incline|couche)/, 'Développé incliné haltères (30°)'], [/developpe (militaire|epaule)|shoulder press/, 'Développé militaire haltères assis'],
    [/laterales.*(cable.*penche|penche)/, 'Élévations latérales câble (penché 30°)'], [/laterales.*cable/, 'Élévations latérales câble unilatéral'], [/laterales/, 'Élévations latérales haltères (assis)'],
    [/abduction/, 'Abduction câble debout'], [/bulgar|fente/, 'Bulgarian split squat haltères'], [/hack/, 'hack squat'], [/presse/, 'Presse à cuisses (pieds centre)'], [/squat/, 'Squat barre haut'],
    [/leg extension/, 'Leg extension machine'], [/leg curl allonge/, 'Leg curl allongé (machine)'], [/leg curl/, 'Leg curl assis (machine)'], [/souleve|rdl|deadlift/, 'Soulevé de terre roumain (RDL)'], [/hip.?thrust/, 'Hip thrust barre'],
    [/face pull/, 'Face pull câble (corde, poulie haute)'], [/traction|pull.?up/, 'Tractions prise large (pronation)'], [/tirage vertical|lat pulldown/, 'Tirage vertical poulie prise neutre'], [/tirage horizontal/, 'tirage horizontal'],
    [/rowing.*(chest|machine|support)/, 'Rowing machine chest supported'], [/rowing haltere/, 'Rowing haltère unilatéral'], [/rowing|tirage/, 'Rowing barre pronation (penché)'],
    [/push.?down|pushdown/, 'Pushdown câble barre droite'], [/skull|barre au front/, 'Skull crushers EZ barre'], [/triceps.*(unilat|poulie)/, 'Extension triceps unilatérale poulie'], [/triceps/, 'Extension triceps overhead câble (corde)'],
    [/curl.*(poulie|cable)/, 'Curl marteau câble (corde)'], [/marteau/, 'Curl marteau câble (corde)'], [/pupitre/, 'Curl pupitre (pupitre ou concentré)'], [/curl.*inclin/, 'Curl haltères incliné (45°)'], [/curl|biceps/, 'Curl EZ barre (prise large)'],
    [/crunch/, 'Crunch poulie haute (corde à genoux)'], [/releve/, 'Relevés de jambes en suspension'], [/gainage|planche/, 'Gainage dynamique (planche)']];
  const plain = s => String(s).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const find = name => P[name] ? name : (RULES.find(([re]) => re.test(plain(name))) || [0, 'haltère'])[1];
  const svg = name => `<svg viewBox="0 -4 96 68" aria-hidden="true">${P[find(name)]}</svg>`;
  function open(name) {
    const box = document.createElement('div');
    box.className = 'exo-view'; box.setAttribute('role', 'dialog'); box.setAttribute('aria-label', name);
    const h = document.createElement('h3'); h.textContent = name;
    const art = document.createElement('div'); art.className = 'exo-art'; art.innerHTML = svg(name);
    const close = document.createElement('button'); close.type = 'button'; close.textContent = 'FERMER';
    box.append(h, art, close); box.onclick = () => box.remove(); document.body.append(box);
  }
  document.addEventListener('click', e => { if (e.target.closest('.nav-item')) document.querySelector('.exo-view')?.remove(); });
  window.heritageExos = {
    names: Object.keys(P), svg,
    decorate(row, name) {
      const thumb = document.createElement('span'); thumb.className = 'exo-thumb'; thumb.innerHTML = svg(name);
      row.prepend(thumb); row.onclick = () => open(name);
    }
  };
})();
