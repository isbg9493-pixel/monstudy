// 몽몽이 3D 절차 생성 (2026-12 판타지 야수판) — 툰 셰이딩 + 외곽선(노멀 밀어내기) + 부품 조립
// 모습: 큰 머리 + 작은 몸의 귀여운 '야수' — 사자·늑대·호랑이·여우·곰·용·도마뱀·상어·도깨비(8종)
//       속성 효과(fx): flame 불꽃 · ice 얼음 결정 · bubble 물방울 · leaf 잎사귀 · rock 바위 · bolt 번개 · shadow 그림자
// 단계: 1단계 = 머리가 더 크고 순한 얼굴, 2단계 = 송곳니·목걸이·효과 더, 3단계 = 날개(용·도깨비) 또는 어깨 갑옷 + 이마 보석
// 모두 오리지널 디자인(기존 게임 캐릭터를 따라 만들지 않는다).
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

const SPH = new THREE.SphereGeometry(1, 28, 20);
const CONE = new THREE.ConeGeometry(1, 1, 18);
const CYL = new THREE.CylinderGeometry(1, 1, 1, 16);
const TRI = new THREE.ConeGeometry(1, 1, 3);
const OCT = new THREE.OctahedronGeometry(1, 0);
const ROCK = new THREE.DodecahedronGeometry(1, 0);
const BOX = new THREE.BoxGeometry(1, 1, 1);
const HALF = new THREE.SphereGeometry(1, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2);
function starGeo(r1 = 1, r2 = 0.45, depth = 0.35) {
  const s = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 ? r2 : r1, a = (i / 10) * Math.PI * 2 + Math.PI / 2;
    i ? s.lineTo(Math.cos(a) * r, Math.sin(a) * r) : s.moveTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelSize: 0.08, bevelThickness: 0.08, bevelSegments: 2 });
  g.center(); g.computeVertexNormals();
  return g;
}
const STAR = starGeo();
// 번개 모양 (지그재그 판)
function boltGeo() {
  const s = new THREE.Shape();
  [[0.15, 1], [-0.35, 0.05], [0.02, 0.05], [-0.18, -1], [0.38, 0.12], [0.02, 0.12], [0.3, 1]].forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)));
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.12, bevelEnabled: false }); g.center(); g.computeVertexNormals();
  return g;
}
const BOLT = boltGeo();
// 날개 판 (박쥐·용 날개)
function wingGeo() {
  const s = new THREE.Shape();
  s.moveTo(0, 0); s.lineTo(0.35, 0.75); s.lineTo(1.0, 0.95); s.quadraticCurveTo(0.85, 0.6, 1.0, 0.45);
  s.quadraticCurveTo(0.75, 0.3, 0.85, 0.05); s.quadraticCurveTo(0.55, 0.0, 0.55, -0.2); s.quadraticCurveTo(0.3, -0.1, 0, 0);
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.05, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.02, bevelSegments: 1 });
  g.computeVertexNormals();
  return g;
}
const WING = wingGeo();
const SHARED = [SPH, CONE, CYL, TRI, OCT, ROCK, BOX, HALF, STAR, BOLT, WING];

const shade = (hex, k) => new THREE.Color(hex).multiplyScalar(k).getStyle();
const EL_COLOR = { fire: '#ff9f2e', water: '#5ec4ff', leaf: '#6cc24a', star: '#ffe066' };
const FX_COLOR = { flame: '#ff9f2e', ice: '#9fe6ff', bubble: '#8fdcff', leaf: '#6cc24a', rock: '#a89070', bolt: '#ffe14a', shadow: '#b46bff' };

/* ---------- 얼굴 부품 ---------- */
// 눈: 위로 치켜뜬 날카로운 눈(1단계는 둥글고 큼) + 눈썹. 그림자 속성은 빛나는 눈
function addEyes(H, m, { y = 0.08, x = 0.21, z = 0.46, tilt = 0.28 } = {}) {
  const baby = m.stage === 1, shadow = m.fx === 'shadow';
  for (const sx of [-1, 1]) {
    const eye = new THREE.Group();
    eye.position.set(sx * x, y, z);
    eye.rotation.set(0, sx * 0.3, sx * (baby ? 0.1 : tilt));   // 바깥 눈꼬리가 올라간 '용감한' 눈
    if (shadow) {
      eye.add(part(SPH, m.ec, { scale: [0.11, baby ? 0.08 : 0.06, 0.05], outline: false, mat: glow(m.ec) }));
    } else {
      eye.add(part(SPH, '#ffffff', { scale: [0.13, baby ? 0.125 : 0.1, 0.05], outline: true }));
      eye.add(part(SPH, m.ec, { pos: [sx * -0.015, -0.005, 0.035], scale: [0.085, baby ? 0.095 : 0.08, 0.03], outline: false }));
      eye.add(part(SPH, OUT, { pos: [sx * -0.015, -0.005, 0.055], scale: [baby ? 0.045 : 0.026, baby ? 0.06 : 0.068, 0.02], outline: false }));
      eye.add(part(SPH, '#ffffff', { pos: [sx * -0.03 + 0.02, 0.03, 0.07], scale: [0.022, 0.022, 0.012], outline: false, mat: glow('#ffffff') }));
    }
    eye.userData = { eye: true, baseY: 1 };
    H.add(eye);
    // 눈썹 (안쪽이 내려간 '용감한' 눈썹)
    H.add(part(BOX, m.c3, { pos: [sx * (x + 0.01), y + (baby ? 0.13 : 0.1), z + 0.02], rot: [0, sx * 0.3, sx * (baby ? 0.12 : 0.45)], scale: [0.18, 0.04, 0.05], outline: false }));
  }
}
// 코·입·송곳니
function addMouth(H, { y = -0.13, z = 0.6, nose = 0.07, fangs = true, open = false, c = OUT } = {}) {
  H.add(part(SPH, c, { pos: [0, y + 0.08, z], scale: [nose, nose * 0.7, nose * 0.6], outline: false }));
  if (open) {
    H.add(part(SPH, '#5a1d2a', { pos: [0, y - 0.07, z - 0.04], scale: [0.13, 0.07, 0.05], outline: false }));
    H.add(part(SPH, '#ff6b8a', { pos: [0, y - 0.1, z - 0.02], scale: [0.07, 0.03, 0.03], outline: false }));
  } else {
    const mo = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.016, 6, 14, Math.PI), glow('#1b1f3b'));
    mo.rotation.z = Math.PI; mo.position.set(0, y - 0.01, z - 0.01); mo.scale.set(1.3, 0.8, 1); H.add(mo);
  }
  if (fangs) for (const sx of [-1, 1]) H.add(part(CONE, '#ffffff', { pos: [sx * 0.065, y - (open ? 0.05 : 0.05), z - 0.005], rot: [Math.PI, 0, 0], scale: [0.025, 0.07, 0.025], outline: false }));
}
// 원뿔로 만든 털 고리 (사자 갈기·늑대 목털)
function furRing(G, n, r, from, to, colors, { z = -0.15, len = 0.36, w = 0.2, sy = 1, tip = null } = {}) {
  for (let i = 0; i < n; i++) {
    const a = from + ((to - from) * (i + 0.5)) / n;
    const col = colors[i % colors.length];
    const p = part(CONE, col, { pos: [Math.cos(a) * r, Math.sin(a) * r * sy, z], rot: [0, 0, a - Math.PI / 2], scale: [w, len, w] });
    G.add(p);
    if (tip) G.add(part(CONE, tip, { pos: [Math.cos(a) * (r + len * 0.32), Math.sin(a) * (r + len * 0.32) * sy, z + 0.03], rot: [0, 0, a - Math.PI / 2], scale: [w * 0.45, len * 0.45, w * 0.45], outline: false }));
  }
}


