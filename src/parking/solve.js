require('./park_core.js');
const {CARS, STAGES, delta, move, hits, inGoal, angDiff} = PARK;
// hybrid A*: actions = notch in {-N, -N/2, 0, N/2, N} x dir in {+1,-1}, step 0.5 m
function solve(car, st, opts = {}) {
  const N = car.notches, notchSet = [...new Set([-N, -Math.round(N / 2), 0, Math.round(N / 2), N])];
  const STEP = opts.step || .5, SUB = .05, XY = .2, TH = 5 * Math.PI / 180;
  const key = (p, d) => Math.round(p.x / XY) + ',' + Math.round(p.y / XY) + ',' + Math.round(((p.th % (2 * Math.PI)) + 2 * Math.PI) % (2 * Math.PI) / TH) + ',' + d;
  const g = st.goal;
  const h = p => Math.hypot(p.x - g.x, p.y - g.y) * 1.0 + Math.abs(angDiff(p.th, g.th)) * 1.5;
  // binary heap
  const heap = [], push = n => { heap.push(n); let i = heap.length - 1; while (i) { const j = (i - 1) >> 1; if (heap[j].f <= heap[i].f) break; [heap[i], heap[j]] = [heap[j], heap[i]]; i = j; } };
  const pop = () => { const t = heap[0], e = heap.pop(); if (heap.length) { heap[0] = e; let i = 0; for (;;) { const l = 2 * i + 1, r = l + 1; let m = i; if (l < heap.length && heap[l].f < heap[m].f) m = l; if (r < heap.length && heap[r].f < heap[m].f) m = r; if (m === i) break; [heap[i], heap[m]] = [heap[m], heap[i]]; i = m; } } return t; };
  const seen = new Map();
  push({p: st.start, d: 0, n: 0, g: 0, f: h(st.start), par: null, sw: 0});
  let it = 0;
  while (heap.length && it++ < (opts.max || 400000)) {
    const cur = pop();
    if (inGoal(car, cur.p, st)) {
      const path = []; for (let c = cur; c; c = c.par) path.push(c); path.reverse();
      return {sw: cur.sw, len: cur.g, path: path.map(c => ({x: c.p.x, y: c.p.y, th: c.p.th, d: c.d, n: c.n})), it};
    }
    for (const d of [1, -1]) for (const n of notchSet) {
      let p = cur.p, ok = true;
      for (let s = 0; s < STEP - 1e-9; s += SUB) { p = move(car, p, delta(car, n), d * SUB); if (hits(car, p, st.obs, .03)) { ok = false; break; } }
      if (!ok) continue;
      if (p.x < st.view.x0 - 1 || p.x > st.view.x1 + 1 || p.y < st.view.y0 - 1 || p.y > st.view.y1 + 1) continue;
      const switched = cur.d !== 0 && d !== cur.d;
      const gg = cur.g + STEP * (d < 0 ? 1.1 : 1) + (switched ? 8 : 0) + (n !== cur.n ? .15 : 0);
      const k = key(p, d);
      if (seen.has(k) && seen.get(k) <= gg) continue;
      seen.set(k, gg);
      push({p, d, n, g: gg, f: gg + h(p) * 1.4, par: cur, sw: cur.sw + (switched ? 1 : 0)});
    }
  }
  return null;
}
module.exports = solve;
if (require.main === module) {
  const out = {};
  const cars = (process.env.CARS || 'van,picc,rover').split(','), only = process.env.ST ? process.env.ST.split(',').map(Number) : null;
  for (const id of cars) {
    const car = CARS[id]; out[id] = {};
    for (const st of STAGES(car)) {
      if (only && !only.includes(st.id)) continue;
      const t0 = Date.now(), r = solve(car, st);
      if (hits(car, st.start, st.obs)) console.log('  !! start collides', id, st.id);
      console.log(id, st.id, st.name, r ? `切り返し${r.sw}回 len ${r.len.toFixed(1)} it ${r.it}` : 'NO SOLUTION', (Date.now() - t0) + 'ms');
      if (r) out[id][st.id] = {sw: r.sw, path: r.path.map(q => [+q.x.toFixed(3), +q.y.toFixed(3), +q.th.toFixed(4), q.d, q.n])};
    }
  }
  require('fs').writeFileSync(process.env.OUT || 'solutions.json', JSON.stringify(out));
}
