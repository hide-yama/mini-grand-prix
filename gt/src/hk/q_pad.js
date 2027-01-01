// ================= コントローラーで画面をえらぶ：十字キー・スティック＝動かす、右ボタン＝決定、下ボタン＝もどる、＋＝やめる =================
const PADM = {f: null, prev: {}, used: 0, id: ['nik', 'sch', 'blk', 'vs', 'gat', 'res', 'title']};
const padShow = e => e && !e.hidden && e.getClientRects().length > 0, padPanel = () => PADM.id.map($).find(padShow);
const padBtns = p => [...p.querySelectorAll('button,a.home,input')].filter(e => padShow(e) && !e.disabled);
function padFocus(e) { if (PADM.f) PADM.f.classList.remove('pf'); PADM.f = e; if (e) { e.classList.add('pf'); e.scrollIntoView({block: 'nearest'}); } }
function padMove(x, y) {
  const p = padPanel(); if (!p) return; const L = padBtns(p); if (!L.length) return; if (!L.includes(PADM.f)) { padFocus(p.id === 'title' ? L.find(e => e.dataset.k) || L[0] : p.id === 'nik' ? p.querySelector('.sel') || L[0] : L[0]); return; }
  const c = e => { const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; }, a = c(PADM.f); let b = null, bd = 1e9; for (const e of L) { if (e === PADM.f) continue; const q = c(e), u = (q[0] - a[0]) * x + (q[1] - a[1]) * y, v = Math.abs((q[0] - a[0]) * y) + Math.abs((q[1] - a[1]) * x), d = u + v * (x ? 3 : .6); if (u > 6 && d < bd) { bd = d; b = e; } } if (b) { padFocus(b); AU.tone(660, 0, .06, .04); }
}
function padOk() { const p = padPanel(); if (!p) return; if (!padBtns(p).includes(PADM.f)) { padMove(0, 0); return; } const e = PADM.f; padFocus(null); pj = 1; if (e.tagName === 'INPUT') e.focus(); else { PADM.used = 1; e.click(); if (!PADM.f && padPanel() === p && e.isConnected && padShow(e)) padFocus(p.id === 'nik' ? p.querySelector('.go') || e : e); } }
function padBack() { const p = padPanel(); if (!p) return; const e = {sch: 'schBack', blk: 'blkBack', vs: 'vsBack', res: 'mgBack'}[p.id]; if (e && padShow($(e))) { padFocus(null); pj = 1; $(e).click(); } else if (p.id === 'title') { const h = p.querySelector('a.home'); if (padShow(h)) h.click(); } }
function padTick() {
  requestAnimationFrame(padTick); const g = [...(navigator.getGamepads ? navigator.getGamepads() : [])].find(g => g && g.connected), pr = PADM.prev; if (!g) return; let F = {R: 1, D: 0}; try { F = {...F, ...JSON.parse(localStorage.mgp_face || '{}')}; } catch (e) {}
  const b = i => !!(g.buttons[i] && g.buttons[i].pressed), ax = g.axes[0] || 0, ay = g.axes[1] || 0, now = {l: b(14) || ax < -.6, r: b(15) || ax > .6, u: b(12) || ay < -.6, d: b(13) || ay > .6, ok: b(F.R), bk: b(F.D), q: b(9)}, on = k => now[k] && !pr[k];
  if (padPanel()) { if (on('l')) padMove(-1, 0); else if (on('r')) padMove(1, 0); else if (on('u')) padMove(0, -1); else if (on('d')) padMove(0, 1); else if (on('ok')) padOk(); else if (on('bk')) padBack(); } else if (on('q')) { const e = ['mgQuit', 'tagQuit', 'muQuit', 'hubQuit', 'hubT'].map($).find(padShow); if (e) e.click(); } PADM.prev = now;
}
addEventListener('keydown', e => { const p = padPanel(); if (!p || e.target.tagName === 'INPUT' || p.id === 'blk' && 0) return; const k = {ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1]}[e.code]; if (k) { padMove(...k); if (p.id === 'blk' || p.id === 'sch') for (const n in KEY) KEY[n] = 0; } else if (e.code === 'Enter' && PADM.f) { e.preventDefault(); padOk(); } else if (e.code === 'Escape') padBack(); });