/* ---------- 🐼 귀여운 동물 (2026-12 추가): 둥근 눈·발그레 볼·작은 입, 2단계 속성 장식, 3단계 왕관 ---------- */
export const CUTE = ['panda', 'rabbit', 'frog', 'pig', 'monkey', 'deer', 'raccoon', 'cat', 'dog', 'penguin', 'chick', 'owl', 'koala', 'hippo', 'turtle', 'unicorn', 'whale', 'slime', 'spirit'];
const isCute = k => CUTE.includes(k);
function cuteEyes(H, m, { y = 0.06, x = 0.2, z = 0.47, s = 1 } = {}) {
  for (const sx of [-1, 1]) {
    const eye = new THREE.Group(); eye.position.set(sx * x, y, z); eye.rotation.y = sx * 0.3;
    if (m.fx === 'shadow' && m.kind === 'cat') eye.add(part(SPH, m.ec, { scale: [0.09 * s, 0.1 * s, 0.04], outline: false, mat: glow(m.ec) }));
    else eye.add(part(SPH, OUT, { scale: [0.085 * s, 0.1 * s, 0.05], outline: false }));
    eye.add(part(SPH, '#ffffff', { pos: [0.025 * s, 0.035 * s, 0.04], scale: [0.03 * s, 0.03 * s, 0.015], outline: false, mat: glow('#ffffff') }));
    eye.add(part(SPH, '#ffffff', { pos: [-0.02 * s, -0.03 * s, 0.04], scale: [0.014 * s, 0.014 * s, 0.01], outline: false, mat: glow('#ffffff') }));
    eye.userData = { eye: true, baseY: 1 };
    H.add(eye);
    H.add(part(SPH, '#ff9fb8', { pos: [sx * (x + 0.1), y - 0.13, z - 0.06], rot: [0, sx * 0.5, 0], scale: [0.09, 0.05, 0.03], outline: false, mat: glow('#ffb3c7', 0.85) }));
  }
}
// 'ω' 모양 작은 입
function cuteMouth(H, y, z, w = 1) {
  for (const sx of [-1, 1]) {
    const mo = new THREE.Mesh(new THREE.TorusGeometry(0.035 * w, 0.012, 6, 12, Math.PI), glow('#1b1f3b'));
    mo.rotation.z = Math.PI; mo.position.set(sx * 0.035 * w, y, z); H.add(mo);
  }
}
// 2단계부터 머리 위 속성 장식 (불꽃·물방울·새싹·별)
function topper(H, el, y, big) {
  const k = big ? 1.25 : 1;
  if (el === 'fire') { H.add(part(CONE, '#ff7a2e', { pos: [0, y + 0.1 * k, 0], scale: [0.12 * k, 0.28 * k, 0.12 * k] })); H.add(part(CONE, '#ffe066', { pos: [0, y + 0.06 * k, 0.05], scale: [0.06 * k, 0.15 * k, 0.06 * k], outline: false, mat: glow('#ffe066') })); }
  else if (el === 'water') { H.add(part(SPH, '#7fd8ff', { pos: [0, y + 0.06 * k, 0], scale: [0.1 * k, 0.1 * k, 0.1 * k] })); H.add(part(CONE, '#7fd8ff', { pos: [0, y + 0.18 * k, 0], scale: [0.07 * k, 0.14 * k, 0.07 * k], outline: false })); }
  else if (el === 'leaf') { H.add(part(CYL, '#4f9e3a', { pos: [0, y + 0.05, 0], scale: [0.025, 0.12, 0.025], outline: false })); for (const sx of [-1, 1]) H.add(part(SPH, '#7ed957', { pos: [sx * 0.09 * k, y + 0.12 * k, 0], rot: [0, 0, sx * 0.5], scale: [0.11 * k, 0.05 * k, 0.07 * k] })); }
  else H.add(part(STAR, '#ffd23f', { pos: [0, y + 0.1 * k, 0], scale: [0.12 * k, 0.12 * k, 0.12 * k] }));
}
function crown(H, y) {
  const g = new THREE.Group(); g.position.set(0, y, -0.02); g.rotation.x = -0.15;
  g.add(part(new THREE.CylinderGeometry(1, 1, 1, 18, 1, true), '#ffc21a', { scale: [0.2, 0.1, 0.2], mat: new THREE.MeshToonMaterial({ color: '#ffc21a', gradientMap: toonGrad(), side: THREE.DoubleSide }) }));
  for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; g.add(part(CONE, '#ffc21a', { pos: [Math.sin(a) * 0.18, 0.1, Math.cos(a) * 0.18], scale: [0.045, 0.1, 0.045] })); }
  g.add(part(SPH, '#ff4f7a', { pos: [0, 0.01, 0.2], scale: [0.035, 0.035, 0.025], outline: false }));
  H.add(g);
}
function buildCuteHead(m, ctx) {
  const H = new THREE.Group(), { c1, c2, c3 } = m, k = m.kind;
  let top = 0.5;   // 머리 꼭대기 높이 (장식 자리)
  if (k === 'slime' || k === 'spirit') {
    // 몸이 곧 얼굴: 물방울(슬라임)·불꽃(정령) 모양
    H.add(part(SPH, c1, { pos: [0, -0.1, 0], scale: [0.6, 0.5, 0.55] }));
    H.add(part(SPH, c2, { pos: [-0.2, 0.12, 0.35], scale: [0.12, 0.08, 0.06], outline: false, mat: glow(c2, 0.8) }));
    if (k === 'spirit') { for (const [x, h] of [[0, 0.55], [-0.28, 0.35], [0.28, 0.35]]) H.add(part(CONE, x ? c3 : c1, { pos: [x, 0.3 + h * 0.4, -0.05], rot: [0, 0, -x], scale: [0.2, h, 0.2] })); H.add(part(CONE, '#ffe066', { pos: [0, 0.4, 0.1], scale: [0.1, 0.3, 0.1], outline: false, mat: glow('#ffe066') })); top = 0.95; }
    else { H.add(part(CONE, c1, { pos: [0, 0.42, -0.02], scale: [0.18, 0.32, 0.18] })); top = 0.6; }
    cuteEyes(H, m, { y: 0.0, x: 0.19, z: 0.52, s: 1.15 }); cuteMouth(H, -0.14, 0.55);
    ctx.R = 0.68; ctx.top = top; return H;
  }
  // 머리 모양
  const hs = k === 'frog' ? [0.6, 0.45, 0.5] : k === 'hippo' ? [0.58, 0.5, 0.52] : k === 'penguin' || k === 'chick' || k === 'owl' ? [0.55, 0.52, 0.5] : [0.56, 0.5, 0.5];
  H.add(part(SPH, c1, { scale: hs }));
  // 얼굴 판·무늬
  if (k === 'panda') for (const sx of [-1, 1]) H.add(part(SPH, c3, { pos: [sx * 0.2, 0.05, 0.4], rot: [0, 0, sx * 0.5], scale: [0.13, 0.16, 0.08], outline: false }));
  if (k === 'raccoon') { H.add(part(SPH, c3, { pos: [0, 0.06, 0.4], scale: [0.42, 0.12, 0.1], outline: false })); H.add(part(SPH, c2, { pos: [0, -0.15, 0.4], scale: [0.25, 0.14, 0.1], outline: false })); }
  if (k === 'monkey') { for (const sx of [-1, 1]) H.add(part(SPH, c2, { pos: [sx * 0.15, 0.06, 0.38], scale: [0.18, 0.2, 0.12], outline: false })); H.add(part(SPH, c2, { pos: [0, -0.13, 0.4], scale: [0.26, 0.16, 0.12], outline: false })); }
  if (k === 'penguin') H.add(part(SPH, c2, { pos: [0, -0.06, 0.26], scale: [0.4, 0.34, 0.26], outline: false }));
  if (k === 'owl') for (const sx of [-1, 1]) H.add(part(SPH, c2, { pos: [sx * 0.19, 0.05, 0.38], scale: [0.18, 0.18, 0.1], outline: false }));
  if (k === 'koala' || k === 'dog' || k === 'cat' || k === 'rabbit' || k === 'deer' || k === 'unicorn') H.add(part(SPH, c2, { pos: [0, -0.15, 0.4], scale: [0.2, 0.13, 0.1], outline: false }));
  if (k === 'turtle') for (const [x, y] of [[0, 0.32], [-0.22, 0.24], [0.22, 0.24]]) H.add(part(SPH, shade(c1, 0.8), { pos: [x, y, 0.3], scale: [0.08, 0.06, 0.04], outline: false }));
  // 눈
  if (k === 'frog') { for (const sx of [-1, 1]) H.add(part(SPH, c1, { pos: [sx * 0.24, 0.38, 0.12], scale: [0.17, 0.17, 0.16] })); cuteEyes(H, m, { y: 0.4, x: 0.24, z: 0.27, s: 1.05 }); }
  else cuteEyes(H, m, { y: k === 'owl' ? 0.06 : 0.05, x: k === 'owl' ? 0.19 : 0.2, z: k === 'penguin' ? 0.53 : 0.46 });
  // 코·부리·입
  if (k === 'pig' || k === 'hippo') {
    const big = k === 'hippo';
    H.add(part(SPH, big ? c2 : c3, { pos: [0, -0.14, 0.45], scale: big ? [0.32, 0.2, 0.18] : [0.16, 0.12, 0.08] }));
    for (const sx of [-1, 1]) H.add(part(SPH, shade(big ? c2 : c3, 0.55), { pos: [sx * (big ? 0.12 : 0.05), -0.11, big ? 0.62 : 0.53], scale: [0.03, 0.04, 0.02], outline: false }));
    if (!big) cuteMouth(H, -0.27, 0.46, 0.8);
  } else if (k === 'penguin' || k === 'chick' || k === 'owl') {
    H.add(part(CONE, c3, { pos: [0, -0.08, k === 'penguin' ? 0.58 : 0.53], rot: [Math.PI / 2, 0, 0], scale: [0.07, 0.14, 0.05] }));
  } else if (k === 'whale') {
    const mo = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.015, 6, 20, Math.PI), glow('#1b1f3b')); mo.rotation.z = Math.PI; mo.position.set(0, -0.12, 0.45); H.add(mo);
    H.add(part(SPH, c2, { pos: [0, -0.25, 0.25], scale: [0.45, 0.2, 0.3], outline: false }));
  } else if (k === 'frog') {
    const mo = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.015, 6, 20, Math.PI), glow('#1b1f3b')); mo.rotation.z = Math.PI; mo.position.set(0, -0.08, 0.48); H.add(mo);
  } else {
    H.add(part(SPH, k === 'koala' ? '#3a3f48' : OUT, { pos: [0, -0.09, 0.5], scale: k === 'koala' ? [0.1, 0.08, 0.06] : [0.045, 0.035, 0.03], outline: false }));
    cuteMouth(H, -0.16, 0.48);
  }
  // 귀·뿔·볏
  for (const sx of [-1, 1]) {
    if (k === 'panda' || k === 'koala' || k === 'monkey' || k === 'hippo') {
      const s = k === 'koala' ? 0.2 : k === 'hippo' ? 0.09 : 0.13, ex = k === 'monkey' ? 0.55 : 0.38, ey = k === 'monkey' ? 0.02 : 0.38;
      H.add(part(SPH, k === 'panda' ? c3 : c1, { pos: [sx * ex, ey, -0.04], scale: [s, s, 0.07] }));
      if (k !== 'panda') H.add(part(SPH, c2, { pos: [sx * ex, ey, 0.0], scale: [s * 0.55, s * 0.55, 0.04], outline: false }));
    } else if (k === 'rabbit') {
      H.add(part(SPH, c1, { pos: [sx * 0.18, 0.66, -0.05], rot: [0, 0, -sx * 0.12], scale: [0.11, 0.33, 0.08] }));
      H.add(part(SPH, c3, { pos: [sx * 0.18, 0.66, 0.01], rot: [0, 0, -sx * 0.12], scale: [0.055, 0.24, 0.04], outline: false }));
    } else if (k === 'cat' || k === 'raccoon' || k === 'unicorn') {
      H.add(part(CONE, c1, { pos: [sx * 0.32, 0.43, -0.04], rot: [0, 0, -sx * 0.35], scale: [0.14, 0.22, 0.08] }));
      H.add(part(CONE, '#ffb3c7', { pos: [sx * 0.32, 0.42, 0.0], rot: [0, 0, -sx * 0.35], scale: [0.07, 0.13, 0.04], outline: false }));
    } else if (k === 'dog') {
      H.add(part(SPH, c3, { pos: [sx * 0.5, 0.12, -0.02], rot: [0, 0, sx * 0.35], scale: [0.12, 0.26, 0.08] }));
    } else if (k === 'deer') {
      H.add(part(SPH, c1, { pos: [sx * 0.45, 0.2, -0.04], rot: [0, 0, -sx * 1.0], scale: [0.08, 0.16, 0.05] }));
      // 작은 뿔 (가지 두 개)
      H.add(part(CYL, c3, { pos: [sx * 0.2, 0.55, -0.05], rot: [0, 0, -sx * 0.25], scale: [0.03, 0.22, 0.03] }));
      H.add(part(CYL, c3, { pos: [sx * 0.29, 0.62, -0.05], rot: [0, 0, -sx * 0.9], scale: [0.025, 0.14, 0.025] }));
      if (m.fx === 'leaf') H.add(part(SPH, '#ff9fcf', { pos: [sx * 0.24, 0.7, -0.03], scale: [0.05, 0.05, 0.05] }));
    } else if (k === 'owl') {
      H.add(part(CONE, c1, { pos: [sx * 0.32, 0.48, -0.03], rot: [0, 0, -sx * 0.5], scale: [0.1, 0.2, 0.06] }));
    } else if (k === 'chick') {
      if (sx === 1) for (let i = -1; i <= 1; i++) H.add(part(SPH, c1, { pos: [i * 0.06, 0.55, 0], rot: [0, 0, -i * 0.5], scale: [0.04, 0.12, 0.04] }));
    }
  }
  if (k === 'unicorn') {
    // 뿔 + 무지개 갈기
    H.add(part(CONE, '#ffd23f', { pos: [0, 0.62, 0.12], rot: [0.25, 0, 0], scale: [0.07, 0.3, 0.07] }));
    ['#ff8ad8', '#b48cff', '#7fd8ff', '#9be26f'].forEach((c, i) => H.add(part(SPH, c, { pos: [-0.05 - i * 0.07, 0.45 - i * 0.12, -0.32 + i * 0.02], rot: [0.4, 0, 0.3], scale: [0.11, 0.07, 0.15] })));
    top = 0.78;
  }
  if (k === 'whale') { H.add(part(SPH, '#c8efff', { pos: [0, 0.62, -0.05], scale: [0.06, 0.12, 0.06], outline: false, mat: glow('#c8efff', 0.8) })); for (const sx of [-1, 1]) H.add(part(SPH, '#c8efff', { pos: [sx * 0.1, 0.7, -0.05], scale: [0.05, 0.05, 0.05], outline: false, mat: glow('#c8efff', 0.8) })); }
  if (k === 'rabbit') top = 0.9; else if (k === 'deer') top = 0.6; else if (k === 'frog') top = 0.55;
  ctx.R = k === 'rabbit' ? 0.72 : 0.64; ctx.top = top;
  return H;
}
/** 귀여운 동물의 몸 쪽 부품 (날개 팔·등껍질·꼬리) */
function cuteBody(B, m, tw, torsoY, th) {
  const { c1, c2, c3 } = m, k = m.kind;
  const T = new THREE.Group(); T.position.set(0, torsoY - th * 0.4, -tw * 0.8); B.add(T);
  if (k === 'turtle') B.add(part(HALF, c3, { pos: [0, torsoY - 0.05, -0.12], rot: [-1.2, 0, 0], scale: [tw * 1.05, 0.35, tw * 1.05] }));
  if (k === 'pig') T.add(part(new THREE.TorusGeometry(0.07, 0.025, 6, 14, Math.PI * 1.6), c3, { pos: [0, 0.05, -0.03] }));
  if (k === 'rabbit' || k === 'deer' || k === 'koala' || k === 'panda' || k === 'hippo') T.add(part(SPH, k === 'deer' || k === 'rabbit' ? c2 : k === 'panda' ? c3 : c1, { scale: [0.1, 0.1, 0.1] }));
  if (k === 'cat' || k === 'monkey') T.add(part(CYL, c1, { pos: [0, 0.25, -0.12], rot: [-0.6, 0, 0], scale: [0.045, 0.5, 0.045] }));
  if (k === 'monkey') T.add(part(new THREE.TorusGeometry(0.09, 0.04, 6, 14, Math.PI * 1.4), c1, { pos: [0, 0.52, -0.28], rot: [0, Math.PI / 2, 0] }));
  if (k === 'dog') T.add(part(SPH, c1, { pos: [0, 0.12, -0.05], rot: [-0.7, 0, 0], scale: [0.07, 0.18, 0.07] }));
  if (k === 'raccoon') { T.add(part(SPH, c1, { pos: [0, 0.2, -0.2], rot: [-1.0, 0, 0], scale: [0.14, 0.34, 0.14] })); for (const d of [0.1, 0.25]) T.add(part(CYL, c3, { pos: [0, 0.2 + (d - 0.17) * 0.55, -0.2 - (d - 0.17) * 0.85], rot: [-1.0, 0, 0], scale: [0.15, 0.05, 0.15], outline: false })); }
  if (k === 'unicorn') T.add(part(SPH, '#ff8ad8', { pos: [0, 0.1, -0.12], rot: [-0.8, 0, 0], scale: [0.1, 0.25, 0.1] }));
  if (k === 'whale') T.add(part(TRI, c1, { pos: [0, 0.1, -0.12], rot: [0, Math.PI / 2, 0.4], scale: [0.3, 0.28, 0.05] }));
  return T;
}

