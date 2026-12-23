// レースの読みこみ：コースのデータ → 組み立て → 描く準備 を1つの画面で進み具合つきで済ませる。
// 途中で何度も画面をゆずるので固まって見えない。次に走りそうなコースは、先にデータだけ取っておく（LD.pre）。
// 直したら python3 src/load/inject.py で index.html の <script id="load"> に入れる。
const LD = window.LD = {on: false, pend: null, buf: {}, order: [], tm: 0};
// データの大きさ（MB）。圧縮して届くので全体の大きさが分からないときに、進み具合を出すのに使う
const LD_MB = {air: 6.2, dam: 2.8, factory: 6.5, forest: 3.5, microwave: 4.4, momiji: 7.1, night: 7.7, onsen: 6.0, park: 11.5, sea: 8.6, snow: 7.1, sushi: 6.2, town: 5.0, washer: 8.2};

// ---------------- 先に取っておく ----------------
LD.fetch = (def, onp) => {   // データだけを取る（組み立てはしない）。もう取ってあればすぐ終わる
  const k = stageKey(def); if (!k || !XCARS[k] || XT[k] || document.getElementById('x_' + k)) return Promise.resolve();
  let q = LD.buf[k];
  if (!q) {
    q = LD.buf[k] = {r: 0, on: [], data: null}; LD.order.push(k); while (LD.order.length > 2) { const o = LD.order.shift(); if (o !== k) delete LD.buf[o]; }   // 持っておくのは2コース分まで
    const L = new T.FileLoader(), mb = (LD_MB[k.slice(4)] || 7) * 1e6; L.setResponseType('arraybuffer');
    q.p = new Promise((ok, ng) => L.load(XCARS[k], d => { q.data = d; q.r = 1; ok(); }, e => { q.r = Math.min(.99, e.loaded / (e.lengthComputable ? e.total : mb)); for (const f of q.on) f(q.r); }, e => { LD.drop(k); ng(e); }));
  }
  if (onp) { q.on.push(onp); onp(q.r); }
  return q.p;
};
LD.drop = k => { delete LD.buf[k]; LD.order = LD.order.filter(o => o !== k); };
LD.pre = (def, wait) => { clearTimeout(LD.tm); if (!def || LD.on) return; LD.tm = setTimeout(() => LD.fetch(def).catch(() => {}), wait || 250); };
LD.take = k => { const q = LD.buf[k], d = q && q.data; if (d) LD.drop(k); return d; };   // loadOneX が使う

