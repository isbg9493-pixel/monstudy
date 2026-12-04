// 몽몽이 3D 절차 생성 — 툰 셰이딩 + 외곽선(노멀 밀어내기) + 부품 조립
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
const outlineMat = new THREE.ShaderMaterial({
  uniforms: { thick: { value: 0.035 } },
  vertexShader: `uniform float thick;
    void main(){ vec3 p = position + normal * thick;
      gl_Position = projectionMatrix * modelViewMatrix * vec4(p,1.0); }`,
  fragmentShader: `void main(){ gl_FragColor = vec4(${((OUT >> 16) & 255) / 255}, ${((OUT >> 8) & 255) / 255}, ${(OUT & 255) / 255}, 1.0); }`,
  side: THREE.BackSide,
});
export const OUTLINE = outlineMat;

// 메시 + 외곽선 한 번에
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
const CONE = new THREE.ConeGeometry(1, 1, 20);
const CYL = new THREE.CylinderGeometry(1, 1, 1, 18);
const TRI = new THREE.ConeGeometry(1, 1, 3);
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

const BODY = { round: [1, 0.95, 1], tall: [0.85, 1.18, 0.85], blob: [1.22, 0.78, 1.08], long: [1.3, 0.82, 0.9] };

// 타원체 표면의 앞쪽 z
const surfZ = (s, x, y) => s[2] * Math.sqrt(Math.max(0.02, 1 - (x / s[0]) ** 2 - (y / s[1]) ** 2));