/* ---------- 머리 (종류별) ---------- */
function buildHead(m, ctx) {
  if (isCute(m.kind)) return buildCuteHead(m, ctx);
  const H = new THREE.Group();
  const { c1, c2, c3 } = m, st = m.stage || 2, kind = m.kind;
  const fangs = st >= 2 || st === 0, open = st === 3 || st === 0;
  const R = [0.56, 0.5, 0.5];
  if (kind === 'shark') {
    // 상어: 머리가 앞으로 뾰족, 아래턱은 흰색, 이빨 한 줄, 등지느러미
    H.add(part(SPH, c1, { scale: [0.52, 0.5, 0.62] }));
    H.add(part(SPH, c2, { pos: [0, -0.2, 0.12], scale: [0.44, 0.28, 0.52], outline: false }));
    H.add(part(SPH, '#4a1426', { pos: [0, -0.18, 0.5], scale: [0.26, 0.08, 0.1], outline: false }));
    for (let i = -3; i <= 3; i++) H.add(part(CONE, '#ffffff', { pos: [i * 0.065, -0.13, 0.56 - Math.abs(i) * 0.02], rot: [Math.PI, 0, 0], scale: [0.025, 0.06, 0.025], outline: false }));
    for (let i = -2; i <= 2; i++) H.add(part(CONE, '#ffffff', { pos: [i * 0.07, -0.23, 0.54 - Math.abs(i) * 0.02], scale: [0.022, 0.05, 0.022], outline: false }));
    addEyes(H, m, { y: 0.1, x: 0.22, z: 0.5 });
    H.add(part(TRI, c1, { pos: [0, 0.55, -0.2], rot: [-0.5, 0, 0], scale: [0.3, 0.5, 0.08] }));
    for (const sx of [-1, 1]) for (let i = 0; i < 3; i++) H.add(part(BOX, shade(c1, 0.7), { pos: [sx * 0.43, -0.02 - i * 0.07, 0.15 - i * 0.02], rot: [0, sx * 0.9, 0], scale: [0.12, 0.018, 0.02], outline: false }));
    ctx.R = 0.62; return H;
  }
  if (kind === 'dragon' || kind === 'lizard') {
    H.add(part(SPH, c1, { scale: R }));
    // 주둥이 + 아래턱 + 콧구멍 + 이빨
    H.add(part(SPH, c1, { pos: [0, -0.08, 0.38], scale: [0.3, 0.22, 0.34] }));
    H.add(part(SPH, shade(c2, 0.92), { pos: [0, -0.2, 0.36], scale: [0.22, 0.07, 0.28], outline: false }));
    for (const sx of [-1, 1]) H.add(part(SPH, OUT, { pos: [sx * 0.08, 0.02, 0.7], scale: [0.03, 0.02, 0.02], outline: false }));
    if (open) H.add(part(SPH, '#5a1d2a', { pos: [0, -0.17, 0.55], scale: [0.18, 0.05, 0.14], outline: false }));
    if (fangs) for (const sx of [-1, 1]) for (const zz of [0.6, 0.48]) H.add(part(CONE, '#ffffff', { pos: [sx * 0.13, -0.17, zz], rot: [Math.PI, 0, 0], scale: [0.02, 0.06, 0.02], outline: false }));
    addEyes(H, m, { y: 0.14, x: 0.24, z: 0.4, tilt: 0.35 });
    // 볼 지느러미(뺨 장식)
    for (const sx of [-1, 1]) H.add(part(TRI, m.sea ? c2 : c3, { pos: [sx * 0.5, -0.02, -0.08], rot: [0, 0, -sx * 1.75], scale: [0.16, 0.34, 0.05] }));
    if (m.sea) {
      // 바다 용: 뿔 대신 커다란 귀 지느러미 두 장
      for (const sx of [-1, 1]) H.add(part(TRI, c2, { pos: [sx * 0.36, 0.42, -0.12], rot: [-0.5, 0, -sx * 0.7], scale: [0.2, 0.5, 0.05] }));
    } else if (kind === 'dragon') {
      // 뒤로 휘는 뿔(마디 3개)
      const hc = m.fx === 'leaf' ? '#8a5a2b' : c3;
      for (const sx of [-1, 1]) {
        // 앞에서도 잘 보이게: 위·바깥으로 솟았다가 끝이 뒤로 휜다
        let px = sx * 0.27, py = 0.36, pz = 0.02, ang = -0.15;
        const n = st === 1 ? 2 : 3;
        for (let i = 0; i < n; i++) {
          const s = 0.11 - i * 0.025;
          H.add(part(CONE, hc, { pos: [px, py, pz], rot: [ang, 0, -sx * 0.35], scale: [s, 0.26, s] }));
          py += Math.cos(ang) * 0.17; pz -= Math.sin(-ang) * 0.17; px += sx * 0.06; ang -= 0.5;
        }
        if (m.fx === 'leaf') H.add(part(SPH, '#6cc24a', { pos: [sx * 0.3, 0.62, -0.25], scale: [0.14, 0.06, 0.1], rot: [0.4, 0, sx * 0.4] }));
      }
    }
    // 머리 위 가시 볏
    const crest = m.fx === 'leaf' ? '#6cc24a' : m.fx === 'ice' ? '#bfefff' : c2;
    for (let i = 0; i < (st === 1 ? 2 : 4); i++) H.add(part(CONE, crest, { pos: [0, 0.48 - i * 0.12, -0.1 - i * 0.16], rot: [-0.6 - i * 0.25, 0, 0], scale: [0.07, 0.2 - i * 0.02, 0.07] }));
    ctx.R = 0.7; return H;
  }
  if (kind === 'demon') {
    // 도깨비·그림자: 둥근 머리 + 큰 뿔 + 빛나는 눈 + 톱니 웃음
    H.add(part(SPH, c1, { scale: [0.55, 0.52, 0.5] }));
    H.add(part(SPH, shade(c1, 0.75), { pos: [0, 0.15, -0.05], scale: [0.6, 0.45, 0.52] })); // 두건처럼 어두운 윗머리
    addEyes(H, { ...m, fx: 'shadow' }, { y: 0.02, x: 0.2, z: 0.46, tilt: 0.4 });
    H.add(part(SPH, '#2a0f2a', { pos: [0, -0.2, 0.42], scale: [0.2, 0.06, 0.06], outline: false }));
    for (let i = -2; i <= 2; i++) H.add(part(CONE, '#ffffff', { pos: [i * 0.07, -0.17, 0.46], rot: [Math.PI, 0, 0], scale: [0.022, 0.05, 0.02], outline: false, mat: glow('#ffffff') }));
    for (const sx of [-1, 1]) {
      H.add(part(CONE, c3, { pos: [sx * 0.32, 0.45, 0], rot: [0.1, 0, -sx * 0.55], scale: [0.12, 0.42, 0.12] }));
      H.add(part(CONE, c3, { pos: [sx * 0.5, 0.7, 0.03], rot: [-0.2, 0, -sx * 0.15], scale: [0.07, 0.25, 0.07] }));
      H.add(part(CONE, c1, { pos: [sx * 0.52, 0.05, -0.05], rot: [0, 0, -sx * 1.4], scale: [0.09, 0.3, 0.07] }));
    }
    if (m.fx === 'flame') H.add(part(CONE, '#ff9f2e', { pos: [0, 0.6, 0], scale: [0.14, 0.32, 0.14] }));
    ctx.R = 0.68; return H;
  }
  // 털짐승: 사자·늑대·호랑이·여우·곰
  const long = kind === 'wolf' || kind === 'fox';
  H.add(part(SPH, c1, { scale: kind === 'bear' ? [0.58, 0.52, 0.52] : R }));
  // 주둥이
  const mz = kind === 'fox' ? [0.17, 0.13, 0.3] : kind === 'wolf' ? [0.21, 0.15, 0.3] : kind === 'bear' ? [0.24, 0.17, 0.2] : [0.27, 0.19, 0.2];
  const mzZ = long ? 0.47 : 0.43;
  H.add(part(SPH, c2, { pos: [0, -0.13, mzZ], scale: mz }));
  addMouth(H, { y: -0.14, z: mzZ + mz[2] * 0.92, nose: kind === 'bear' ? 0.08 : 0.065, fangs, open });
  addEyes(H, m, { y: 0.09, x: long ? 0.2 : 0.22, z: 0.43, tilt: kind === 'bear' ? 0.18 : 0.3 });
  // 귀
  for (const sx of [-1, 1]) {
    if (kind === 'wolf' || kind === 'fox') {
      const big = kind === 'fox' ? 1.2 : 1;
      H.add(part(CONE, c1, { pos: [sx * 0.3, 0.46, -0.06], rot: [0, 0, -sx * 0.3], scale: [0.15 * big, 0.34 * big, 0.08] }));
      H.add(part(CONE, c2, { pos: [sx * 0.3, 0.44, -0.0], rot: [0, 0, -sx * 0.3], scale: [0.08 * big, 0.22 * big, 0.04], outline: false }));
      if (kind === 'fox') H.add(part(CONE, c3, { pos: [sx * (0.3 + 0.07), 0.46 + 0.17 * big, -0.06], rot: [0, 0, -sx * 0.3], scale: [0.07 * big, 0.12 * big, 0.06], outline: false }));
    } else {
      const ey = kind === 'lion' ? 0.38 : 0.4, s = kind === 'bear' ? 0.15 : 0.13;
      H.add(part(SPH, c1, { pos: [sx * 0.4, ey, -0.04], scale: [s, s, 0.07] }));
      H.add(part(SPH, c2, { pos: [sx * 0.4, ey, 0.0], scale: [s * 0.55, s * 0.55, 0.04], outline: false }));
    }
  }
  // 갈기·목털
  if (kind === 'lion') {
    const tip = m.fx === 'flame' ? '#ffe066' : m.fx === 'bolt' ? '#fffbe0' : m.fx === 'shadow' ? '#e6dcff' : null;
    furRing(H, 16, 0.58, 0, Math.PI * 2, [c3, shade(c3, 0.82)], { z: -0.18, len: st === 1 ? 0.3 : 0.42, w: 0.2, tip });
    furRing(H, 12, 0.5, 0, Math.PI * 2, [shade(c3, 1.1)], { z: -0.05, len: 0.22, w: 0.15 });
  } else if (kind === 'wolf') {
    furRing(H, 7, 0.46, Math.PI * 1.05, Math.PI * 1.95, [c2, c1], { z: 0.05, len: 0.26, w: 0.13 });
    for (const sx of [-1, 1]) H.add(part(CONE, c1, { pos: [sx * 0.52, -0.05, -0.05], rot: [0, 0, -sx * 1.9], scale: [0.11, 0.28, 0.1] }));
  } else if (kind === 'fox') {
    for (const sx of [-1, 1]) H.add(part(CONE, c2, { pos: [sx * 0.48, -0.12, 0.08], rot: [0, 0, -sx * 2.1], scale: [0.12, 0.26, 0.1] }));
  } else if (kind === 'tiger') {
    // 호랑이 줄무늬 (이마 3줄 + 볼 2줄씩)
    for (const [x, y, r, l] of [[0, 0.36, 0, 0.18], [-0.12, 0.33, 0.3, 0.14], [0.12, 0.33, -0.3, 0.14]]) H.add(part(BOX, c3, { pos: [x, y, 0.38], rot: [-0.7, 0, r], scale: [0.04, l, 0.04], outline: false }));
    for (const sx of [-1, 1]) for (const y of [0.02, -0.1]) H.add(part(BOX, c3, { pos: [sx * 0.45, y, 0.22], rot: [0, sx * 0.9, sx * 0.2], scale: [0.16, 0.035, 0.03], outline: false }));
    for (const sx of [-1, 1]) H.add(part(CONE, c2, { pos: [sx * 0.5, -0.14, 0.12], rot: [0, 0, -sx * 2.0], scale: [0.1, 0.22, 0.08] }));
  }
  ctx.R = kind === 'lion' ? 0.82 : 0.66;
  return H;
}