// ---------------- 画面 ----------------
const LD_CSS = `#ldr{position:fixed;inset:0;z-index:90;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;color:#fff;text-align:center;padding:24px;background:radial-gradient(120% 90% at 50% 30%,#22407e 0%,#101c44 55%,#070c22 100%);transition:opacity .35s;touch-action:none;overflow:hidden}
#ldr[hidden]{display:none}#ldr.out{opacity:0;pointer-events:none}
#ldr small{font-size:14px;font-weight:700;opacity:.8}#ldr>b{font-size:clamp(26px,6.4vw,46px);font-weight:900;line-height:1.15;text-shadow:0 3px 0 rgba(0,0,0,.35)}
#ldr .rd{position:relative;width:min(520px,82vw);height:46px;margin-top:20px}
#ldr .ln{position:absolute;left:0;right:0;bottom:0;height:14px;border-radius:7px;background:#2a3355;overflow:hidden}
#ldr .ln i{position:absolute;inset:0;border-radius:7px;background:linear-gradient(90deg,#d6202b,#ff5a3c);transform-origin:0 50%;transform:scaleX(0);transition:transform .3s ease-out}
#ldr .ln u{position:absolute;top:6px;left:-60px;right:0;height:2px;background:repeating-linear-gradient(90deg,rgba(255,255,255,.75) 0 16px,transparent 16px 30px);animation:ldrun .5s linear infinite}
#ldr .cr{position:absolute;left:0;right:0;bottom:13px;transition:transform .3s ease-out}#ldr .cr span{position:absolute;left:-19px;bottom:0;width:46px;animation:ldbob .34s ease-in-out infinite alternate}
#ldr .cr svg{display:block;width:46px;height:27px}
#ldr .st{font-size:14px;font-weight:700;opacity:.9;font-variant-numeric:tabular-nums;min-height:22px}
#ldr .er{display:flex;gap:12px;margin-top:8px}#ldr .er[hidden]{display:none}#ldr .er button{font:inherit;font-weight:800;font-size:16px;padding:12px 20px;border:0;border-radius:12px;background:#fff;color:#14204a}
@keyframes ldrun{to{transform:translateX(30px)}}@keyframes ldbob{to{transform:translateY(-2px)}}`;
const LD_CAR = '<svg viewBox="0 0 92 54"><path d="M6 40V27q0-4 5-5l9-2 8-13q2-3 6-3h28q4 0 6 3l8 14 10 3q4 1 4 6v10q0 3-3 3H9q-3 0-3-3z" fill="#e0242f"/><path d="M27 8q2-4 7-4h28q4 0 6 4l-1 1H27z" fill="#fff"/><path d="M29 11h17v11H23zM50 11h16l6 11H50z" fill="#16264d"/><path d="M83 28h6v5h-6z" fill="#ffe9a0"/><path d="M6 27h4v6H6z" fill="#7d0d14"/><g fill="#10131c"><circle cx="24" cy="43" r="9"/><circle cx="71" cy="43" r="9"/></g><g fill="#cfd6e4"><circle cx="24" cy="43" r="4.4"/><circle cx="71" cy="43" r="4.4"/></g></svg>';
let ldEl = null;
function ldShow(def, sub) {
  if (!ldEl) {
    const s = document.createElement('style'); s.textContent = LD_CSS; document.head.appendChild(s);
    ldEl = document.createElement('div'); ldEl.id = 'ldr'; ldEl.innerHTML = '<small></small><b></b><div class="rd"><div class="cr"><span>' + LD_CAR + '</span></div><div class="ln"><i></i><u></u></div></div><div class="st"></div><div class="er" hidden><button data-r="1">もう一度</button><button data-r="0">タイトルへ</button></div>';
    document.body.appendChild(ldEl); for (const t of ['pointerdown', 'touchstart', 'click']) ldEl.addEventListener(t, e => { if (!e.target.closest('button')) e.stopPropagation(); });
  }
  ldEl.querySelector('small').textContent = sub; ldEl.querySelector('b').textContent = def.name; ldEl.querySelector('.er').hidden = true; ldEl.hidden = false; ldEl.className = ''; ldSet(0, 'コースを読みこみ中');
}
function ldSet(r, tx) {
  LD.r = r; ldEl.querySelector('.ln i').style.transform = 'scaleX(' + r + ')'; ldEl.querySelector('.cr').style.transform = 'translateX(' + r * 100 + '%)';
  if (tx) LD.tx = tx; ldEl.querySelector('.st').textContent = LD.tx + '　' + Math.round(r * 100) + '%';
}
const ldPaint = () => new Promise(ok => { let d = 0; const f = () => { if (!d) { d = 1; ok(); } }; requestAnimationFrame(() => setTimeout(f, 0)); setTimeout(f, 120); });   // 画面に出してから次へ（裏のタブでも止まらない）

