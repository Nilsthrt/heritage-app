// Lecture d'une séance venue d'ailleurs : texte (Claude, notes), tableau, CSV ou JSON.
(function () {
  const clamp = (n, a, b) => Math.max(a, Math.min(b, n));
  const clean = s => String(s ?? '').replace(/[*_`#]/g, '').replace(/\s+/g, ' ').trim();
  const REPS = /^\d+(\s*(-|–|à)\s*\d+)?(\s*\+\s*[\w]+)*(\s*(reps?|répétitions?|s|sec))?$/i;
  function seconds(text) {
    const m = String(text || '').match(/(\d+(?:[.,]\d+)?)\s*(minutes?|min|mn|m|’|'|secondes?|sec|s|")?\s*(\d{1,2})?/i);
    if (!m) return 0;
    const n = parseFloat(m[1].replace(',', '.')), unit = (m[2] || '').toLowerCase();
    if (/^(min|mn|m$|’|')/.test(unit)) return Math.round(n * 60) + Number(m[3] || 0);
    return Math.round(unit || n > 10 ? n : n * 60);
  }
  function exercise(name, sets, reps, rest, tempo, note) {
    name = clean(name).replace(/\s*[:\-–—,]+$/, '').slice(0, 80);
    if (!name) return null;
    name = name[0].toUpperCase() + name.slice(1);
    return { name, sets: clamp(parseInt(sets, 10) || 3, 1, 12), reps: clean(reps).replace(/\s*(reps?|répétitions?)$/i, '') || '8-12',
      rest: clamp(seconds(rest) || 120, 15, 600), tempo: clean(tempo).slice(0, 20), note: clean(note).slice(0, 120) };
  }
  function fromLine(raw) {
    let line = raw.trim().replace(/^([-*•·]|\d{1,2}[.)])\s+/, '');
    const delim = ['|', ';', '\t'].find(d => line.includes(d)) || (/^[^,]+,\s*\d+\s*,/.test(line) ? ',' : '');
    const cells = delim ? line.split(delim).map(clean).filter((c, i, all) => c || (i && i < all.length - 1)) : [];
    // Tableau ou CSV : nom, séries, répétitions, repos, tempo, note.
    if (cells.length >= 3 && /^\d{1,2}$/.test(cells[1]) && REPS.test(cells[2])) return exercise(cells[0], cells[1], cells[2], cells[3], cells[4], cells[5]);
    line = clean(line);
    const m = line.match(/(\d{1,2})\s*(?:séries?\s*(?:de|x|×)|[x×])\s*(\d+(?:\s*(?:-|–|à)\s*\d+)?(?:\s*\+\s*\w+)*)(\s*reps?\b|\s*répétitions?)?/i);
    if (!m) return null;
    const before = line.slice(0, m.index).replace(/[|:;(\-–—]\s*$/, ''), after = line.slice(m.index + m[0].length);
    const tempo = after.match(/tempo\s*:?\s*([\dX](?:\s*-\s*[\dX]){2,3})/i);
    const rest = after.match(/(?:repos|récup\w*|rest)\s*:?\s*([\d.,]+\s*(?:minutes?|min|mn|secondes?|sec|s|’|')?\s*\d{0,2})/i)
      || after.match(/(\d+(?:[.,]\d+)?\s*(?:minutes?|min|mn|secondes?|sec|s)\b\s*\d{0,2})/i);
    let note = after;
    [tempo, rest].forEach(x => { if (x) note = note.replace(x[0], ''); });
    note = note.replace(/^[\s|;,.:()·\-–—]+|[\s|;,.:()·\-–—]+$/g, '');
    // « 4x8 Squat » : le nom suit les chiffres.
    if (!before.trim()) return exercise(note, m[1], m[2], rest?.[1], tempo?.[1], '');
    return exercise(before, m[1], m[2], rest?.[1], tempo?.[1], note);
  }
  window.heritageParseSession = function (text) {
    const source = String(text || '').replace(/^\s*```\w*|```\s*$/g, '').trim();
    try {
      const d = JSON.parse(source), list = Array.isArray(d) ? d : d.exercises || d.exercices;
      if (Array.isArray(list)) return { name: clean(d.name || d.nom || d.titre),
        exercises: list.map(e => exercise(e.name || e.nom || e.exercice, e.sets ?? e.series ?? e['séries'], e.reps ?? e.repetitions ?? e['répétitions'], String(e.rest ?? e.repos ?? ''), e.tempo, e.note)).filter(Boolean).slice(0, 30), ignored: 0 };
    } catch (e) {}
    const result = { name: '', exercises: [], ignored: 0 };
    source.split(/\r?\n/).forEach(raw => {
      const line = raw.trim();
      if (!line || /^[|\-:\s=]+$/.test(line)) return;
      const title = clean(line).match(/^(?:titre|séance|seance|nom)\s*:\s*(.+)$/i);
      if (title) { result.name = title[1]; return; }
      const ex = fromLine(line);
      if (ex) { if (result.exercises.length < 30) result.exercises.push(ex); }
      else if (!result.exercises.length && !result.name && /^#/.test(line)) result.name = clean(line);
      else if (/\d/.test(line)) result.ignored++;
    });
    return result;
  };
  window.HERITAGE_IMPORT_PROMPT = 'Écris-moi une séance de musculation au format exact ci-dessous, sans autre texte.\nTitre: nom de la séance\nNom de l’exercice | séries | répétitions | repos en secondes | tempo | note\nExemple :\nDéveloppé couché barre | 4 | 6-8 | 180 | 3-0-1 | \nMa demande : ';
})();