/* ---------- 꼬리 ---------- */
function addTail(B, m) {
  const { c1, c2, c3 } = m, kind = m.kind, tails = m.tails || 1;
  const T = new THREE.Group(); T.position.set(0, 0.3, -0.35); B.add(T);
  for (let t = 0; t < tails; t++) {
    const G = new THREE.Group(); G.rotation.set(0, (t - (tails - 1) / 2) * 0.35, (t - (tails - 1) / 2) * 0.3); T.add(G);
    if (kind === 'fox') {
      G.add(part(SPH, c1, { pos: [0, 0.32, -0.35], rot: [-0.9, 0, 0], scale: [0.2, 0.46, 0.2] }));
      G.add(part(SPH, c2, { pos: [0, 0.62, -0.58], rot: [-0.9, 0, 0], scale: [0.13, 0.18, 0.13] }));
    } else if (kind === 'wolf') {
      G.add(part(SPH, c1, { pos: [0, 0.1, -0.35], rot: [-1.2, 0, 0], scale: [0.15, 0.38, 0.15] }));
      G.add(part(SPH, c2, { pos: [0, 0.2, -0.62], rot: [-1.2, 0, 0], scale: [0.1, 0.14, 0.1] }));
    } else if (kind === 'lion' || kind === 'tiger' || kind === 'demon') {
      G.add(part(CYL, c1, { pos: [0, 0.15, -0.3], rot: [-0.9, 0, 0], scale: [0.045, 0.5, 0.045] }));
      if (kind === 'lion') G.add(part(SPH, c3, { pos: [0, 0.36, -0.5], scale: [0.11, 0.13, 0.11] }));
      if (kind === 'tiger') for (const d of [0.12, 0.24, 0.36]) G.add(part(CYL, c3, { pos: [0, 0.05 + d * 0.62, -0.2 - d * 0.78], rot: [-0.9, 0, 0], scale: [0.05, 0.03, 0.05], outline: false }));
      if (kind === 'demon') G.add(part(TRI, c3, { pos: [0, 0.38, -0.52], rot: [-0.9, 0, 0], scale: [0.1, 0.14, 0.04] }));
    } else if (kind === 'bear') {
      G.add(part(SPH, c1, { pos: [0, -0.05, -0.08], scale: [0.11, 0.11, 0.11] }));
    } else if (kind === 'shark') {
      G.add(part(SPH, c1, { pos: [0, -0.05, -0.2], rot: [-1.3, 0, 0], scale: [0.12, 0.25, 0.12] }));
      G.add(part(TRI, c1, { pos: [0, 0.05, -0.45], rot: [0, Math.PI / 2, 0.3], scale: [0.28, 0.32, 0.05] }));
    } else { // 용·도마뱀: 끝으로 가늘어지는 마디 + 등가시
      let y = -0.05, z = -0.05;
      for (let i = 0; i < 5; i++) {
        const s = 0.15 - i * 0.025;
        G.add(part(SPH, c1, { pos: [0, y, z], scale: [s, s, s * 1.4] }));
        if (i % 2 === 0) G.add(part(CONE, m.sea ? c2 : c3, { pos: [0, y + s * 0.9, z], rot: [-0.5, 0, 0], scale: [0.04, 0.1, 0.04] }));
        y += 0.06; z -= 0.17;
      }
      if (m.sea) G.add(part(TRI, c2, { pos: [0, y + 0.02, z], rot: [0, Math.PI / 2, 0.3], scale: [0.22, 0.26, 0.04] }));
      if (m.fx === 'flame') G.add(part(CONE, '#ffb02e', { pos: [0, y + 0.08, z - 0.02], rot: [-0.4, 0, 0], scale: [0.09, 0.22, 0.09] }));
    }
  }
  return T;
}

