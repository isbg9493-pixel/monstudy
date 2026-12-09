// 몽몽이 3D — 2026-12-10 그림판 판: 그림판에서 자른 그림을 3D 공간에 '세운 판'(Sprite)으로 보여 준다
// 판은 늘 카메라를 보고, 숨쉬듯 통통·살랑거린다. 발밑에 둥근 그림자.
// 단계: 2단계 = 속성색 빛 + 반짝이, 3단계 = 더 큰 빛 + 왕관, 레전드 = 금빛 후광 + 반짝이 + 왕관
// part()·toon() 은 섬·마을·꾸미기가 함께 쓰는 공용 도구라 그대로 둔다.
import * as THREE from 'three';

const OUT = 0x1b1f3b;
let gradTex = null;
export function toonGrad() {
  if (gradTex) return gradTex;
  const d = new Uint8Array([90, 90, 90, 255, 175, 175, 175, 255, 255, 255, 255, 255]);
  gradTex = new THREE.DataTexture(d, 3, 1, THREE.RGBAFormat);
  gradTex.magFilter = gradTex.minFilter = THREE.NearestFilter;
  gradTex.needsUpdate = true;
  return gradTex;
}
const matCache = new Map();
export function toon(color) {
  const k = String(color);
  if (!matCache.has(k)) matCache.set(k, new THREE.MeshToonMaterial({ color, gradientMap: toonGrad() }));
  return matCache.get(k);
}
const glowCache = new Map();
/** 빛나는 재료(그림자 눈·번개·불티) — 빛을 받지 않고 제 색 그대로 */
function glow(color, opacity = 1) {
  const k = color + '|' + opacity;
  if (!glowCache.has(k)) glowCache.set(k, new THREE.MeshBasicMaterial({ color, transparent: opacity < 1, opacity, depthWrite: opacity >= 1 }));
  return glowCache.get(k);
}
const outlineMat = new THREE.ShaderMaterial({
  uniforms: { thick: { value: 0.03 } },
  vertexShader: `uniform float thick;
    void main(){ vec3 p = position + normal * thick;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(p,1.0); }`,
  fragmentShader: `void main(){ gl_FragColor = vec4(${((OUT >> 16) & 255) / 255}, ${((OUT >> 8) & 255) / 255}, ${(OUT & 255) / 255}, 1.0); }`,
  side: THREE.BackSide,
});
export const OUTLINE = outlineMat;

// 메시 + 외곽선 한 번에 (다른 3D 파일도 쓰는 공용 도구 — 모양 바꾸지 말 것)
export function part(geo, color, { pos = [0, 0, 0], rot = [0, 0, 0], scale = [1, 1, 1], outline = true, shadow = true, mat = null } = {}) {
  const g = new THREE.Group();
  const m = new THREE.Mesh(geo, mat || toon(color));
  m.castShadow = shadow;
  g.add(m);
  if (outline) { const o = new THREE.Mesh(geo, outlineMat); g.add(o); }
  g.position.set(...pos); g.rotation.set(...rot); g.scale.set(...scale);
  return g;
}


const ELC = {
  fire: '#ff7a4d', water: '#4db3ff', leaf: '#5fcf6a', elec: '#f5c518', earth: '#b4804e', ice: '#7fd6f5', wind: '#5fd3bf', light: '#f2c94c', dark: '#6b5bb5', star: '#8a6bff',
  metal: '#8c97ab', poison: '#a35fd6', crystal: '#56b8e8', sound: '#ff8fc8', time: '#3fb6a8', ghost: '#9aa8f0', sweet: '#ff86ad', flower: '#f07fb0', rainbow: '#c084fc', steam: '#c0874f',
};
const H = 1.75;   // 1단계 판 높이 (예전 3D 몽몽이 키와 비슷하게)

// ---------- 그림 불러오기 (같은 그림은 한 번만) ----------
const texCache = new Map();
const loader = new THREE.TextureLoader();
function texOf(url) {
  if (texCache.has(url)) return texCache.get(url);
  const t = loader.load(url, (tx) => { tx.userData.ready = true; for (const f of tx.userData.wait || []) f(); tx.userData.wait = []; });
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.userData.wait = [];
  texCache.set(url, t); return t;
}
/** 그림이 다 오면 가로:세로 비율 맞추기 */
function whenReady(t, fn) { if (t.image && t.image.width) fn(); else t.userData.wait.push(fn); }

// ---------- 빛·그림자 그림 (캔버스로 한 번 만들어 같이 씀) ----------
const radCache = new Map();
function radial(color, inner = 0.0, alpha = 1) {
  const k = color + inner + alpha;
  if (radCache.has(k)) return radCache.get(k);
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d'), gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  const rgba = (a) => { const n = parseInt(color.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; };
  gr.addColorStop(0, rgba(alpha)); gr.addColorStop(Math.max(0.01, inner), rgba(alpha * 0.85)); gr.addColorStop(1, rgba(0));
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; radCache.set(k, t); return t;
}
const emojiCache = new Map();
function emojiTex(e) {
  if (emojiCache.has(e)) return emojiCache.get(e);
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d'); g.font = '100px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
  g.fillText(e, 64, 70);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; emojiCache.set(e, t); return t;
}
const SHADOW_GEO = new THREE.CircleGeometry(0.5, 24);
let shadowMat = null;

