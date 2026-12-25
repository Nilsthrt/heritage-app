/* HÉRITAGE — lecture d'une course exportée (.fit, .tcx, .gpx ou .zip de Garmin Connect). Tout reste sur le téléphone. */
(() => {
  const local = ms => { const d = new Date(ms); return new Date(ms - d.getTimezoneOffset() * 60000).toISOString().slice(0, 10); };
  const hms = s => { s = Math.round(s); const p = n => String(n).padStart(2, '0'); return p(Math.floor(s / 3600)) + ':' + p(Math.floor(s / 60) % 60) + ':' + p(s % 60); };

  // Fichier .zip (export « original » de Garmin) : on en sort la première activité.
  async function unzip(buf) {
    const v = new DataView(buf);
    let end = buf.byteLength - 22; while (end >= 0 && v.getUint32(end, true) !== 0x06054b50) end--;
    if (end < 0) throw new Error('zip');
    let at = v.getUint32(end + 16, true);
    for (let n = v.getUint16(end + 10, true); n > 0; n--) {
      const method = v.getUint16(at + 10, true), size = v.getUint32(at + 20, true), len = v.getUint16(at + 28, true), off = v.getUint32(at + 42, true);
      const name = new TextDecoder().decode(new Uint8Array(buf, at + 46, len));
      if (/\.(fit|tcx|gpx)$/i.test(name)) {
        const start = off + 30 + v.getUint16(off + 26, true) + v.getUint16(off + 28, true), data = buf.slice(start, start + size);
        return { name, data: method === 0 ? data : await new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer() };
      }
      at += 46 + len + v.getUint16(at + 30, true) + v.getUint16(at + 32, true);
    }
    throw new Error('zip');
  }

  // FIT : on ne lit que le message « session » (n° 18).
  function fit(buf) {
    const v = new DataView(buf), head = v.getUint8(0);
    if (new TextDecoder().decode(new Uint8Array(buf, 8, 4)) !== '.FIT') throw new Error('fit');
    const end = Math.min(buf.byteLength, head + v.getUint32(4, true)), defs = {}, sessions = [];
    let p = head;
    while (p < end) {
      const h = v.getUint8(p++);
      if (!(h & 0x80) && (h & 0x40)) {
        const little = v.getUint8(p + 1) === 0, global = v.getUint16(p + 2, little), count = v.getUint8(p + 4), fields = [];
        p += 5;
        for (let i = 0; i < count; i++, p += 3) fields.push([v.getUint8(p), v.getUint8(p + 1)]);
        let extra = 0;
        if (h & 0x20) { const dev = v.getUint8(p++); for (let i = 0; i < dev; i++, p += 3) extra += v.getUint8(p + 1); }
        defs[h & 0x0f] = { little, global, fields, extra };
        continue;
      }
      const def = defs[h & 0x80 ? (h >> 5) & 3 : h & 0x0f];
      if (!def) throw new Error('fit');
      const values = {};
      for (const [id, size] of def.fields) {
        if (def.global === 18) {
          const x = size === 4 ? v.getUint32(p, def.little) : size === 2 ? v.getUint16(p, def.little) : v.getUint8(p);
          if (x !== (size === 4 ? 0xffffffff : size === 2 ? 0xffff : 0xff)) values[id] = x;
        }
        p += size;
      }
      p += def.extra;
      if (def.global === 18) sessions.push(values);
    }
    const s = sessions.find(x => x[5] === 1) || sessions[0];
    if (!s) throw new Error('fit');
    return { sport: s[5], meters: s[9] / 100, seconds: (s[8] ?? s[7]) / 1000, start: s[2] != null ? (s[2] + 631065600) * 1000 : null, hr: s[16], ascent: s[22] };
  }

  function xml(text) {
    const doc = new DOMParser().parseFromString(text, 'application/xml');
    if (doc.querySelector('parsererror')) throw new Error('xml');
    const all = (node, tag) => [...node.getElementsByTagNameNS('*', tag)], first = (node, tag) => all(node, tag)[0];
    const laps = all(doc, 'Lap');
    if (laps.length) {
      const sum = tag => laps.reduce((a, l) => a + Number([...l.children].find(c => c.localName === tag)?.textContent || 0), 0);
      const seconds = sum('TotalTimeSeconds');
      const hr = laps.reduce((a, l) => a + Number(first(l, 'AverageHeartRateBpm')?.textContent.trim() || 0) * Number(first(l, 'TotalTimeSeconds')?.textContent || 0), 0) / (seconds || 1);
      return { meters: sum('DistanceMeters'), seconds, start: Date.parse(laps[0].getAttribute('StartTime')), hr: Math.round(hr) || undefined };
    }
    let meters = 0, seconds = 0, start = null; const beats = [];
    for (const seg of all(doc, 'trkseg')) {
      let prev = null, from = null, to = null;
      for (const pt of all(seg, 'trkpt')) {
        const lat = pt.getAttribute('lat') * Math.PI / 180, lon = pt.getAttribute('lon') * Math.PI / 180, t = Date.parse(first(pt, 'time')?.textContent);
        if (prev) meters += 12742000 * Math.asin(Math.sqrt(Math.sin((lat - prev[0]) / 2) ** 2 + Math.cos(lat) * Math.cos(prev[0]) * Math.sin((lon - prev[1]) / 2) ** 2));
        prev = [lat, lon];
        if (t) { from ??= t; to = t; start ??= t; }
        const bpm = Number(first(pt, 'hr')?.textContent); if (bpm) beats.push(bpm);
      }
      if (from) seconds += (to - from) / 1000;
    }
    return { meters, seconds, start, hr: beats.length ? Math.round(beats.reduce((a, b) => a + b, 0) / beats.length) : undefined };
  }

  async function read(file) {
    let name = file.name, data = await file.arrayBuffer();
    if (/\.zip$/i.test(name)) ({ name, data } = await unzip(data));
    const run = /\.fit$/i.test(name) ? fit(data) : xml(new TextDecoder().decode(data));
    if (!(run.meters > 0) || !(run.seconds > 0)) throw new Error('vide');
    const km = Math.round(run.meters / 10) / 100, pace = Math.round(run.seconds / km);
    return { km: String(km), time: hms(run.seconds), pace: Math.floor(pace / 60) + ':' + String(pace % 60).padStart(2, '0'), date: run.start ? local(run.start) : null, hr: run.hr, ascent: run.ascent, sport: run.sport };
  }
  window.heritageImport = { read };
})();