/* ---------- 속성 효과 ---------- */
function addFx(B, H, m, ctx) {
  const st = m.stage || 2, n = st === 0 ? 4 : st, fx = m.fx, out = [], cute = isCute(m.kind);
  const hy = ctx.headY, R = ctx.R;
  if (fx === 'flame') {
    if (!['lion', 'demon'].includes(m.kind) && !cute) {
      // 머리 위 불꽃
      const f = new THREE.Group(); f.position.set(0, hy + 0.5, -0.05);
      f.add(part(CONE, '#ff7a2e', { pos: [0, 0.12, 0], scale: [0.16, 0.36, 0.16] }));
      f.add(part(CONE, '#ffe066', { pos: [0, 0.07, 0.06], scale: [0.08, 0.2, 0.08], outline: false, mat: glow('#ffe066') }));
      if (st !== 1) for (const sx of [-1, 1]) f.add(part(CONE, '#ff5a1f', { pos: [sx * 0.12, 0.04, -0.02], rot: [0, 0, -sx * 0.4], scale: [0.09, 0.22, 0.09] }));
      f.userData.fx = 'flick'; B.add(f); out.push(f);
    }
    for (let i = 0; i < n + 1; i++) { const e = new THREE.Mesh(SPH, glow(i % 2 ? '#ffb02e' : '#ffe066')); e.scale.setScalar(0.035); e.userData = { fx: 'ember', a: i * 2.1, r: R * 0.9, y0: 0.4 }; B.add(e); out.push(e); }
  } else if (fx === 'ice') {
    const ice = new THREE.MeshToonMaterial({ color: '#bfefff', gradientMap: toonGrad(), transparent: true, opacity: 0.88 });
    const spots = [[0, hy + 0.5, -0.1, 0.11, 0.25], [-0.28, hy + 0.42, -0.15, 0.07, 0.16], [0.28, hy + 0.42, -0.15, 0.07, 0.16], [-0.38, 0.78, -0.1, 0.06, 0.13], [0.38, 0.78, -0.1, 0.06, 0.13], [0, 0.7, -0.4, 0.08, 0.18]];
    spots.slice(cute ? 3 : 0, cute ? 3 + n : 1 + n * 1.6).forEach(([x, y, z, w, h], i) => B.add(part(OCT, '#bfefff', { pos: [x, y, z], rot: [0, i, (x > 0 ? -1 : 1) * 0.3], scale: [w, h, w], mat: ice })));
    for (let i = 0; i < n + 1; i++) { const e = new THREE.Mesh(OCT, glow('#e8fbff', 0.9)); e.scale.setScalar(0.04); e.userData = { fx: 'snow', a: i * 2.3, r: R * 0.95, y0: 0.6 }; B.add(e); out.push(e); }
  } else if (fx === 'bubble') {
    for (let i = 0; i < n + 2; i++) { const e = new THREE.Mesh(SPH, glow('#c8efff', 0.55)); e.scale.setScalar(0.05 + (i % 3) * 0.025); e.userData = { fx: 'bubble', a: i * 1.9, r: R * 0.9, y0: 0.2 }; B.add(e); out.push(e); }
    if (st !== 1 && !cute) B.add(part(TRI, m.c2, { pos: [0, 0.85, -0.38], rot: [-0.4, 0, 0], scale: [0.18, 0.3, 0.05] }));
  } else if (fx === 'leaf') {
    const lv = [[0.16, hy + 0.5, 0.05, 0.4], [-0.2, hy + 0.47, 0.0, -0.5], [0.35, 0.85, -0.25, 0.8], [-0.35, 0.85, -0.25, -0.8]];
    lv.slice(cute ? 2 : 0, cute ? 2 + Math.min(2, n) : Math.min(4, 1 + n)).forEach(([x, y, z, r], i) => B.add(part(SPH, i % 2 ? '#7ed957' : '#4fae5a', { pos: [x, y, z], rot: [0.3, 0, r], scale: [0.14, 0.05, 0.08] })));
    for (let i = 0; i < n; i++) { const e = new THREE.Mesh(SPH, glow('#9be26f', 0.9)); e.scale.set(0.05, 0.02, 0.03); e.userData = { fx: 'leafy', a: i * 2.5, r: R * 0.95, y0: 0.5 }; B.add(e); out.push(e); }
  } else if (fx === 'rock') {
    const rk = [[-0.36, 0.85, -0.05, 0.12], [0.36, 0.85, -0.05, 0.12], [0, 0.85, -0.38, 0.13], [-0.2, hy + 0.42, -0.25, 0.09], [0.2, hy + 0.42, -0.25, 0.09]];
    rk.slice(0, 2 + n).forEach(([x, y, z, s], i) => B.add(part(ROCK, i % 2 ? '#8a7a62' : '#a8957a', { pos: [x, y, z], rot: [i, i * 2, 0], scale: [s, s * 0.85, s] })));
    if (m.el === 'fire') for (let i = 0; i < n + 1; i++) { const e = new THREE.Mesh(SPH, glow('#ff8a3d')); e.scale.setScalar(0.035); e.userData = { fx: 'ember', a: i * 2.1, r: R * 0.9, y0: 0.4 }; B.add(e); out.push(e); }
  } else if (fx === 'bolt') {
    for (let i = 0; i < Math.min(4, n + 1); i++) {
      const b = new THREE.Mesh(BOLT, glow(i % 2 ? '#fffbe0' : '#ffe14a'));
      b.scale.setScalar(0.18 + (i % 2) * 0.05);
      b.userData = { fx: 'bolt', a: i * (Math.PI * 2 / Math.min(4, n + 1)) + 0.4, r: R * 1.05, y0: hy - 0.1 };
      B.add(b); out.push(b);
    }
  } else if (fx === 'sparkle') {
    // ✨ 반짝이는 별가루 (유니콘·별하마)
    for (let i = 0; i < n + 3; i++) { const e = new THREE.Mesh(STAR, glow(['#ffe066', '#ff8ad8', '#7fd8ff'][i % 3], 0.95)); e.scale.setScalar(0.06); e.userData = { fx: 'orb', a: i * 1.5, r: R * 1.0, y0: 0.5 }; B.add(e); out.push(e); }
  } else if (fx === 'shadow') {
    for (let i = 0; i < n + 2; i++) { const e = new THREE.Mesh(SPH, glow(i % 2 ? '#b46bff' : '#ff6be0', 0.75)); e.scale.setScalar(0.04 + (i % 2) * 0.02); e.userData = { fx: 'orb', a: i * 1.7, r: R * 1.0, y0: 0.5 }; B.add(e); out.push(e); }
    if (st !== 1 && !cute) for (const sx of [-1, 1]) B.add(part(CONE, shade(m.c1, 0.6), { pos: [sx * 0.3, 0.9, -0.35], rot: [-0.6, 0, -sx * 0.5], scale: [0.08, 0.3, 0.08] }));
  }
  return out;
}