/* ---------- 몽몽이 한 마리 ---------- */
export function buildMonster(m) {
  const root = new THREE.Group();
  const holder = new THREE.Group(); holder.scale.setScalar(m.scale || 1); root.add(holder);
  const body = new THREE.Group(); holder.add(body);
  const st = m.stage == null ? 1 : m.stage, color = ELC[m.el] || '#ffffff';
  // 발밑 그림자
  if (!shadowMat) shadowMat = new THREE.MeshBasicMaterial({ map: radial('#1b1f3b', 0.2, 0.55), transparent: true, depthWrite: false });
  const sh = new THREE.Mesh(SHADOW_GEO, shadowMat); sh.rotation.x = -Math.PI / 2; sh.position.y = 0.015; sh.scale.set(1.5, 1.1, 1); holder.add(sh);
  // 단계 빛 (그림 뒤)
  const fx = [];
  if (st !== 1) {
    const gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: radial(st === 0 ? '#ffe680' : color, 0.25, st === 0 ? 0.95 : 0.7), transparent: true, depthWrite: false }));
    gl.center.set(0.5, 0.42); gl.scale.setScalar(st === 2 ? 1.9 : 2.4); gl.position.y = 0.02; gl.renderOrder = 1; body.add(gl);
    gl.userData.glow = true; fx.push(gl);
    // 반짝이 점 (속성색) — 판 둘레를 빙글빙글
    const n = st === 2 ? 4 : 6;
    for (let i = 0; i < n; i++) {
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: radial(st === 0 ? '#fff4b0' : '#ffffff', 0.15, 1), color: st === 0 ? 0xffffff : new THREE.Color(color), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
      sp.scale.setScalar(0.18); sp.userData = { orb: true, a: (i / n) * Math.PI * 2, r: 0.75, y0: 0.4 + (i % 3) * 0.35 }; sp.renderOrder = 3; body.add(sp); fx.push(sp);
    }
  }
  // 그림 판
  const tex = texOf(m.img || 'assets/mons/star4.webp');
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, alphaTest: 0.08, depthWrite: true });
  const spr = new THREE.Sprite(mat); spr.center.set(0.5, 0.02); spr.renderOrder = 2;
  spr.scale.set(H, H, 1);
  whenReady(tex, () => { const a = tex.image.width / tex.image.height; spr.scale.set(H * Math.min(1.25, a), H * Math.min(1.25, a) / a, 1); root.userData.height = spr.scale.y * (m.scale || 1) + 0.2; });
  body.add(spr);
  // 3단계·레전드 왕관
  if (st === 3 || st === 0) {
    const cr = new THREE.Sprite(new THREE.SpriteMaterial({ map: emojiTex('👑'), transparent: true, depthWrite: false }));
    cr.scale.setScalar(0.48); cr.position.set(0, H + 0.12, 0.01); cr.renderOrder = 4; body.add(cr); body.userData.crown = cr;
    whenReady(tex, () => { cr.position.y = spr.scale.y + 0.12; });
  }
  root.userData = { mon: m, body, sprite: spr, fx, t: Math.random() * 10, height: H * (m.scale || 1) + 0.2, headY: H * 0.7 * (m.scale || 1), headR: 0.5 };
  return root;
}

// 숨쉬기(통통) + 살랑 + 빛 깜빡 + 반짝이 돌기
export function animateMonster(g, dt) {
  const u = g.userData; if (!u?.body) return;
  u.t += dt;
  const s = 1 + Math.sin(u.t * 3) * 0.035;
  u.body.scale.set(1 / Math.sqrt(s), s, 1);
  if (u.sprite) u.sprite.material.rotation = Math.sin(u.t * 1.4) * 0.035;
  if (u.body.userData.crown) u.body.userData.crown.position.x = Math.sin(u.t * 1.4) * 0.04;
  for (const e of u.fx || []) {
    const d = e.userData;
    if (d.glow) { e.material.opacity = 0.75 + Math.sin(u.t * 2.2) * 0.2; continue; }
    if (d.orb) { const a = d.a + u.t * 1.1; e.position.set(Math.cos(a) * d.r, d.y0 + Math.sin(u.t * 2 + d.a) * 0.15, Math.sin(a) * d.r * 0.6); e.material.opacity = 0.6 + Math.sin(u.t * 5 + d.a * 3) * 0.4; }
  }
}

export function disposeGroup(g) {
  g.traverse(o => { if (o.isSprite && o.material && !o.material.map?.userData?.shared) o.material.dispose(); });
}

// 카드 그림: 이제 그림판 그림 그대로 (app.js 는 m.img 를 바로 씀 — 예전 이름 호환용)
export function monsterThumb(m) { return m.img || ''; }
