// T-050: a small dependency-free 3D heat map of the depot, drawn on a canvas.
// The geometry is SCHEMATIC: one plate per (area, level) read from the storage codes, not a floor plan.
// spec = {areas:[...], plates:[{area, level, title, values:{layer:number|null}, tip:{layer:string}, heat?:{layer:{nx,ny,v}}}],
//         layers:[{key,label,color,log,max,fade?}]}
const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
const mix = (a, b, t) => 'rgb(' + a.map((v, i) => Math.round(v + (b[i] - v) * t)).join(',') + ')';

export function mount(host, spec, {onPick} = {}) {
  host.innerHTML = `<div class="d3-bar" role="group" aria-label="Map layer"${spec.layers.length < 2 ? ' hidden' : ''}>${spec.layers.map((l, i) =>
    `<button type="button" data-layer="${l.key}" aria-pressed="${i === 0}">${l.label}</button>`).join('')}</div>
    <canvas class="d3-canvas" tabindex="0" role="img" aria-label="Schematic 3D map of storage areas and levels. Arrow keys rotate. The table below holds the same numbers."></canvas>
    <p class="d3-read" role="status">Drag to rotate. Point at a plate for its numbers.</p><p class="d3-key"></p>`;
  const cv = host.querySelector('canvas'), read = host.querySelector('.d3-read'), keyEl = host.querySelector('.d3-key');
  let layer = spec.layers[0], yaw = -0.55, pitch = 0.5, hit = [], hover = null, drag = null, marks = null, sel = null;
  const plateKey = p => `${p.area}|${p.level}`;
  const levels = [...new Set(spec.plates.map(p => p.level))].filter(v => v != null);
  const lo = Math.min(0, ...levels), hi = Math.max(1, ...levels);
  const W = 1, D = 1.25, GAP = 0.45, H = 0.58;
  const span = spec.areas.length * (W + GAP) - GAP;
  const norm = (l, v) => {
    if (v == null) return null;
    const max = l.max ?? Math.max(1e-9, ...spec.plates.map(p => p.values[l.key] ?? 0));
    return l.log ? Math.log1p(v) / Math.log1p(max) : v / max;
  };
  function draw() {
    const dpr = window.devicePixelRatio || 1, w = cv.clientWidth, h = cv.clientHeight;
    if (!w) return;
    cv.width = w * dpr; cv.height = h * dpr;
    const g = cv.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0);
    const css = getComputedStyle(cv), v = (n, d) => css.getPropertyValue(n).trim() || d;
    const ink = v('--ink', '#243b3b'), muted = v('--muted', '#596764'), border = v('--border', '#d6ded6'), base = rgb(v('--panel', '#fffdf8'));
    const cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
    const raw = (x, y, z) => { const X = x * cy - y * sy, Y = x * sy + y * cy; return [X, -(z * cp + Y * sp), Y * cp - z * sp]; };
    const zTop = (hi - lo) * H, corners = [];
    for (const x of [-span / 2 - 0.55, span / 2]) for (const y of [-D / 2 - 0.35, D / 2]) for (const z of [-0.1, zTop + 0.2]) corners.push(raw(x, y, z - zTop / 2));
    const xs = corners.map(c => c[0]), ys = corners.map(c => c[1]);
    const s = Math.min((w - 40) / (Math.max(...xs) - Math.min(...xs)), (h - 40) / (Math.max(...ys) - Math.min(...ys)));
    const ox = w / 2 - s * (Math.max(...xs) + Math.min(...xs)) / 2, oy = h / 2 - s * (Math.max(...ys) + Math.min(...ys)) / 2;
    const P = (x, y, z) => { const r = raw(x, y, z - zTop / 2); return [ox + s * r[0], oy + s * r[1], r[2]]; };
    const path = pts => { g.beginPath(); pts.forEach((p, i) => i ? g.lineTo(p[0], p[1]) : g.moveTo(p[0], p[1])); g.closePath(); };
    const plates = spec.plates.map(p => {
      const i = spec.areas.indexOf(p.area), x0 = -span / 2 + i * (W + GAP), z = ((p.level ?? lo) - lo) * H;
      return {p, x0, z, depth: P(x0 + W / 2, 0, z)[2]};
    }).sort((a, b) => a.z - b.z || b.depth - a.depth);
    hit = [];
    const labels = [], pins = [], glows = [];
    for (const {p, x0, z} of plates) {
      const q = [[x0, -D / 2], [x0 + W, -D / 2], [x0 + W, D / 2], [x0, D / 2]].map(([x, y]) => P(x, y, z));
      const t = norm(layer, p.values[layer.key]), colour = rgb(layer.color);
      path(q);
      const grid = p.heat?.[layer.key];
      g.globalAlpha = (p.values[layer.key] ? 0.92 : 0.35) * (marks && !marks[plateKey(p)] ? 0.45 : 1);
      g.fillStyle = t == null || grid || !p.values[layer.key] ? mix(base, base, 0) : mix(base, colour, 0.12 + 0.88 * t * (layer.fade ? layer.fade(p) : 1));
      g.fill(); g.globalAlpha = 1;
      if (grid) for (let r = 0; r < grid.ny; r++) for (let c = 0; c < grid.nx; c++) {
        const u = grid.v[r * grid.nx + c]; if (u < 0.02) continue;
        path([[c, r], [c + 1, r], [c + 1, r + 1], [c, r + 1]].map(([a, b]) => P(x0 + a / grid.nx * W, -D / 2 + b / grid.ny * D, z)));
        g.fillStyle = mix(base, colour, 0.1 + 0.9 * u); g.fill();
      }
      path(q); g.lineWidth = p === hover || plateKey(p) === sel ? 2.5 : 1; g.strokeStyle = p === hover || plateKey(p) === sel ? ink : t == null ? border : muted;
      g.setLineDash(p.level == null || t == null ? [4, 3] : []); g.stroke(); g.setLineDash([]);
      hit.push({p, q});
      // each plate carries its own level: the view is rotated, so screen height alone is ambiguous
      const tag = p.level == null ? 'L?' : 'L' + p.level;
      const value = p.values[layer.key] ? (layer.format ? layer.format(p.values[layer.key]) : p.values[layer.key].toLocaleString('en')) : '';
      // with pins the plate's own number moves into its level tag, so pins never cover it
      if (layer.pins) labels.push([[q[0][0] - 20, q[0][1] - 2], value ? tag + ': ' + value : tag, !value]);
      else { labels.push([[q[0][0] + 13, q[0][1] - 2], tag, true]); if (value) labels.push([P(x0 + W / 2, 0, z), value]); }
      if (layer.pins) for (const n of p.pins || []) pins.push([P(x0 + n.x * W, -D / 2 + n.y * D, z), n.label]);
      for (const m of marks?.[plateKey(p)] || []) glows.push([P(x0 + m.x * W, -D / 2 + m.y * D, z), m.strong]);
    }
    // numbers go on top of every plate, so a plate above never hides the count below it
    for (const [m, txt, small] of labels) {
      g.font = small ? '10px system-ui,sans-serif' : '600 12px system-ui,sans-serif'; g.textAlign = 'center';
      g.lineWidth = 3.5; g.strokeStyle = v('--panel', '#fffdf8'); g.strokeText(txt, m[0], m[1] + 4); g.fillStyle = small ? muted : ink; g.fillText(txt, m[0], m[1] + 4);
    }
    // numbered pins mark the places of the list under the map
    const placed = [];
    for (const [at, n] of pins.reverse()) {
      const m = [at[0], at[1]];
      while (placed.some(o => Math.hypot(o[0] - m[0], o[1] - m[1]) < 20)) m[0] += 7;
      placed.push(m);
      g.beginPath(); g.arc(m[0], m[1], 9.5, 0, 2 * Math.PI); g.fillStyle = ink; g.fill(); g.lineWidth = 1.5; g.strokeStyle = v('--panel', '#fffdf8'); g.stroke();
      g.fillStyle = v('--panel', '#fffdf8'); g.font = '700 11px system-ui,sans-serif'; g.textAlign = 'center'; g.fillText(n, m[0], m[1] + 4);
    }
    // related objects light up: a halo and a dot, the source object larger
    for (const [at, strong] of glows) {
      const r = strong ? 9 : 6;
      g.beginPath(); g.arc(at[0], at[1], r + 5, 0, 2 * Math.PI); g.fillStyle = 'rgba(213,94,0,0.22)'; g.fill();
      g.beginPath(); g.arc(at[0], at[1], r, 0, 2 * Math.PI); g.fillStyle = strong ? '#D55E00' : '#E69F00'; g.fill(); g.lineWidth = 2; g.strokeStyle = v('--panel', '#fffdf8'); g.stroke();
    }
    g.fillStyle = muted; g.font = '12px system-ui,sans-serif'; g.textAlign = 'center';
    spec.areas.forEach((a, i) => { const q = P(-span / 2 + i * (W + GAP) + W / 2, -D / 2 - 0.3, 0); g.fillText((spec.areaWord || 'Area') + ' ' + a, q[0], q[1] + 12); });
    const max = layer.max ?? Math.max(0, ...spec.plates.map(p => p.values[layer.key] ?? 0));
    keyEl.innerHTML = `<i style="background:linear-gradient(90deg,var(--panel),${layer.color})"></i> ${layer.label}: ${layer.pins ? 'pale = less, dark = more' : 'pale = low, dark = ' + (layer.format ? layer.format(max) : max.toLocaleString('en'))}${layer.log ? ' (log scale)' : ''}. ${layer.note || ''}`;
  }
  const inside = (pt, q) => { let c = false; for (let i = 0, j = q.length - 1; i < q.length; j = i++) if ((q[i][1] > pt[1]) !== (q[j][1] > pt[1]) && pt[0] < (q[j][0] - q[i][0]) * (pt[1] - q[i][1]) / (q[j][1] - q[i][1]) + q[i][0]) c = !c; return c; };
  const find = e => { const r = cv.getBoundingClientRect(), pt = [e.clientX - r.left, e.clientY - r.top]; return [...hit].reverse().find(h => inside(pt, h.q))?.p || null; };
  const say = p => { read.textContent = p ? `${p.title}: ${p.tip[layer.key]}` : 'Drag to rotate. Point at a plate for its numbers.'; };
  cv.addEventListener('pointerdown', e => { drag = [e.clientX, e.clientY, yaw, pitch, false]; cv.setPointerCapture(e.pointerId); });
  cv.addEventListener('pointermove', e => {
    if (drag) { const dx = e.clientX - drag[0], dy = e.clientY - drag[1]; if (Math.abs(dx) + Math.abs(dy) > 4) drag[4] = true; yaw = Math.max(-1.4, Math.min(1.4, drag[2] + dx / 220)); pitch = Math.max(0.2, Math.min(1.3, drag[3] + dy / 220)); draw(); return; }
    const p = find(e); if (p !== hover) { hover = p; say(p); draw(); }
  });
  cv.addEventListener('pointerup', e => { if (drag && !drag[4]) { const p = find(e); hover = p; say(p); if (p) onPick?.(p, layer.key); draw(); } drag = null; });
  cv.addEventListener('keydown', e => {
    const k = {ArrowLeft: [-0.12, 0], ArrowRight: [0.12, 0], ArrowUp: [0, 0.1], ArrowDown: [0, -0.1]}[e.key]; if (!k) return;
    e.preventDefault(); yaw = Math.max(-1.4, Math.min(1.4, yaw + k[0])); pitch = Math.max(0.2, Math.min(1.3, pitch + k[1])); draw();
  });
  host.querySelectorAll('[data-layer]').forEach(b => b.addEventListener('click', () => {
    layer = spec.layers.find(l => l.key === b.dataset.layer);
    host.querySelectorAll('[data-layer]').forEach(x => x.setAttribute('aria-pressed', x === b));
    say(hover); draw();
  }));
  new ResizeObserver(draw).observe(cv);
  draw();
  // marks: {'A|1': [{x, y, strong}]} lights those places and dims the other plates; null clears.  select: 'A|1' or null.
  return {mark(m) { marks = m; draw(); }, select(key) { sel = key; draw(); }};
}