/* ---------- 몸 + 조립 ---------- */
export function buildMonster(m) {
  m = normalize(m);
  const root = new THREE.Group();
  const holder = new THREE.Group(); // 단계별 크기
  const sc = m.scale || 1; holder.scale.setScalar(sc);
  root.add(holder);
  const body = new THREE.Group();
  holder.add(body);
  const { c1, c2, c3 } = m, st = m.stage, kind = m.kind;
  const baby = st === 1, big = st === 3 || st === 0;
  const dark = shade(c1, 0.72);
  const ELC = EL_COLOR[m.el] || '#ffffff';

  // 몸통 (곰·도깨비는 통통, 아기는 작게)
  const tw = (kind === 'bear' ? 0.52 : 0.44) * (baby ? 0.92 : 1), th = baby ? 0.42 : 0.5;
  const cute = isCute(kind), blob = kind === 'slime' || kind === 'spirit';
  const torsoY = th + 0.08;
  if (!blob) {
    body.add(part(SPH, c1, { pos: [0, torsoY, 0], scale: [tw, th, tw * 0.92] }));
    body.add(part(SPH, c2, { pos: [0, torsoY - 0.05, tw * 0.55], scale: [tw * 0.68, th * 0.72, tw * 0.42], outline: false }));
  }
  // 발 + 발톱 (귀여운 동물은 발톱 없음, 슬라임·정령은 발 없음)
  for (const sx of [-1, 1]) {
    if (blob) continue;
    body.add(part(SPH, kind === 'penguin' || kind === 'chick' || kind === 'owl' ? c3 : dark, { pos: [sx * tw * 0.5, 0.09, 0.1], scale: [0.16, 0.1, 0.21] }));
    if (!baby && !cute && kind !== 'shark') for (const cx of [-0.05, 0, 0.05]) body.add(part(CONE, '#fffbf0', { pos: [sx * tw * 0.5 + cx, 0.07, 0.3], rot: [Math.PI / 2, 0, 0], scale: [0.02, 0.06, 0.02], outline: false }));
  }
  // 팔 (상어는 가슴지느러미)
  for (const sx of [-1, 1]) {
    if (kind === 'slime' || kind === 'spirit') continue;
    if (kind === 'penguin' || kind === 'chick' || kind === 'owl') body.add(part(SPH, kind === 'penguin' ? c1 : shade(c1, 0.9), { pos: [sx * (tw + 0.02), torsoY, 0.0], rot: [0, 0, sx * 0.5], scale: [0.08, 0.26, 0.16] }));
    else if (kind === 'shark' || kind === 'whale') body.add(part(TRI, c1, { pos: [sx * (tw + 0.1), torsoY, 0.02], rot: [0.3, 0, -sx * 2.0], scale: [0.2, 0.3, 0.05] }));
    else body.add(part(SPH, c1, { pos: [sx * (tw + 0.02), torsoY - 0.02, 0.12], rot: [0.3, 0, sx * 0.35], scale: [0.12, 0.22, 0.12] }));
  }
  // 머리
  const ctx = { R: 0.66 };
  const H = buildHead(m, ctx);
  const hs = baby ? 1.12 : 1;
  const headY = blob ? 0.6 * hs : torsoY + th + 0.38 * hs;
  H.position.set(0, headY, 0.02); H.scale.setScalar(hs);
  body.add(H);
  ctx.headY = headY; ctx.R *= hs;
  // 꼬리
  const tail = cute ? cuteBody(body, m, tw, torsoY, th) : addTail(body, m);
  // 귀여운 동물: 2단계부터 머리 위 속성 장식, 3단계·전설은 왕관
  if (cute && !baby) {
    const ty = (ctx.top || 0.5) - 0.02;
    if (big) { crown(H, ty + 0.02); topper(H, m.el, ty + 0.14, true); } else topper(H, m.el, ty, false);
  }
  // 2단계 이상: 속성색 목걸이 + 보석
  if (!baby && !blob) {
    body.add(part(new THREE.TorusGeometry(1, 0.06, 8, 28), c3, { pos: [0, torsoY + th * 0.72, 0], rot: [Math.PI / 2 - 0.15, 0, 0], scale: [tw * 0.78, tw * 0.74, 1] }));
    body.add(part(OCT, ELC, { pos: [0, torsoY + th * 0.58, tw * 0.75], scale: [0.07, 0.09, 0.05] }));
  }
  // 3단계·전설: 날개(용·도깨비) 또는 어깨 갑옷 + 이마 보석
  const wings = [];
  if (big && (kind === 'dragon' || kind === 'demon' || m.wings)) {
    const wc = kind === 'demon' ? shade(c1, 0.6) : m.sea ? c2 : c3;
    for (const sx of [-1, 1]) {
      const w = new THREE.Group(); w.position.set(sx * 0.2, torsoY + 0.25, -0.3);
      const p = part(WING, wc, { pos: [0, 0, 0], rot: [0.3, sx > 0 ? -0.5 : Math.PI + 0.5, 0], scale: [0.85, 0.85, 0.85] });
      w.add(p); w.userData.side = sx; body.add(w); wings.push(w);
    }
  } else if (big && !cute) {
    for (const sx of [-1, 1]) body.add(part(HALF, c3, { pos: [sx * (tw + 0.02), torsoY + th * 0.55, 0], rot: [0, 0, -sx * 0.5], scale: [0.2, 0.14, 0.2] }));
    H.add(part(OCT, ELC, { pos: [0, 0.3, 0.47], rot: [0.4, 0, 0], scale: [0.06, 0.08, 0.04] }));
  }
  if (big) body.userData.wings = wings.length ? wings : null;
  // 속성 효과
  const fx = addFx(body, H, m, ctx);
  // 후광 (전설)
  if (m.halo) {
    const h = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.05, 10, 32), glow('#ffe066'));
    h.position.set(0, headY + Math.max(ctx.R * 0.95, ((ctx.top || 0) + (cute ? 0.35 : 0)) * hs) + 0.25, -0.15); h.rotation.x = Math.PI / 2.3; body.add(h);
    body.userData.halo = h;
  }
  const top = headY + Math.max(ctx.R, (ctx.top || 0) * hs + (cute && !baby ? 0.3 : 0)) + (m.halo ? 0.5 : 0.15);
  root.userData = { mon: m, body, head: H, tail, fx, t: Math.random() * 10, height: top * sc, headY: headY * sc, headR: ctx.R * sc };
  return root;
}

