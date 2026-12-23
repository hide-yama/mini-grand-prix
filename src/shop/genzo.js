// 源さん（骨と表情のある人の体）を使えるようにする。呼吸・目線・まばたき・口・手のしぐさ
function makeGenzo(T, src) {
  const k = new T.Group(), g = src; k.add(g); g.scale.setScalar(1.06);
  const B = {}, M = [], tex = (g.userData && g.userData.tex) || {}, mats = {};
  // 絵は読み終わってから貼る（読む前に貼ると真っ黒に見えるため）
  const img = (m, slot, u, lin, rep) => { if (!u) return; const i = new Image(); i.onload = () => { const t = new T.Texture(i); t.flipY = false; t.encoding = lin ? T.LinearEncoding : T.sRGBEncoding; if (rep) t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 4; t.needsUpdate = true; m[slot] = t; if (slot === 'map') m.color.set(0xffffff); m.needsUpdate = true; }; i.src = u; };
  g.traverse(o => {
    if (o.isBone) B[o.name] = o;
    if (!o.isMesh) return;
    o.frustumCulled = false; const m = o.material, n = m.name; mats[n] = m; o.castShadow = o.receiveShadow = n !== 'lens' && !n.startsWith('hair'); if (n === 'lens') { o.renderOrder = 3; m.depthWrite = false; }
    if (n === 'wrench') { o.name = 'wrench'; o.visible = false; }
    if (o.morphTargetInfluences) M.push(o);
    const c = o.geometry.attributes.color; if (c && !c._sq) { const a = new Float32Array(c.count * 3); for (let i = 0; i < c.count; i++) { a[i * 3] = c.getX(i); a[i * 3 + 1] = c.getY(i); a[i * 3 + 2] = c.getZ(i); } const s = c.normalized ? 1 / 255 : 1; for (let i = 0; i < a.length; i++) { const v = a[i] * s; a[i] = v * v; } const q = new T.BufferAttribute(a, 3); q._sq = true; o.geometry.setAttribute('color', q); m.vertexColors = true; }
    if (n === 'skin') { m.color.set(0xb98a68); img(m, 'map', tex.skin); img(m, 'normalMap', tex.skinN, true); }
    else if (tex[n]) img(m, 'map', tex[n], false, true);
    m.needsUpdate = true;
  });
  const S = {t: Math.random() * 20, bl: 0, nb: 1.5, lk: [0, 0], lkT: [0, 0], nl: 1, wave: 0, waveT: 0, talk: 0, jaw: 0, smile: .25, brow: 0, hy: 0, hp: 0, tune: 0};
  const mor = (n, v) => { for (const o of M) { const i = o.morphTargetDictionary[n]; if (i !== undefined) o.morphTargetInfluences[i] = v; } };
  const v = new T.Vector3(), cl = (x, a, b) => x < a ? a : x > b ? b : x, ap = (a, b, r) => a + (b - a) * r;
  // look: 見る相手（ワールド座標）、o.talk: 話している、o.wave: 手をあげる、o.tune: 作業場
  function tick(dt, look, o) {
    dt = Math.min(dt, .1); S.t += dt; const t = S.t, e = r => 1 - Math.exp(-dt * r);
    const br = Math.sin(t * 1.55), sw = Math.sin(t * .43) + .5 * Math.sin(t * .71 + 1);
    B.Hips.rotation.set(.004 * br, .02 * Math.sin(t * .31), .012 * sw); B.Chest.rotation.set(-.012 * br, .015 * Math.sin(t * .37 + 2), -.012 * sw); B.Chest.scale.setScalar(1 + .005 * br);
    // 首と目：目が先に動き、頭がゆっくりついていく
    k.updateMatrixWorld(); B.Neck.getWorldPosition(v); k.worldToLocal(v); const n = v.clone(); v.copy(look); k.worldToLocal(v); v.sub(n); v.y -= .13;
    const yw = Math.atan2(v.x, v.z), pt = -Math.atan2(v.y, Math.hypot(v.x, v.z)); S.nl -= dt; if (S.nl < 0) { S.nl = 1.2 + Math.random() * 3; const far = Math.random() < .25 ? 1 : .22; S.lkT = [(Math.random() - .5) * .5 * far, (Math.random() - .5) * .22 * far]; }
    S.lk[0] = ap(S.lk[0], S.lkT[0], e(18)); S.lk[1] = ap(S.lk[1], S.lkT[1], e(18));
    S.hy = ap(S.hy, cl(yw, -1.15, 1.15) + S.lkT[0] * .4, e(3.2)); S.hp = ap(S.hp, cl(pt, -.35, .4), e(3));
    const nod = S.talk * (.035 * Math.sin(t * 5.1) + .025 * Math.sin(t * 2.3)), ti = .035 * Math.sin(t * .53) + S.talk * .03 * Math.sin(t * 1.7);
    B.Neck.rotation.set(S.hp * .4 + nod * .4, S.hy * .42, ti * .4); B.Head.rotation.set(S.hp * .55 + nod, S.hy * .55, ti);
    for (const q of [B.EyeL, B.EyeR]) q.rotation.set(cl(pt - S.hp * .95 + S.lk[1], -.3, .3), cl(yw - S.hy * .97 + S.lk[0], -.45, .45), 0);
    // まばたき・口・表情
    S.nb -= dt; if (S.nb < 0) { S.bl = 1; S.nb = Math.random() < .18 ? .28 : 2 + Math.random() * 3.6; } S.bl = Math.max(0, S.bl - dt * 6.2); const bk = S.bl > .55 ? (1 - S.bl) / .45 : S.bl / .55;
    S.talk = ap(S.talk, o.talk ? 1 : 0, e(9)); const j = S.talk * cl(.42 + .42 * Math.sin(t * 17) + .3 * Math.sin(t * 11.3 + 1) - .25 * Math.sin(t * 5.7), 0, 1); S.jaw = ap(S.jaw, j, e(26));
    S.smile = ap(S.smile, o.wave ? 1 : o.talk ? .7 : .7, e(4)); S.brow = ap(S.brow, o.wave ? .8 : S.talk * (.3 + .3 * Math.sin(t * 1.9)), e(5));
    mor('blink', cl(bk * (1 - .25 * S.smile), 0, 1)); mor('jaw', S.jaw); mor('smile', S.smile); mor('brow', S.brow);
    // 腕：ふだんは力を抜いて、あいさつのときはひじを曲げて手をあげる
    S.wave = ap(S.wave, o.wave ? 1 : 0, e(o.wave ? 5.5 : 3.5)); const w = S.wave * S.wave * (3 - 2 * S.wave), sh = Math.sin(t * 8.5) * w, tk = S.talk * (1 - w); S.tune = ap(S.tune, o.tune ? 1 : 0, e(4));
    const g1 = tk * (.5 + .5 * Math.sin(t * 2.1)), g2 = tk * (.5 + .5 * Math.sin(t * 1.6 + 2));
    B.ArmR.rotation.set(-.62 * w - .10 * g1 + .015 * br, .1 * w, .34 * w + .02 * sw); B.ForeR.rotation.set(-1.72 * w - .55 * g1, .25 * g1, .10 * w + .16 * sh); B.HandR.rotation.set(-.12 * w - .1 * g1, 1.35 * w - .5 * g1, .10 * sh);
    B.ArmL.rotation.set(-.12 * g2 + .015 * br - .25 * S.tune, 0, -.02 * sw); B.ForeL.rotation.set(-.5 * g2 - .75 * S.tune, -.25 * g2 + .3 * S.tune, 0); B.HandL.rotation.set(-.08 * g2, .45 * g2, 0);
  }
  k.userData = {genzo: true, bones: B, morph: mor, tick, S, arms: [B.ArmL, B.ArmR], head: B.Head, torso: B.Chest}; return k;
}