export function buildMonster(m) {
  const root = new THREE.Group();
  const holder = new THREE.Group(); // 단계별 크기
  const sc = m.scale || 1; holder.scale.setScalar(sc);
  root.add(holder);
  const body = new THREE.Group();
  holder.add(body);
  const S = BODY[m.body] || BODY.round;
  const lift = S[1];
  body.position.y = lift;
  const bodyColor = m.ears === 'mushroom' ? m.c2 : m.c1;
  const top = S[1];
  const dark = new THREE.Color(m.c1).multiplyScalar(0.75).getStyle();

  body.add(part(SPH, bodyColor, { scale: S }));
  // 배
  body.add(part(SPH, m.c2, { pos: [0, -S[1] * 0.25, S[2] * 0.5], scale: [S[0] * 0.62, S[1] * 0.58, S[2] * 0.55], outline: false }));
  // 발
  for (const sx of [-1, 1]) body.add(part(SPH, dark, { pos: [sx * S[0] * 0.45, -S[1] * 0.9, S[2] * 0.3], scale: [0.28, 0.18, 0.32] }));
  // 눈
  const ey = S[1] * 0.18, ex = Math.min(0.36, S[0] * 0.34);
  for (const sx of [-1, 1]) {
    const z = surfZ(S, ex, ey);
    const eye = new THREE.Group();
    eye.position.set(sx * ex, ey, z - 0.02);
    eye.add(part(SPH, 0x1b1f3b, { scale: [0.15, 0.19, 0.1], outline: false }));
    eye.add(part(SPH, 0xffffff, { pos: [0.04, 0.06, 0.07], scale: [0.055, 0.055, 0.04], outline: false, mat: new THREE.MeshBasicMaterial({ color: 0xffffff }) }));
    const es = m.eyes === 'big' ? 1.3 : 1;
    eye.scale.set(es, m.eyes === 'sleepy' ? 0.45 : es, es);
    eye.userData = { eye: true, baseY: eye.scale.y };
    body.add(eye);
    // 볼
    const cz = surfZ(S, ex + 0.12, ey - 0.22);
    body.add(part(SPH, 0xff8aa8, { pos: [sx * (ex + 0.14), ey - 0.22, cz - 0.03], scale: [0.12, 0.07, 0.05], outline: false }));
  }
  // 입
  const mouth = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.022, 8, 16, Math.PI), new THREE.MeshBasicMaterial({ color: OUT }));
  mouth.rotation.z = Math.PI; mouth.position.set(0, ey - 0.16, surfZ(S, 0, ey - 0.16) + 0.01);
  body.add(mouth);

  const T = (child, y = top) => { child.position.y += y; body.add(child); };
  const c2 = m.c2, c1 = m.c1;
  switch (m.ears) {
    case 'cat': for (const sx of [-1, 1]) T(part(CONE, c1, { pos: [sx * 0.45, -0.12, 0], rot: [0, 0, -sx * 0.35], scale: [0.26, 0.45, 0.2] })); break;
    case 'bunny': for (const sx of [-1, 1]) T(part(SPH, c1, { pos: [sx * 0.3, 0.42, -0.05], rot: [0, 0, -sx * 0.18], scale: [0.16, 0.55, 0.12] })); break;
    case 'round': for (const sx of [-1, 1]) T(part(SPH, c1, { pos: [sx * 0.55, -0.15, 0], scale: [0.22, 0.22, 0.14] })); break;
    case 'horn': for (const sx of [-1, 1]) T(part(CONE, c2, { pos: [sx * 0.3, 0.12, 0.1], rot: [0.2, 0, -sx * 0.3], scale: [0.12, 0.42, 0.12] })); break;
    case 'flame':
      T(part(CONE, '#ffb02e', { pos: [0, 0.25, 0], scale: [0.3, 0.6, 0.3] }));
      T(part(CONE, '#ffe066', { pos: [0, 0.18, 0.08], scale: [0.16, 0.36, 0.16], outline: false }));
      for (const sx of [-1, 1]) T(part(CONE, '#ff7a2e', { pos: [sx * 0.2, 0.08, 0], rot: [0, 0, -sx * 0.4], scale: [0.15, 0.36, 0.15] }));
      break;
    case 'mane': {
      const mane = part(new THREE.TorusGeometry(0.95, 0.28, 12, 24), dark, { pos: [0, -top, -0.2], scale: [S[0], S[1], 1] });
      body.add(mane);
      for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; body.add(part(CONE, '#ff8a00', { pos: [Math.cos(a) * 1.15 * S[0], Math.sin(a) * 1.15 * S[1], -0.3], rot: [0, 0, a - Math.PI / 2], scale: [0.2, 0.35, 0.2] })); }
      break;
    }
    case 'drop': T(part(CONE, c1, { pos: [0, 0.1, 0], scale: [0.35, 0.6, 0.35] })); break;
    case 'fin': T(part(TRI, c2, { pos: [0, 0.15, -0.1], scale: [0.4, 0.55, 0.12] })); break;
    case 'shell': {
      const cap = part(new THREE.SphereGeometry(1, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), '#ff8fb1', { pos: [0, -0.15, 0], scale: [S[0] * 0.8, 0.45, S[2] * 0.8] });
      T(cap); for (let i = -2; i <= 2; i++) T(part(CYL, '#ffd1df', { pos: [i * 0.16, 0.05, 0.25], rot: [0.3, 0, i * 0.25], scale: [0.03, 0.4, 0.03], outline: false }));
      break;
    }
    case 'spout': for (let i = 0; i < 3; i++) T(part(SPH, '#9fdcff', { pos: [(i - 1) * 0.22, 0.25 + (i === 1 ? 0.2 : 0), 0], scale: [0.12, 0.16, 0.12] })); break;
    case 'sprout':
      T(part(CYL, '#4f9e3a', { pos: [0, 0.12, 0], scale: [0.04, 0.3, 0.04], outline: false }));
      for (const sx of [-1, 1]) T(part(SPH, '#7ed957', { pos: [sx * 0.18, 0.3, 0], rot: [0, 0, sx * 0.5], scale: [0.2, 0.08, 0.12] }));
      break;
    case 'acorn':
      T(part(new THREE.SphereGeometry(1, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), '#7a4a1e', { pos: [0, -0.32, 0], scale: [S[0] * 1.04, 0.55, S[2] * 1.04] }));
      T(part(CYL, '#5a3410', { pos: [0, 0.28, 0], scale: [0.05, 0.2, 0.05] }));
      break;
    case 'flower':
      for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; T(part(SPH, '#fff', { pos: [0.45 + Math.cos(a) * 0.17, -0.05 + Math.sin(a) * 0.17, 0.2], scale: [0.12, 0.12, 0.06] })); }
      T(part(SPH, '#ffd451', { pos: [0.45, -0.05, 0.24], scale: [0.09, 0.09, 0.06] }));
      break;
    case 'mushroom': {
      T(part(new THREE.SphereGeometry(1, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2), c1, { pos: [0, -0.25, 0], scale: [S[0] * 1.35, 0.75, S[2] * 1.35] }));
      for (const [x, z] of [[0.3, 0.6], [-0.45, 0.4], [0, 0.2], [0.55, -0.2], [-0.2, -0.5]]) T(part(SPH, '#fff', { pos: [x, 0.25 + (0.25 - Math.hypot(x, z) * 0.3), z], scale: [0.12, 0.06, 0.12], outline: false }));
      break;
    }
    case 'tree':
      T(part(CYL, '#8a5a2b', { pos: [0, 0.15, -0.2], scale: [0.08, 0.4, 0.08] }));
      T(part(SPH, '#2f8f3f', { pos: [0, 0.5, -0.2], scale: [0.38, 0.32, 0.38] }));
      break;
    case 'star': T(part(STAR, '#ffd23f', { pos: [0, 0.3, 0], scale: [0.32, 0.32, 0.32] })); break;
    case 'cloud': for (const [x, y] of [[-0.45, -0.1], [0, 0.08], [0.45, -0.1]]) T(part(SPH, '#ffffff', { pos: [x, y, 0], scale: [0.3, 0.24, 0.3] })); break;
    case 'antenna':
      for (const sx of [-1, 1]) {
        T(part(CYL, OUT, { pos: [sx * 0.22, 0.15, 0], rot: [0, 0, -sx * 0.3], scale: [0.025, 0.4, 0.025], outline: false }));
        T(part(STAR, ['#ff8aa8', '#6fe0b8'][(sx + 1) / 2], { pos: [sx * 0.34, 0.38, 0], scale: [0.12, 0.12, 0.12] }));
      }
      break;
    case 'crown': {
      T(part(new THREE.CylinderGeometry(1, 1, 1, 20, 1, true), '#ffc21a', { pos: [0, 0.05, 0], scale: [0.42, 0.22, 0.42], mat: new THREE.MeshToonMaterial({ color: '#ffc21a', gradientMap: toonGrad(), side: THREE.DoubleSide }) }));
      for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; T(part(CONE, '#ffc21a', { pos: [Math.sin(a) * 0.38, 0.26, Math.cos(a) * 0.38], scale: [0.09, 0.22, 0.09] })); }
      T(part(SPH, '#ff4f7a', { pos: [0, 0.08, 0.43], scale: [0.07, 0.07, 0.05] }));
      break;
    }
    case 'jelly':
      for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; body.add(part(SPH, m.c1, { pos: [Math.cos(a) * S[0] * 0.55, -S[1] * 0.95, Math.sin(a) * S[2] * 0.55], scale: [0.09, 0.35, 0.09] })); }
      T(part(SPH, m.c2, { pos: [0, -0.05, 0], scale: [0.35, 0.12, 0.35], outline: false }));
      break;
    case 'spikes':
      for (const [x, y, z] of [[0, 0, 0], [-0.4, -0.2, -0.1], [0.4, -0.2, -0.1], [0, -0.3, -0.6], [-0.25, -0.5, -0.75], [0.25, -0.5, -0.75]]) T(part(CONE, c2, { pos: [x, y, z], rot: [-0.4 + z * 0.4, 0, -x * 0.8], scale: [0.11, 0.3, 0.11] }));
      break;
    case 'clock':
      T(part(CYL, '#fffdf5', { pos: [0, 0.22, 0], rot: [Math.PI / 2, 0, 0], scale: [0.36, 0.08, 0.36] }));
      T(part(CYL, OUT, { pos: [0, 0.3, 0.05], rot: [0, 0, 0], scale: [0.025, 0.2, 0.02], outline: false }));
      T(part(CYL, OUT, { pos: [0.07, 0.22, 0.05], rot: [0, 0, Math.PI / 2], scale: [0.025, 0.15, 0.02], outline: false }));
      T(part(SPH, '#ffd23f', { pos: [0, 0.6, 0], scale: [0.08, 0.08, 0.08] }));
      break;
    case 'snow':
      for (let i = 0; i < 3; i++) T(part(new THREE.BoxGeometry(1, 1, 1), '#ffffff', { pos: [0, 0.3, 0], rot: [0, 0, (i * Math.PI) / 3], scale: [0.08, 0.6, 0.06] }));
      T(part(SPH, '#bfe9ff', { pos: [0, 0.3, 0.04], scale: [0.1, 0.1, 0.06] }));
      break;
  }
  // 무늬
  if (m.pattern === 'spots') {
    for (const [x, y] of [[-0.55, 0.25], [0.6, 0.05], [-0.3, -0.35], [0.35, 0.5], [0.05, 0.7]]) {
      const z = -surfZ(S, Math.min(Math.abs(x), S[0] * 0.8) * Math.sign(x), y) * 0.9;
      body.add(part(SPH, m.c2, { pos: [x * S[0], y * S[1], z], scale: [0.16, 0.16, 0.1], outline: false }));
    }
  } else if (m.pattern === 'stripes') {
    for (const y of [0.35, 0, -0.35]) {
      const r = Math.sqrt(Math.max(0.05, 1 - y * y));
      body.add(part(new THREE.TorusGeometry(1, 0.05, 8, 32), dark, { pos: [0, y * S[1], -0.02], rot: [Math.PI / 2, 0, 0], scale: [S[0] * r * 1.005, S[2] * r * 1.005, 1], outline: false }));
    }
  }
  const ELC = { fire: '#ff9f2e', water: '#5ec4ff', leaf: '#6cc24a', star: '#fff2a8' }[m.el] || '#ffffff';
  // 목도리 (2단계 이상)
  if (m.acc === 'scarf') {
    body.add(part(new THREE.TorusGeometry(1, 0.11, 10, 32), ELC, { pos: [0, -S[1] * 0.42, 0], rot: [Math.PI / 2, 0, 0], scale: [S[0] * 0.92, S[2] * 0.92, 1] }));
    body.add(part(SPH, ELC, { pos: [S[0] * 0.45, -S[1] * 0.6, S[2] * 0.65], rot: [0, 0, 0.4], scale: [0.12, 0.25, 0.08] }));
  }
  // 날개 (3단계·전설)
  if (m.wings) {
    const wg = [];
    for (const sx of [-1, 1]) {
      const w = new THREE.Group(); w.position.set(sx * S[0] * 0.75, S[1] * 0.3, -S[2] * 0.45);
      const shape = m.el === 'leaf' ? [0.22, 0.12, 0.55] : [0.18, 0.5, 0.42];
      w.add(part(SPH, ELC, { pos: [sx * 0.42, 0.3, 0], rot: [0, sx * 0.3, sx * -0.7], scale: shape }));
      w.add(part(SPH, '#ffffff', { pos: [sx * 0.55, 0.45, 0.06], rot: [0, sx * 0.3, sx * -0.7], scale: [shape[0] * 0.5, shape[1] * 0.45, shape[2] * 0.45], outline: false }));
      w.userData.side = sx; body.add(w); wg.push(w);
    }
    body.userData.wings = wg;
  }
  // 후광 (전설)
  if (m.halo) {
    const h = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.06, 10, 32), new THREE.MeshBasicMaterial({ color: 0xffe066 }));
    h.position.set(0, top + 0.75, -0.1); h.rotation.x = Math.PI / 2.3; body.add(h);
    body.userData.halo = h;
  }
  const back = -S[2];
  switch (m.tail) {
    case 'flame': body.add(part(CONE, '#ffb02e', { pos: [0, -0.2, back - 0.2], rot: [-1.1, 0, 0], scale: [0.18, 0.4, 0.18] })); break;
    case 'ball': body.add(part(SPH, m.c2, { pos: [0, -0.45, back - 0.02], scale: [0.2, 0.2, 0.2] })); break;
    case 'fin': body.add(part(TRI, m.c1, { pos: [0, -0.15, back - 0.25], rot: [-1.2, 0, 0], scale: [0.4, 0.4, 0.1] })); break;
    case 'leaf': body.add(part(SPH, '#6cc24a', { pos: [0, -0.3, back - 0.15], rot: [0.6, 0, 0], scale: [0.18, 0.08, 0.32] })); break;
    case 'star': body.add(part(STAR, '#ffd23f', { pos: [0, -0.2, back - 0.25], scale: [0.2, 0.2, 0.2] })); break;
    default: break;
  }
  root.userData = { mon: m, body, t: Math.random() * 10, height: (top * 2 + 0.6 + (m.halo ? 0.5 : 0)) * sc };
  return root;
}