/** 예전 모양 정보만 있는 몽몽이(연습 카드 등)도 그릴 수 있게 기본값 채우기 */
function normalize(m) {
  if (m.kind) return { stage: m.stage == null ? 1 : m.stage, ...m };
  return { ...m, kind: 'bear', fx: ({ fire: 'flame', water: 'bubble', leaf: 'leaf', star: 'bolt' })[m.el] || 'bubble', c3: shade(m.c1 || '#d9dce6', 0.6), ec: '#ffd23f', stage: m.stage == null ? 1 : m.stage };
}

// 숨쉬기 + 눈 깜빡임 + 꼬리 흔들기 + 날개 + 속성 효과 움직임
export function animateMonster(g, dt) {
  const u = g.userData; if (!u?.body) return;
  u.t += dt;
  const s = 1 + Math.sin(u.t * 3) * 0.022;
  u.body.scale.set(1 / Math.sqrt(s), s, 1 / Math.sqrt(s));
  const blink = (u.t % 4) < 0.12 ? 0.15 : 1;
  if (u.head) {
    for (const c of u.head.children) if (c.userData.eye) c.scale.y = c.userData.baseY * blink;
    u.head.rotation.z = Math.sin(u.t * 1.3) * 0.04;
  }
  if (u.tail) u.tail.rotation.y = Math.sin(u.t * 2.6) * 0.35;
  if (u.body.userData.wings) for (const w of u.body.userData.wings) w.rotation.y = Math.sin(u.t * 5) * 0.3 * w.userData.side;
  if (u.body.userData.halo) u.body.userData.halo.rotation.z += dt * 1.5;
  if (u.fx) for (const e of u.fx) {
    const d = e.userData;
    if (d.fx === 'flick') { const k = 1 + Math.sin(u.t * 14) * 0.08; e.scale.set(1 / k, k, 1 / k); continue; }
    const a = d.a + u.t * (d.fx === 'bolt' ? 0.9 : 0.6);
    if (d.fx === 'bolt') { e.position.set(Math.cos(a) * d.r, d.y0 + Math.sin(u.t * 3 + d.a) * 0.08, Math.sin(a) * d.r); e.rotation.y = -a; e.visible = Math.sin(u.t * 9 + d.a * 3) > -0.6; continue; }
    const rise = ((u.t * 0.35 + d.a) % 1);
    const r = d.r * (d.fx === 'orb' ? 1 : 0.9);
    e.position.set(Math.cos(a) * r, d.y0 + rise * 1.4, Math.sin(a) * r * 0.8);
    if (d.fx === 'ember' || d.fx === 'bubble') e.position.y = d.y0 + rise * 1.6;
    if (d.fx === 'snow' || d.fx === 'leafy') { e.position.y = d.y0 + 1.6 - rise * 1.6; e.rotation.z = u.t * 2 + d.a; }
  }
}

