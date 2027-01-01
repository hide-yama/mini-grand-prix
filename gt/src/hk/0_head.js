// ================= 新しいゲームの映像（src/render.js・core.js・sky.js）と、放課後の町をつなぐ =================
import * as THREE from 'three';
import {U as GU, G as GS, Q as QT, setTier, mat as coreMat} from '../core.js';
import {Sky as GSky} from '../sky.js';
import {Renderer as GRenderer} from '../render.js';
import {loadArrays, GND, cl as coreCl} from '../terrain.js';
import {flatTerrain} from '../world.js';
import * as VEG from '../veg.js';
import {loadCar, CarModel, carUni} from '../car.js';
const HQ = new URLSearchParams(location.search);
setTier(HQ.has('t') ? +HQ.get('t') : QT.mobile ? 1 : 2);
GS.light = GS.light.replace('*.10*mix(.35,1.,sh)', '*.15*mix(.5,1.,sh)').replace('vec3(.50,.52,.36)', 'vec3(.62,.54,.42)');   // 町の照り返し
const uUi = {value: 1};   // 画面の中に浮かぶ印の明るさ（まわりの明るさに合わせる）
// 透けるものを重ねても、動きの番号（アルファ）をこわさない
const keepA = m => { if (!m.transparent) return m; const add = m.blending === THREE.AdditiveBlending; m.blending = THREE.CustomBlending; m.blendSrc = add ? THREE.OneFactor : THREE.SrcAlphaFactor; m.blendDst = add ? THREE.OneFactor : THREE.OneMinusSrcAlphaFactor; m.blendSrcAlpha = THREE.ZeroFactor; m.blendDstAlpha = THREE.OneFactor; return m; };
const uiLit = (m, sp) => { m.onBeforeCompile = s => { s.uniforms.uUi = uUi; s.fragmentShader = 'uniform float uUi;\n' + s.fragmentShader.replace('#include <opaque_fragment>', `outgoingLight ${sp ? '= pow(outgoingLight, vec3(1.35)) * .74' : ''} ${sp ? '* uUi' : '*= uUi'};\n` + '#include <opaque_fragment>'); }; m.toneMapped = false; return keepA(m); };
const T = {...THREE,
  ShaderMaterial: class extends THREE.ShaderMaterial { constructor(o) { const {extensions, ...q} = o || {}; super(q); keepA(this); } },
  MeshBasicMaterial: class extends THREE.MeshBasicMaterial { constructor(o) { super(o); uiLit(this); } },
  SpriteMaterial: class extends THREE.SpriteMaterial { constructor(o) { super(o); uiLit(this, 1); if (this.map) this.map.anisotropy = 4; } }};

const uKid = {value: new THREE.Vector4()};   // 見ている子の胸の位置。カメラとの間の葉は、すかして見せる