// 살랑살랑 숨쉬기 + 눈 깜빡임
export function animateMonster(g, dt) {
  const u = g.userData; if (!u?.body) return;
  u.t += dt;
  const s = 1 + Math.sin(u.t * 3) * 0.025;
  u.body.scale.set(1 / Math.sqrt(s), s, 1 / Math.sqrt(s));
  const blink = (u.t % 4) < 0.12 ? 0.15 : 1;
  for (const c of u.body.children) if (c.userData.eye) c.scale.y = c.userData.baseY * blink;
  if (u.body.userData.wings) for (const w of u.body.userData.wings) w.rotation.z = Math.sin(u.t * 6) * 0.25 * w.userData.side;
  if (u.body.userData.halo) u.body.userData.halo.rotation.z += dt * 1.5;
}

export function disposeGroup(g) {
  g.traverse(o => { if (o.geometry && ![SPH, CONE, CYL, TRI, STAR].includes(o.geometry)) o.geometry.dispose(); });
}

// ---------- 카드 썸네일 (별도 렌더러) ----------
let thumbR = null, thumbScene, thumbCam;
const thumbCache = new Map();
export function monsterThumb(m) {
  if (thumbCache.has(m.id)) return thumbCache.get(m.id);
  try {
    if (!thumbR) {
      const cv = document.createElement('canvas'); cv.width = cv.height = 256;
      thumbR = new THREE.WebGLRenderer({ canvas: cv, alpha: true, antialias: true, preserveDrawingBuffer: true });
      thumbR.setPixelRatio(1); thumbR.setSize(256, 256, false);
      thumbScene = new THREE.Scene();
      thumbScene.add(new THREE.HemisphereLight(0xffffff, 0x8899bb, 1.6));
      const d = new THREE.DirectionalLight(0xffffff, 1.6); d.position.set(2, 4, 5); thumbScene.add(d);
      thumbCam = new THREE.PerspectiveCamera(30, 1, 0.1, 50);
    }
    const g = buildMonster(m);
    g.rotation.y = -0.35;
    thumbScene.add(g);
    const h = g.userData.height;
    thumbCam.position.set(0, h * 0.55, Math.max(6.2, h * 2.55)); thumbCam.lookAt(0, h * 0.45, 0);
    thumbR.render(thumbScene, thumbCam);
    const url = thumbR.domElement.toDataURL('image/png');
    thumbScene.remove(g); disposeGroup(g);
    thumbCache.set(m.id, url);
    return url;
  } catch (e) {
    console.warn('[thumb]', e);
    return '';
  }
}