export function disposeGroup(g) {
  g.traverse(o => { if (o.geometry && !SHARED.includes(o.geometry)) o.geometry.dispose(); });
}

// ---------- 카드 그림: 얼굴 초상화 (속성색 배경 + 머리 확대) ----------
let thumbR = null, thumbScene, thumbCam;
const thumbCache = new Map();
const BG = { fire: ['#ff9a5a', '#5a1a10'], water: ['#6fd0ff', '#0f2f5a'], leaf: ['#9be26f', '#163a1c'], star: ['#c9a7ff', '#25164a'] };
export function monsterThumb(m) {
  if (thumbCache.has(m.id)) return thumbCache.get(m.id);
  try {
    if (!thumbR) {
      const cv = document.createElement('canvas'); cv.width = cv.height = 256;
      thumbR = new THREE.WebGLRenderer({ canvas: cv, alpha: true, antialias: true, preserveDrawingBuffer: true });
      thumbR.setPixelRatio(1); thumbR.setSize(256, 256, false);
      thumbScene = new THREE.Scene();
      thumbScene.add(new THREE.HemisphereLight(0xffffff, 0x8899bb, 1.5));
      const d = new THREE.DirectionalLight(0xffffff, 1.7); d.position.set(2, 4, 5); thumbScene.add(d);
      const rim = new THREE.DirectionalLight(0xffffff, 0.8); rim.position.set(-3, 2, -3); thumbScene.add(rim);
      thumbCam = new THREE.PerspectiveCamera(30, 1, 0.1, 50);
    }
    const g = buildMonster(m);
    g.rotation.y = -0.32;
    // 효과 입자는 사진 한 장에 알맞은 자리로 (움직임 한 번)
    g.userData.t = 1;   // 눈 깜빡이는 순간이 찍히지 않게 정해진 때로
    animateMonster(g, 0.6);
    thumbScene.add(g);
    const u = g.userData, hy = u.headY, r = u.headR;
    const fit = r * 1.22 + 0.12;   // 머리(갈기·뿔 포함)가 그림을 꽉 채우게
    const dist = fit / Math.tan((15 * Math.PI) / 180);
    thumbCam.position.set(0, hy + r * 0.1, dist); thumbCam.lookAt(0, hy - r * 0.12, 0);
    thumbR.render(thumbScene, thumbCam);
    // 배경(속성색 빛) 위에 겹치기
    const out = document.createElement('canvas'); out.width = out.height = 256;
    const x = out.getContext('2d');
    const [c0, c9] = BG[m.el] || BG.star;
    const gr = x.createRadialGradient(128, 110, 20, 128, 128, 190); gr.addColorStop(0, c0); gr.addColorStop(1, c9);
    x.fillStyle = gr; x.fillRect(0, 0, 256, 256);
    x.drawImage(thumbR.domElement, 0, 0);
    const url = out.toDataURL('image/png');
    thumbScene.remove(g); disposeGroup(g);
    thumbCache.set(m.id, url);
    return url;
  } catch (e) {
    console.warn('[thumb]', e);
    return '';
  }
}