// ---------------- 読みこんで始める ----------------
LD.race = async (def, go) => {   // go＝組み立てが済んだら呼ぶ（スタート位置へ並べるなど）
  if (LD.on) return; LD.on = true; LD.pend = null; clearTimeout(LD.tm); audio.unlock();   // 音はボタンを押した瞬間にしか許可されない（iPhone）
  if (document.activeElement) document.activeElement.blur();
  ldShow(def, GP.on ? CUPS[cup].name + '　第' + (GP.race + 1) + '戦／全' + GP_COURSES.length + '戦' : mode === 'ta' ? 'タイムアタック' : mode === 'vs' ? '対戦' : 'レース');
  let started = false;
  try {
    await ldPaint();
    if (COURSE !== def || !def._built) {
      await LD.fetch(def, r => { if (LD.on && LD.r < .55) ldSet(r * .55); });
      ldSet(.56, 'コースを組み立て中'); await ldPaint();
      await new Promise(ok => ensureStage(def, ok)); if (stageKey(def) && !XT[stageKey(def)]) throw new Error('stage');
      ldSet(.64); await ldPaint();
      buildCourse(def); drawCourseButtons();
    }
    ldSet(.74, 'スタートの準備中'); await ldPaint();
    started = true; go(); await ldPaint();
    await ldWarm(r => ldSet(.76 + r * .23)); ldSet(1); await ldPaint();
  } catch (e) {
    console.error(e);
    if (!started) {   // 電波が切れたなど：やり直せるようにする
      ldEl.querySelector('.st').textContent = 'コースを読みこめませんでした。電波のよい所でもう一度ためしてください。'; ldEl.querySelector('.er').hidden = false;
      const again = await new Promise(ok => ldEl.querySelectorAll('.er button').forEach(b => b.onclick = () => ok(b.dataset.r === '1')));
      LD.on = false; if (again) return LD.race(def, go); ldEl.hidden = true; $('pick').click(); return;
    }
  }
  LD.on = false; ldEl.className = 'out'; setTimeout(() => { if (!LD.on) ldEl.hidden = true; }, 380);
  if (GP.on && GP.race + 1 < GP_COURSES.length) LD.pre(COURSES[GP_COURSES[GP.race + 1]], 12000);   // 走っているあいだに次のコースのデータを取っておく
};
// 描く準備：色や光の計算（シェーダー）と絵を、少しずつスマホに渡しておく。しないと走り出しで長く止まる
async function ldWarm(onp) {
  const objs = [], tex = new Set(), seen = new Set(), gx = window.GFX && GFX.on;
  const addT = t => { if (t && t.isTexture && !t.isRenderTargetTexture && t.image && !(t.image.complete === false)) tex.add(t); };
  scene.traverse(o => { for (const m of o.material ? [].concat(o.material) : []) {
    const k = m.uuid + (o.isInstancedMesh ? 'i' : '') + (o.instanceColor ? 'c' : '') + (o.receiveShadow ? 's' : '') + (o.isSkinnedMesh ? 'k' : ''); if (seen.has(k)) continue; seen.add(k); objs.push(o);
    for (const n of ['map', 'emissiveMap', 'normalMap', 'roughnessMap', 'metalnessMap', 'aoMap', 'alphaMap', 'lightMap', 'bumpMap']) addT(m[n]); if (m.uniforms) for (const n in m.uniforms) addT(m.uniforms[n] && m.uniforms[n].value); } });
  const jobs = objs.map(o => () => { scene.traverse = f => f(o); try { renderer.compile(scene, camera); } finally { delete scene.traverse; } }).concat([...tex].map(t => () => { if (t.version > 0) renderer.initTexture(t); }));
  const chk = renderer.debug.checkShaderErrors, old = renderer.getRenderTarget(); renderer.debug.checkShaderErrors = false;
  try {
    if (gx) GFX.target(); let t0 = performance.now();
    for (let k = 0; k < jobs.length; k++) {
      try { jobs[k](); } catch (e) { console.warn(e); }
      if (performance.now() - t0 > 45) { onp(k / jobs.length * .85); renderer.setRenderTarget(old); await ldPaint(); if (gx) GFX.target(); t0 = performance.now(); }
    }
  } finally { renderer.debug.checkShaderErrors = chk; renderer.setRenderTarget(old); }
  onp(.88); await ldPaint();
  const cul = []; scene.traverse(o => { if (o.frustumCulled && (o.isMesh || o.isPoints || o.isLine)) { cul.push(o); o.frustumCulled = false; } });   // 1回だけ、見えていない所まで全部描いて形も渡す
  if (gx) GFX.fresh = false;   // 車への映りこみ（6方向）はここでは要らない
  try { updateCamera(0, true); if (gx) GFX.render(0); else renderer.render(scene, camera); } finally { for (const o of cul) o.frustumCulled = true; if (gx) GFX.fresh = true; }
}
