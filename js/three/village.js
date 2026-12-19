// 몽몽 마을 3D — 땅 12칸, 집 5종(벽·지붕 색), 꾸미기 물건 20종, 끌어서 둘러보기·핀치 확대
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { part, buildMonster, stepWalker, disposeGroup, toonGrad } from './monster.js?v=20261220a';
import { VILLAGE, isHouseCell } from '../levels.js?v=20261220a';
import { lightScene, blobShadow } from './look.js?v=20261220a';
import { isNight } from './decor.js?v=20261220a';

const gsap = window.gsap;
const CELL = 1.5, PS = VILLAGE.CELLS * CELL, GAP = 2.2;
const rnd = (a, b) => a + Math.random() * (b - a);

export const plotCenter = i => {
  const c = i % VILLAGE.COLS, r = Math.floor(i / VILLAGE.COLS);
  return new THREE.Vector3((c - (VILLAGE.COLS - 1) / 2) * (PS + GAP), 0, (r - (VILLAGE.ROWS - 1) / 2) * (PS + GAP));
};
const cellPos = (i, cx, cz) => plotCenter(i).add(new THREE.Vector3((cx - 2) * CELL, 0, (cz - 2) * CELL));

// ---------------- 집 ----------------
// 2026-12-10 밤 다시 만듦: 돌 기초 · 문틀과 손잡이·디딤돌 · 창틀과 꽃 상자 · 굴뚝 연기 · 박공지붕(통나무집) — 그림 배경의 집들과 급을 맞춤
const NIGHT = isNight();
const glassMat = new THREE.MeshBasicMaterial({ color: NIGHT ? 0xffe39a : 0xcdeeff });   // 밤에는 창에 불이 켜짐
/** 삼각 박공지붕: 너비 w · 높이 h · 깊이 d (처마가 벽보다 조금 나옴) */
function gableGeo(w, h, d) {
  const sh = new THREE.Shape(); sh.moveTo(-w / 2, 0); sh.lineTo(0, h); sh.lineTo(w / 2, 0); sh.closePath();
  const g = new THREE.ExtrudeGeometry(sh, { depth: d, bevelEnabled: true, bevelSize: 0.06, bevelThickness: 0.06, bevelSegments: 2 });
  g.translate(0, 0, -d / 2); return g;
}
function buildHouse(type, wall, roof) {
  const g = new THREE.Group();
  const trim = '#8a5a2b', stone = '#b9b2a6';
  const base = (w, d, round = false) => g.add(part(round ? new THREE.CylinderGeometry(w, w + 0.08, 0.28, 24) : new RoundedBoxGeometry(w, 0.28, d, 2, 0.08), stone, { pos: [0, 0.14, 0] }));
  const door = (x, z, h = 1.1) => {
    g.add(part(new RoundedBoxGeometry(0.92, h + 0.14, 0.1, 2, 0.05), '#6b4423', { pos: [x, (h + 0.14) / 2, z] }));          // 문틀
    g.add(part(new RoundedBoxGeometry(0.7, h, 0.12, 2, 0.06), '#a56a35', { pos: [x, h / 2, z + 0.03], outline: false }));  // 문짝
    g.add(part(new THREE.SphereGeometry(0.06, 8, 6), '#ffd451', { pos: [x + 0.22, h * 0.48, z + 0.11], outline: false, shadow: false }));
    g.add(part(new RoundedBoxGeometry(1.1, 0.12, 0.5, 2, 0.05), stone, { pos: [x, 0.06, z + 0.32] }));                     // 디딤돌
  };
  const win = (x, y, z, box = true) => {
    g.add(part(new RoundedBoxGeometry(0.74, 0.74, 0.1, 2, 0.05), '#fffaf0', { pos: [x, y, z] }));                           // 창틀
    g.add(part(new RoundedBoxGeometry(0.54, 0.54, 0.06, 2, 0.03), 0, { pos: [x, y, z + 0.05], mat: glassMat, outline: false, shadow: false }));
    g.add(part(new THREE.BoxGeometry(0.05, 0.54, 0.04), '#fffaf0', { pos: [x, y, z + 0.085], outline: false, shadow: false }));
    g.add(part(new THREE.BoxGeometry(0.54, 0.05, 0.04), '#fffaf0', { pos: [x, y, z + 0.085], outline: false, shadow: false }));
    if (box) {   // 꽃 상자
      g.add(part(new RoundedBoxGeometry(0.8, 0.16, 0.2, 2, 0.04), trim, { pos: [x, y - 0.46, z + 0.1] }));
      ['#ff6b8a', '#ffd451', '#ff9ec4'].forEach((c, k) => g.add(part(new THREE.SphereGeometry(0.09, 8, 6), c, { pos: [x - 0.24 + k * 0.24, y - 0.34, z + 0.12], outline: false, shadow: false })));
    }
  };
  const chimney = (x, y, z) => {
    g.add(part(new RoundedBoxGeometry(0.46, 1.0, 0.46, 2, 0.06), '#c0795b', { pos: [x, y, z] }));
    g.add(part(new RoundedBoxGeometry(0.58, 0.14, 0.58, 2, 0.05), stone, { pos: [x, y + 0.52, z] }));
    for (let k = 0; k < 3; k++) {   // 연기 (update 가 둥실둥실 올림)
      const pf = new THREE.Mesh(new THREE.SphereGeometry(0.16 + k * 0.05, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.6 - k * 0.15, depthWrite: false }));
      pf.position.set(x + k * 0.1, y + 0.8 + k * 0.4, z); pf.userData.puff = { y0: y + 0.8 + k * 0.4, ph: k * 1.3, x0: x + k * 0.1 }; g.add(pf);
    }
  };
  if (type === 'cottage') {
    base(3.7, 2.7);
    g.add(part(new RoundedBoxGeometry(3.4, 1.9, 2.4, 3, 0.12), wall, { pos: [0, 1.15, 0] }));
    for (let k = 0; k < 4; k++) g.add(part(new THREE.CylinderGeometry(0.09, 0.09, 3.5, 8), '#a26a3a', { pos: [0, 0.5 + k * 0.45, 1.22], rot: [0, 0, Math.PI / 2], outline: false }));
    g.add(part(gableGeo(4.2, 1.7, 3.0), roof, { pos: [0, 2.05, 0] }));                                  // 박공지붕
    g.add(part(new RoundedBoxGeometry(0.16, 0.16, 3.2, 2, 0.05), trim, { pos: [0, 3.75, 0] }));          // 용마루
    win(0, 2.6, 1.53, false);                                                                            // 다락 창
    chimney(1.05, 3.25, -0.5);
    door(0, 1.23); win(-1.05, 1.3, 1.24); win(1.05, 1.3, 1.24);
  } else if (type === 'mushroom') {
    base(1.5, 0, true);
    g.add(part(new THREE.CylinderGeometry(1.1, 1.35, 2.0, 24), wall, { pos: [0, 1.15, 0] }));
    g.add(part(new THREE.SphereGeometry(2.15, 28, 16, 0, Math.PI * 2, 0, Math.PI / 2), roof, { pos: [0, 1.95, 0], scale: [1, 0.85, 1] }));
    g.add(part(new THREE.TorusGeometry(2.08, 0.1, 8, 36), '#fff6e3', { pos: [0, 1.97, 0], rot: [Math.PI / 2, 0, 0], outline: false }));   // 갓 테두리
    for (const [x, z, y, r] of [[0.8, 1.2, 3.0, 0.26], [-1.0, 0.7, 3.1, 0.22], [0.2, -0.6, 3.62, 0.3], [-0.5, 1.5, 2.72, 0.18], [1.4, -0.4, 2.92, 0.24], [-1.4, -0.6, 2.85, 0.2]]) g.add(part(new THREE.SphereGeometry(r, 12, 8), '#ffffff', { pos: [x, y, z], scale: [1, 0.45, 1], outline: false }));
    chimney(-0.9, 3.4, -0.5);
    door(0, 1.24, 1.0); win(0.82, 1.5, 1.02, false);
  } else if (type === 'brick') {
    base(3.7, 2.7);
    g.add(part(new RoundedBoxGeometry(3.4, 2.4, 2.4, 3, 0.1), wall, { pos: [0, 1.4, 0] }));
    for (let y = 0.6; y < 2.5; y += 0.4) g.add(part(new THREE.BoxGeometry(3.42, 0.04, 2.42), '#00000022', { pos: [0, y, 0], outline: false, mat: new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.12 }) }));
    g.add(part(new RoundedBoxGeometry(3.9, 0.35, 2.9, 2, 0.1), roof, { pos: [0, 2.75, 0] }));
    g.add(part(new RoundedBoxGeometry(2.4, 0.9, 1.8, 2, 0.1), wall, { pos: [0, 3.35, -0.1] }));
    g.add(part(gableGeo(3.0, 0.9, 2.3), roof, { pos: [0, 3.78, -0.1] }));
    g.add(part(new RoundedBoxGeometry(1.5, 0.12, 0.8, 2, 0.04), roof, { pos: [0, 1.5, 1.5], rot: [0.35, 0, 0] }));   // 문 위 차양
    chimney(1.3, 3.3, -0.6);
    door(0, 1.23); win(-1.1, 1.6, 1.23); win(1.1, 1.6, 1.23); win(0, 3.35, 0.82, false);
  } else if (type === 'tower') {
    base(1.55, 0, true);
    g.add(part(new THREE.CylinderGeometry(1.2, 1.4, 3.6, 24), wall, { pos: [0, 2.0, 0] }));
    g.add(part(new THREE.TorusGeometry(1.27, 0.09, 8, 32), trim, { pos: [0, 3.2, 0], rot: [Math.PI / 2, 0, 0], outline: false }));
    g.add(part(new THREE.ConeGeometry(1.65, 1.9, 24), roof, { pos: [0, 4.75, 0] }));
    { const st = part(new THREE.OctahedronGeometry(0.34, 0), '#ffd451', { pos: [0, 5.95, 0], scale: [1, 1.3, 1] }); g.add(st); g.userData.spin = st; }   // 꼭대기 별 (빙글)
    g.add(part(new RoundedBoxGeometry(1.6, 1.4, 1.6, 2, 0.1), wall, { pos: [1.4, 0.9, 0.3] }));
    g.add(part(new THREE.ConeGeometry(1.3, 0.95, 4), roof, { pos: [1.4, 2.07, 0.3], rot: [0, Math.PI / 4, 0] }));
    door(0, 1.3); win(0, 2.8, 1.24, false); win(1.4, 1.0, 1.12);
  } else { // castle
    base(3.6, 2.6);
    g.add(part(new RoundedBoxGeometry(3.2, 2.4, 2.2, 3, 0.1), wall, { pos: [0, 1.4, 0] }));
    for (const [x, z] of [[-1.6, -1.1], [1.6, -1.1], [-1.6, 1.1], [1.6, 1.1]]) {
      g.add(part(new THREE.CylinderGeometry(0.5, 0.56, 3.3, 18), wall, { pos: [x, 1.75, z] }));
      g.add(part(new THREE.TorusGeometry(0.54, 0.07, 8, 20), stone, { pos: [x, 3.3, z], rot: [Math.PI / 2, 0, 0], outline: false }));
      g.add(part(new THREE.ConeGeometry(0.68, 1.15, 18), roof, { pos: [x, 3.95, z] }));
      g.add(part(new THREE.SphereGeometry(0.1, 8, 6), '#ffd451', { pos: [x, 4.58, z], outline: false }));
    }
    for (let k = -2; k <= 2; k++) g.add(part(new RoundedBoxGeometry(0.4, 0.4, 0.4, 2, 0.05), wall, { pos: [k * 0.6, 2.8, 1.0] }));
    g.add(part(new THREE.CylinderGeometry(0.03, 0.03, 1.4, 6), '#1b1f3b', { pos: [0, 3.5, 0], outline: false }));
    { const fl = part(new THREE.BoxGeometry(0.7, 0.42, 0.04), roof, { pos: [0.36, 3.95, 0] }); g.add(fl); g.userData.wave = fl; }   // 깃발 (펄럭)
    door(0, 1.12, 1.3); win(-0.9, 1.7, 1.12); win(0.9, 1.7, 1.12);
  }
  return g;
}

// ---------------- 칸 굽기 (2026-12-20, 성능) ----------------
// 칸 하나는 작은 조각(part) 수백 개라, 물건을 다 채운 마을은 그리기 2,000번·모양 2,000개였다(아이패드가 버벅임).
// 움직이지 않는 조각은 재료(색)마다 한 덩어리로 합쳐 칸마다 그리기 20~30번으로 줄인다. 움직이는 것(깃발·별·불·연기)은 그대로 둔다.
const _inv = new THREE.Matrix4(), _m = new THREE.Matrix4();
let _toonVC = null;   // 색을 꼭짓점에 담은 만화 재료 하나 — 색마다 따로 그리던 것을 한 번에
const toonVC = () => _toonVC || (_toonVC = new THREE.MeshToonMaterial({ vertexColors: true, gradientMap: toonGrad() }));
function bakePlot(g) {
  g.updateMatrixWorld(true);
  _inv.copy(g.matrixWorld).invert();
  const keep = new Set();   // 움직이는 것과 그 안쪽
  g.traverse(o => { for (const k of ['flicker', 'wave', 'spin']) if (o.userData[k]) o.userData[k].traverse(x => keep.add(x)); if (o.userData.puff) keep.add(o); });
  const buckets = new Map(), dead = [];
  g.traverse(o => {
    if (!o.isMesh || keep.has(o) || o.userData.flat || Array.isArray(o.material) || (o.material.transparent && !o.userData.mergeOk)) return;
    const geo = o.geometry, pos = geo.attributes.position, nor = geo.attributes.normal;
    if (!pos || !nor) return;
    _m.multiplyMatrices(_inv, o.matrixWorld);
    const flat = geo.index ? geo.toNonIndexed() : geo.clone();
    flat.applyMatrix4(_m);
    const M = o.material, toonish = M.isMeshToonMaterial && !M.map && M.gradientMap === toonGrad();
    const key = (toonish ? 'TOON'                                    // 만화 재료는 색을 꼭짓점에 담아 하나로
      : o.userData.mergeOk ? 'T' + M.map?.uuid + M.opacity           // 바닥 그림자 판(물건마다 새 재료)도 같은 그림이면 하나로
      : M.isMeshBasicMaterial && !M.map ? 'B' + M.color.getHex()     // 물건마다 새로 만든 같은 색 등불 재료도 한 덩어리로
      : M.uuid) + (o.castShadow ? 's' : '');
    if (toonish) { const n = flat.attributes.position.count, C = new Float32Array(n * 3); for (let k = 0; k < n; k++) { C[k * 3] = M.color.r; C[k * 3 + 1] = M.color.g; C[k * 3 + 2] = M.color.b; } flat.setAttribute('color', new THREE.BufferAttribute(C, 3)); }
    if (!buckets.has(key)) buckets.set(key, { mat: toonish ? toonVC() : o.material, cast: o.castShadow, list: [] });
    buckets.get(key).list.push(flat); dead.push(o);
  });
  for (const o of dead) o.parent.remove(o);
  for (const { mat, cast, list } of buckets.values()) {
    let n = 0; for (const f of list) n += f.attributes.position.count;
    const uv = !!mat.map && list.every(f => f.attributes.uv), vc = !!mat.vertexColors;
    const P = new Float32Array(n * 3), N = new Float32Array(n * 3), T = uv ? new Float32Array(n * 2) : null, C = vc ? new Float32Array(n * 3) : null; let off = 0;
    for (const f of list) { P.set(f.attributes.position.array, off * 3); N.set(f.attributes.normal.array, off * 3); if (T) T.set(f.attributes.uv.array, off * 2); if (C) C.set(f.attributes.color.array, off * 3); off += f.attributes.position.count; f.dispose(); }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(P, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(N, 3)); if (T) geo.setAttribute('uv', new THREE.BufferAttribute(T, 2)); if (C) geo.setAttribute('color', new THREE.BufferAttribute(C, 3));
    geo.computeBoundingSphere();
    const m = new THREE.Mesh(geo, mat); m.castShadow = cast; if (mat.transparent) m.renderOrder = -1; m.userData.baked = true; m.matrixAutoUpdate = false; g.add(m);
  }
  // 빈 무리 정리 + 움직이는 것 목록 (update 가 칸 전체를 훑지 않게)
  const prune = o => { for (const c of [...o.children]) prune(c); if (o !== g && o.isGroup && !o.children.length && !keep.has(o)) o.parent.remove(o); };
  prune(g);
  const anim = []; g.traverse(o => { if (o.userData.flicker || o.userData.wave || o.userData.spin || o.userData.puff) anim.push(o); });
  g.userData.anim = anim;
}

// ---------------- 나무 ----------------
/** 둥근 나무: 굵은 밑동 + 잎 뭉치 넷(짙은 속·밝은 겉). apples 면 사과가 달림 */
function leafTree(apples = false) {
  const t = new THREE.Group(), G = ['#4aa853', '#58bd5e', '#6bcf6c', '#8bdc7c'];
  t.add(part(new THREE.CylinderGeometry(0.13, 0.24, 1.1, 10), '#9b6a3c', { pos: [0, 0.55, 0] }));
  t.add(part(new THREE.CylinderGeometry(0.05, 0.09, 0.5, 6), '#9b6a3c', { pos: [0.22, 0.95, 0], rot: [0, 0, -0.8], outline: false }));
  const blob = (r, c, x, y, z) => t.add(part(new THREE.IcosahedronGeometry(r, 2), c, { pos: [x, y, z], scale: [1, 0.88, 1] }));
  blob(0.78, G[0], 0, 1.55, 0); blob(0.56, G[1], -0.46, 1.38, 0.2); blob(0.56, G[1], 0.5, 1.42, 0.12); blob(0.5, G[2], 0.08, 2.05, 0.1); blob(0.3, G[3], -0.2, 2.02, 0.42);
  if (apples) for (const [x, y, z] of [[0.52, 1.4, 0.5], [-0.42, 1.72, 0.5], [0.1, 1.2, 0.74], [-0.62, 1.3, 0.3], [0.3, 1.95, 0.5]]) t.add(part(new THREE.SphereGeometry(0.11, 10, 8), '#ff4f4f', { pos: [x, y, z], outline: false }));
  return t;
}
/** 뾰족한 전나무: 세 층 */
function pineTree() {
  const t = new THREE.Group();
  t.add(part(new THREE.CylinderGeometry(0.1, 0.16, 0.6, 8), '#8a5a2b', { pos: [0, 0.3, 0] }));
  [[0.8, 1.0, 0.95, '#3f9b55'], [0.62, 0.9, 1.6, '#4aad5e'], [0.42, 0.8, 2.2, '#5fc06c']].forEach(([r, h, y, c]) => t.add(part(new THREE.ConeGeometry(r, h, 12), c, { pos: [0, y, 0] })));
  return t;
}

// ---------------- 꾸미기 물건 ----------------
const flowerG = (c, h = 0.4) => {
  const f = new THREE.Group();
  f.add(part(new THREE.CylinderGeometry(0.03, 0.03, h, 5), '#3f9b3a', { pos: [0, h / 2, 0], outline: false }));
  for (let k = 0; k < 5; k++) { const a = (k / 5) * Math.PI * 2; f.add(part(new THREE.SphereGeometry(0.1, 8, 6), c, { pos: [Math.cos(a) * 0.11, h + 0.02, Math.sin(a) * 0.11], outline: false })); }
  f.add(part(new THREE.SphereGeometry(0.07, 8, 6), '#ffd451', { pos: [0, h + 0.05, 0], outline: false }));
  return f;
};
function buildItem(id) {
  const g = new THREE.Group();
  const S = (geo, c, o) => g.add(part(geo, c, o));
  switch (id) {
    case 'flower_r': for (const [x, z] of [[-0.25, 0], [0.2, 0.2], [0.1, -0.25]]) { const f = flowerG('#ff6b8a'); f.position.set(x, 0, z); g.add(f); } break;
    case 'flower_y': for (const [x, z] of [[-0.2, 0.15], [0.25, 0], [0, -0.25]]) { const f = flowerG('#ffd451'); f.position.set(x, 0, z); g.add(f); } break;
    case 'sunflower': { S(new THREE.CylinderGeometry(0.05, 0.05, 1.3, 6), '#3f9b3a', { pos: [0, 0.65, 0] }); S(new THREE.CylinderGeometry(0.35, 0.35, 0.08, 16), '#ffd451', { pos: [0, 1.35, 0.05], rot: [Math.PI / 2.3, 0, 0] }); S(new THREE.CylinderGeometry(0.18, 0.18, 0.1, 12), '#7a4a1e', { pos: [0, 1.36, 0.1], rot: [Math.PI / 2.3, 0, 0], outline: false }); break; }
    case 'mushroom': for (const [x, z, s] of [[0, 0, 1], [0.35, 0.2, 0.7]]) { S(new THREE.CylinderGeometry(0.1 * s, 0.13 * s, 0.35 * s, 8), '#fff6e3', { pos: [x, 0.17 * s, z] }); S(new THREE.SphereGeometry(0.3 * s, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), '#ff6b6b', { pos: [x, 0.33 * s, z] }); } break;
    case 'bush': [[-0.34, 0.3, 0.05, 0.4, '#4fb558'], [0.32, 0.3, 0.1, 0.38, '#5fc867'], [0, 0.42, -0.05, 0.46, '#58bd5e'], [0.05, 0.36, 0.3, 0.26, '#8bdc7c']].forEach(([x, y, z, r, c]) => S(new THREE.IcosahedronGeometry(r, 2), c, { pos: [x, y, z], scale: [1, 0.85, 1] })); S(new THREE.SphereGeometry(0.06, 6, 5), '#ff9ec4', { pos: [-0.2, 0.62, 0.3], outline: false }); S(new THREE.SphereGeometry(0.06, 6, 5), '#ffffff', { pos: [0.25, 0.58, 0.36], outline: false }); break;
    case 'tree': g.add(leafTree()); break;
    case 'appletree': g.add(leafTree(true)); break;
    case 'fence': for (const x of [-0.6, 0, 0.6]) S(new RoundedBoxGeometry(0.14, 0.7, 0.14, 2, 0.04), '#c98a4b', { pos: [x, 0.35, 0] }); for (const y of [0.25, 0.5]) S(new RoundedBoxGeometry(1.4, 0.1, 0.08, 2, 0.03), '#e0a56a', { pos: [0, y, 0] }); break;
    case 'stone': S(new THREE.CylinderGeometry(0.55, 0.6, 0.1, 10), '#d9d2bb', { pos: [0, 0.05, 0], shadow: false }); break;
    case 'lamp': S(new THREE.CylinderGeometry(0.06, 0.08, 1.6, 8), '#1b1f3b', { pos: [0, 0.8, 0], outline: false }); S(new RoundedBoxGeometry(0.35, 0.4, 0.35, 2, 0.06), '#fff3a0', { pos: [0, 1.75, 0], mat: new THREE.MeshBasicMaterial({ color: 0xfff3a0 }) }); S(new THREE.ConeGeometry(0.3, 0.2, 4), '#1b1f3b', { pos: [0, 2.05, 0], rot: [0, Math.PI / 4, 0] }); break;
    case 'bench': S(new RoundedBoxGeometry(1.2, 0.12, 0.45, 2, 0.04), '#c98a4b', { pos: [0, 0.45, 0] }); S(new RoundedBoxGeometry(1.2, 0.35, 0.1, 2, 0.04), '#c98a4b', { pos: [0, 0.7, -0.2] }); for (const x of [-0.5, 0.5]) S(new THREE.BoxGeometry(0.08, 0.45, 0.4), '#1b1f3b', { pos: [x, 0.22, 0], outline: false }); break;
    case 'mailbox': S(new THREE.CylinderGeometry(0.05, 0.05, 0.8, 6), '#8a5a2b', { pos: [0, 0.4, 0] }); S(new RoundedBoxGeometry(0.4, 0.35, 0.55, 2, 0.12), '#ff5a5a', { pos: [0, 0.95, 0] }); S(new THREE.BoxGeometry(0.04, 0.25, 0.12), '#ffd451', { pos: [0.22, 1.1, 0.1], outline: false }); break;
    case 'pond': S(new THREE.CylinderGeometry(0.68, 0.7, 0.06, 20), '#5ec4ef', { pos: [0, 0.04, 0], shadow: false }); for (let k = 0; k < 8; k++) { const a = (k / 8) * Math.PI * 2; S(new THREE.SphereGeometry(0.13, 8, 6), '#c9ccd6', { pos: [Math.cos(a) * 0.72, 0.06, Math.sin(a) * 0.72], scale: [1, 0.6, 1], outline: false }); } S(new THREE.CylinderGeometry(0.15, 0.15, 0.02, 10), '#6cc24a', { pos: [0.2, 0.08, 0.1], outline: false }); break;
    case 'bonfire': for (let k = 0; k < 3; k++) S(new THREE.CylinderGeometry(0.06, 0.06, 0.7, 6), '#8a5a2b', { pos: [0, 0.1, 0], rot: [Math.PI / 2, (k * Math.PI) / 3, 0] }); S(new THREE.ConeGeometry(0.25, 0.55, 10), '#ffb02e', { pos: [0, 0.4, 0] }); S(new THREE.ConeGeometry(0.13, 0.35, 10), '#ffe066', { pos: [0, 0.35, 0.05], outline: false }); g.userData.flicker = g.children[g.children.length - 2]; break;
    case 'pumpkin': S(new THREE.SphereGeometry(0.4, 14, 10), '#ff8a1e', { pos: [0, 0.32, 0], scale: [1.2, 0.85, 1.2] }); S(new THREE.CylinderGeometry(0.05, 0.06, 0.18, 6), '#3f9b3a', { pos: [0, 0.68, 0] }); break;
    case 'snowman': S(new THREE.SphereGeometry(0.42, 14, 10), '#ffffff', { pos: [0, 0.4, 0] }); S(new THREE.SphereGeometry(0.3, 14, 10), '#ffffff', { pos: [0, 0.98, 0] }); S(new THREE.ConeGeometry(0.06, 0.25, 8), '#ff8a1e', { pos: [0, 0.98, 0.32], rot: [Math.PI / 2, 0, 0], outline: false }); S(new THREE.CylinderGeometry(0.2, 0.2, 0.25, 12), '#1b1f3b', { pos: [0, 1.35, 0] }); break;
    case 'tent': { const t = new THREE.ConeGeometry(0.9, 1.3, 4); t.rotateY(Math.PI / 4); S(t, '#ffd451', { pos: [0, 0.65, 0] }); S(new THREE.ConeGeometry(0.3, 0.7, 3), '#1b1f3b', { pos: [0, 0.35, 0.55], outline: false }); break; }
    case 'slide': S(new RoundedBoxGeometry(0.7, 1.3, 0.7, 2, 0.08), '#4db3ff', { pos: [-0.35, 0.65, 0] }); { const sl = new RoundedBoxGeometry(0.55, 0.08, 1.6, 2, 0.03); S(sl, '#ffd451', { pos: [0.35, 0.65, 0], rot: [0, 0, -0.75] }); } break;
    case 'flag': S(new THREE.CylinderGeometry(0.04, 0.04, 1.8, 6), '#1b1f3b', { pos: [0, 0.9, 0], outline: false }); S(new THREE.BoxGeometry(0.7, 0.42, 0.03), '#ff5a5a', { pos: [0.36, 1.55, 0] }); g.userData.wave = g.children[g.children.length - 1]; break;
    case 'statue': S(new RoundedBoxGeometry(0.8, 0.5, 0.8, 2, 0.08), '#c9ccd6', { pos: [0, 0.25, 0] }); { const st = new THREE.Shape(); for (let k = 0; k < 10; k++) { const r = k % 2 ? 0.2 : 0.45, a = (k / 10) * Math.PI * 2 + Math.PI / 2; k ? st.lineTo(Math.cos(a) * r, Math.sin(a) * r) : st.moveTo(Math.cos(a) * r, Math.sin(a) * r); } const geo = new THREE.ExtrudeGeometry(st, { depth: 0.2, bevelEnabled: false }); geo.center(); S(geo, '#ffd23f', { pos: [0, 1.0, 0] }); g.userData.spin = g.children[g.children.length - 1]; } break;
    default: S(new THREE.SphereGeometry(0.3, 10, 8), '#ff8aa8', { pos: [0, 0.3, 0] });
  }
  return g;
}

// ---------------- 마을 ----------------
/** 🖌️ 마을 땅 그림(한 장): 얼룩진 풀밭 · 구불구불한 흙길(짙은 가장자리 + 밝은 가운데 + 자갈) · 들꽃 · 둥근 섬 모서리
 *  2026-12-10 밤: 예전에는 단색 풀밭 위에 반듯한 베이지 띠 → 시제품처럼 보였다 */
function groundTex(W, D, R) {
  const K = 30, cw = Math.round(W * K), ch = Math.round(D * K);   // 1m = 30px
  const c = document.createElement('canvas'); c.width = cw; c.height = ch;
  const g = c.getContext('2d'), X = x => (x + W / 2) * K, Z = z => (z + D / 2) * K;
  // 둥근 섬 모양으로 자르기
  g.beginPath(); g.roundRect(0, 0, cw, ch, R * K); g.clip();
  const base = g.createLinearGradient(0, 0, 0, ch); base.addColorStop(0, '#a9da76'); base.addColorStop(1, '#93cf63');
  g.fillStyle = base; g.fillRect(0, 0, cw, ch);
  for (let i = 0; i < 260; i++) {   // 얼룩: 밝고 짙은 풀빛이 번져 있음
    const x = Math.random() * cw, y = Math.random() * ch, r = 30 + Math.random() * 110, gr = g.createRadialGradient(x, y, 0, x, y, r);
    const col = i % 3 === 0 ? '196,236,140' : i % 3 === 1 ? '122,190,84' : '160,216,104';
    gr.addColorStop(0, `rgba(${col},0.34)`); gr.addColorStop(1, `rgba(${col},0)`); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  for (let i = 0; i < 5200; i++) {  // 풀잎
    const x = Math.random() * cw, y = Math.random() * ch, k = Math.random();
    g.strokeStyle = k < 0.5 ? 'rgba(104,172,72,0.55)' : 'rgba(206,240,150,0.6)'; g.lineWidth = 1.6;
    g.beginPath(); g.moveTo(x, y); g.lineTo(x + (Math.random() - 0.5) * 4, y - 5 - Math.random() * 5); g.stroke();
  }
  const FL = ['#ffffff', '#ffe066', '#ff9ec4', '#c9a7ff', '#ffb37a'];
  for (let i = 0; i < 520; i++) {   // 들꽃 (꽃잎 넷 + 노란 가운데)
    const x = Math.random() * cw, y = Math.random() * ch, col = FL[i % FL.length];
    g.fillStyle = col; for (let k = 0; k < 4; k++) { g.beginPath(); g.arc(x + Math.cos(k * 1.57) * 2.6, y + Math.sin(k * 1.57) * 2.6, 2.2, 0, 7); g.fill(); }
    g.fillStyle = '#ffcf33'; g.beginPath(); g.arc(x, y, 1.5, 0, 7); g.fill();
  }
  // 흙길: 세로·가로 줄을 살짝 구불구불하게
  const lines = [];
  for (let cI = 0; cI <= VILLAGE.COLS; cI++) lines.push({ v: true, at: (cI - VILLAGE.COLS / 2) * (PS + GAP) });
  for (let r = 0; r <= VILLAGE.ROWS; r++) lines.push({ v: false, at: (r - VILLAGE.ROWS / 2) * (PS + GAP) });
  const path = (L, wob) => {
    g.beginPath();
    const len = L.v ? D - 5 : W - 5, n = 40;
    for (let k = 0; k <= n; k++) {
      const t = -len / 2 + (len * k) / n, o = Math.sin(t * 0.55 + L.at) * wob;
      const px = L.v ? X(L.at + o) : X(t), py = L.v ? Z(t) : Z(L.at + o);
      k ? g.lineTo(px, py) : g.moveTo(px, py);
    }
  };
  g.lineCap = g.lineJoin = 'round';
  const RW = GAP * 0.86 * K;
  for (const [w, col] of [[RW + 16, 'rgba(120,160,70,0.5)'], [RW + 7, '#cfa96e'], [RW, '#e9d09c'], [RW * 0.55, 'rgba(250,232,188,0.75)']]) {
    g.strokeStyle = col; g.lineWidth = w; for (const L of lines) { path(L, 0.16); g.stroke(); }
  }
  for (let i = 0; i < 900; i++) {   // 자갈·흙 얼룩 (길 위에만)
    const L = lines[i % lines.length], len = L.v ? D - 5 : W - 5, t = (Math.random() - 0.5) * len, o = (Math.random() - 0.5) * GAP * 0.7;
    const px = L.v ? X(L.at + o) : X(t), py = L.v ? Z(t) : Z(L.at + o);
    g.fillStyle = i % 3 ? 'rgba(196,160,104,0.55)' : 'rgba(255,244,214,0.7)';
    g.beginPath(); g.ellipse(px, py, 2 + Math.random() * 4, 1.5 + Math.random() * 2.5, Math.random() * 3, 0, 7); g.fill();
  }
  // 섬 가장자리: 안쪽으로 살짝 짙은 풀 띠
  g.strokeStyle = 'rgba(96,160,70,0.5)'; g.lineWidth = 26; g.beginPath(); g.roundRect(0, 0, cw, ch, R * K); g.stroke();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}
/** 땅 한 칸 그림: own = 가꾼 잔디(밝은 풀 + 돌 테두리) / 빈 땅 = 갈아 놓은 흙(이랑 + 말뚝 줄) */
const padCache = {};
function padTex(own) {
  if (padCache[own]) return padCache[own];
  const N = 384, c = document.createElement('canvas'); c.width = c.height = N; const g = c.getContext('2d');
  g.beginPath(); g.roundRect(6, 6, N - 12, N - 12, 46); g.clip();
  if (own) {
    g.fillStyle = '#b9e98a'; g.fillRect(0, 0, N, N);
    for (let i = 0; i < 60; i++) { const x = Math.random() * N, y = Math.random() * N, r = 20 + Math.random() * 50, gr = g.createRadialGradient(x, y, 0, x, y, r); gr.addColorStop(0, i % 2 ? 'rgba(214,246,160,0.5)' : 'rgba(150,214,104,0.45)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(x - r, y - r, r * 2, r * 2); }
    for (let i = 0; i < 700; i++) { const x = Math.random() * N, y = Math.random() * N; g.strokeStyle = i % 2 ? 'rgba(120,190,84,0.6)' : 'rgba(226,250,176,0.7)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(x, y); g.lineTo(x + 1, y - 6); g.stroke(); }
    g.strokeStyle = '#f4ead2'; g.lineWidth = 14; g.setLineDash([22, 10]); g.lineCap = 'round'; g.beginPath(); g.roundRect(15, 15, N - 30, N - 30, 38); g.stroke();   // 돌 테두리
    g.setLineDash([]); g.strokeStyle = 'rgba(120,150,90,0.55)'; g.lineWidth = 3; g.beginPath(); g.roundRect(6, 6, N - 12, N - 12, 46); g.stroke();
  } else {
    g.fillStyle = '#e4d0a4'; g.fillRect(0, 0, N, N);
    for (let y = 26; y < N; y += 30) { g.strokeStyle = 'rgba(176,140,90,0.3)'; g.lineWidth = 8; g.beginPath(); g.moveTo(20, y); for (let x = 20; x <= N - 20; x += 24) g.lineTo(x, y + Math.sin(x * 0.05 + y) * 3); g.stroke(); g.strokeStyle = 'rgba(255,240,206,0.5)'; g.lineWidth = 3; g.beginPath(); g.moveTo(20, y - 8); g.lineTo(N - 20, y - 8); g.stroke(); }
    g.strokeStyle = 'rgba(255,255,255,0.85)'; g.lineWidth = 5; g.setLineDash([16, 14]); g.beginPath(); g.roundRect(16, 16, N - 32, N - 32, 36); g.stroke();   // 말뚝 줄
    g.setLineDash([]); g.strokeStyle = 'rgba(150,110,60,0.6)'; g.lineWidth = 4; g.beginPath(); g.roundRect(6, 6, N - 12, N - 12, 46); g.stroke();
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; t.userData.shared = true;   // 여러 칸이 함께 씀 → 칸을 다시 지을 때 지우지 않음
  return (padCache[own] = t);
}

export function createVillage({ camera, canvas }) {
  const scene = new THREE.Scene();
  scene.background = null;   // 마을 그림 배경 (CSS #world[data-bg=village]) — 섬만 3D
  // 🎨 공통 룩: 왼쪽 위에서 오는 따뜻한 햇빛 (look.js) — 마을은 넓어서 그림자 범위를 크게
  const { sun } = lightScene(scene, { night: NIGHT, shadow: 32 });
  sun.position.set(-16, 30, 18); sun.shadow.mapSize.set(2048, 2048); sun.shadow.camera.far = 90; sun.shadow.camera.updateProjectionMatrix();

  const W = VILLAGE.COLS * (PS + GAP) + 10, D = VILLAGE.ROWS * (PS + GAP) + 10, R = 4.5;
  // 섬: 둥근 모서리 흙 덩어리(옆면 = 흙 절벽) + 위에 그림 한 장
  { const sh = new THREE.Shape(); const w = W / 2, d = D / 2;
    sh.moveTo(-w + R, -d); sh.lineTo(w - R, -d); sh.quadraticCurveTo(w, -d, w, -d + R); sh.lineTo(w, d - R); sh.quadraticCurveTo(w, d, w - R, d); sh.lineTo(-w + R, d); sh.quadraticCurveTo(-w, d, -w, d - R); sh.lineTo(-w, -d + R); sh.quadraticCurveTo(-w, -d, -w + R, -d);
    const body = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 2.2, bevelEnabled: true, bevelSize: 0.25, bevelThickness: 0.3, bevelSegments: 3 }), new THREE.MeshLambertMaterial({ color: 0xb98a5a }));
    body.rotation.x = Math.PI / 2; body.position.y = -0.32; scene.add(body);
    const lip = new THREE.Mesh(new THREE.ExtrudeGeometry(sh, { depth: 0.3, bevelEnabled: true, bevelSize: 0.32, bevelThickness: 0.2, bevelSegments: 3 }), new THREE.MeshLambertMaterial({ color: 0x86c85a }));   // 풀 처마
    lip.rotation.x = Math.PI / 2; lip.position.y = -0.24; scene.add(lip); }
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(W, D), new THREE.MeshLambertMaterial({ map: groundTex(W, D, R), transparent: true, alphaTest: 0.5 }));
  ground.rotation.x = -Math.PI / 2; ground.position.y = 0.012; ground.receiveShadow = true; scene.add(ground);

  // 풍경은 네 덩어리(왼앞·오른앞·왼뒤·오른뒤)에 모았다가 굽는다 — 하나로 합치면 화면 밖에 있어도 늘 다 그려서(가려 내기 단위)
  const chunks = [0, 1, 2, 3].map(() => { const c = new THREE.Group(); scene.add(c); return c; });
  const chunk = (x, z) => chunks[(x < 0 ? 0 : 1) + (z < 0 ? 0 : 2)];
  // 가장자리 숲: 둥근 나무·사과나무·전나무를 두 줄로 겹쳐 심고, 사이사이 덤불·바위·꽃
  const border = (t, off) => {   // 둘레를 따라 0~1 → 자리
    const per = 2 * (W + D), s = ((t % 1) + 1) % 1 * per, w = W / 2 - off, d = D / 2 - off;
    if (s < W) return [-W / 2 + s, d]; if (s < W + D) return [w, D / 2 - (s - W)]; if (s < 2 * W + D) return [W / 2 - (s - W - D), -d]; return [-w, -D / 2 + (s - 2 * W - D)];
  };
  for (let k = 0; k < 64; k++) {
    const [x, z] = border(k / 64 + rnd(-0.004, 0.004), k % 2 ? 1.3 : 2.6);
    if (z > D / 2 - 4 && Math.abs(x) < 4.5) continue; // 입구
    const tr = k % 5 === 0 ? pineTree() : leafTree(k % 7 === 3); tr.position.set(x, 0, z); tr.scale.setScalar(rnd(0.95, 1.5)); tr.rotation.y = rnd(0, 6); chunk(x, z).add(tr);
    const bs = blobShadow(2.6, 2.6, 0.5); bs.position.set(x + 0.3, 0.03, z + 0.2); bs.userData.mergeOk = true; chunk(x, z).add(bs);
  }
  for (let k = 0; k < 40; k++) {
    const [x, z] = border(k / 40 + 0.012, 3.7 + (k % 3) * 0.35);
    if (z > D / 2 - 5 && Math.abs(x) < 4.5) continue;
    const it = k % 4 === 0 ? part(new THREE.IcosahedronGeometry(0.42, 1), '#c9ccd6', { scale: [1.2, 0.7, 1], rot: [0, rnd(0, 3), 0] }) : buildItem(['bush', 'flower_r', 'flower_y'][k % 3]);
    it.position.set(x, k % 4 === 0 ? 0.18 : 0, z); it.scale.multiplyScalar(rnd(0.9, 1.3)); chunk(x, z).add(it);
  }
  // 길 네거리마다 가로등 (밤에는 불빛)
  for (let c = 1; c < VILLAGE.COLS; c++) for (let r = 1; r < VILLAGE.ROWS; r++) {
    const lp = buildItem('lamp'); lp.position.set((c - VILLAGE.COLS / 2) * (PS + GAP) + GAP * 0.52, 0, (r - VILLAGE.ROWS / 2) * (PS + GAP) + GAP * 0.52); lp.scale.setScalar(1.15); chunk(lp.position.x, lp.position.z).add(lp);
    if (NIGHT) { const gl = blobShadow(4.2, 4.2, 0.55); gl.material = gl.material.clone(); gl.material.color.set(0xffe9a0); gl.material.blending = THREE.AdditiveBlending; gl.position.copy(lp.position).setY(0.04); scene.add(gl); }
  }
  for (const c of chunks) bakePlot(c);
  // 입구 아치
  const arch = new THREE.Group(); arch.position.set(0, 0, D / 2 - 1.6); scene.add(arch);
  for (const x of [-2, 2]) { arch.add(part(new THREE.CylinderGeometry(0.2, 0.24, 3, 12), '#c98a4b', { pos: [x, 1.5, 0] })); arch.add(part(new RoundedBoxGeometry(0.7, 0.3, 0.7, 2, 0.08), '#b9b2a6', { pos: [x, 0.15, 0] })); arch.add(part(new THREE.SphereGeometry(0.26, 12, 10), '#ffd451', { pos: [x, 3.75, 0] })); }
  arch.add(part(new RoundedBoxGeometry(4.9, 0.8, 0.32, 2, 0.12), '#ff8aa8', { pos: [0, 3.1, 0] }));
  {
    const c = document.createElement('canvas'); c.width = 512; c.height = 80; const x = c.getContext('2d');
    x.fillStyle = '#ff8aa8'; x.fillRect(0, 0, 512, 80); x.fillStyle = '#fff'; x.font = 'bold 54px Jua, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('몽몽 마을', 256, 44);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 0.68), new THREE.MeshBasicMaterial({ map: t })); sign.position.set(0, 3.1, 0.18); arch.add(sign);
  }

  // 땅
  const plots = [];
  const selRing = new THREE.Mesh(new THREE.RingGeometry(PS * 0.72, PS * 0.76, 4, 1), new THREE.MeshBasicMaterial({ color: 0xffd451, transparent: true, opacity: 0.95 }));
  selRing.rotation.x = -Math.PI / 2; selRing.rotation.z = Math.PI / 4; selRing.visible = false; scene.add(selRing);
  const cursor = new THREE.Mesh(new THREE.PlaneGeometry(CELL * 0.92, CELL * 0.92), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.45 }));
  cursor.rotation.x = -Math.PI / 2; cursor.visible = false; scene.add(cursor);
  const gridLines = new THREE.Group(); scene.add(gridLines); gridLines.visible = false;
  for (let k = 0; k <= VILLAGE.CELLS; k++) {
    const m = new THREE.LineBasicMaterial({ color: 0x1b1f3b, transparent: true, opacity: 0.25 });
    const a = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(-PS / 2 + k * CELL, 0.06, -PS / 2), new THREE.Vector3(-PS / 2 + k * CELL, 0.06, PS / 2)]);
    const b = new THREE.BufferGeometry().setFromPoints([new THREE.Vector3(-PS / 2, 0.06, -PS / 2 + k * CELL), new THREE.Vector3(PS / 2, 0.06, -PS / 2 + k * CELL)]);
    gridLines.add(new THREE.Line(a, m), new THREE.Line(b, m));
  }
  function forSaleSign() {
    const g = new THREE.Group();
    g.add(part(new THREE.CylinderGeometry(0.06, 0.06, 1.2, 6), '#8a5a2b', { pos: [0, 0.6, 0] }));
    const c = document.createElement('canvas'); c.width = 256; c.height = 128; const x = c.getContext('2d');
    x.fillStyle = '#fff6e3'; x.fillRect(0, 0, 256, 128); x.strokeStyle = '#1b1f3b'; x.lineWidth = 10; x.strokeRect(5, 5, 246, 118);
    x.fillStyle = '#1b1f3b'; x.font = 'bold 56px Jua, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('빈 땅', 128, 68);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    const b = new THREE.Mesh(new THREE.BoxGeometry(1.3, 0.65, 0.08), [new THREE.MeshToonMaterial({ color: 0xfff6e3 }), new THREE.MeshToonMaterial({ color: 0xfff6e3 }), new THREE.MeshToonMaterial({ color: 0xfff6e3 }), new THREE.MeshToonMaterial({ color: 0xfff6e3 }), new THREE.MeshBasicMaterial({ map: t }), new THREE.MeshToonMaterial({ color: 0xfff6e3 })]);
    b.position.y = 1.3; g.add(b);
    return g;
  }

  let data = { plots: {} };
  function buildPlot(i) {
    if (plots[i]) { scene.remove(plots[i]); plots[i].traverse(o => { if (o.userData.baked) o.geometry.dispose(); }); disposeGroup(plots[i]); }
    const P = data.plots[i], g = new THREE.Group(), c = plotCenter(i);
    g.position.copy(c);
    // 땅 칸: 둥근 모서리 그림 한 장 (가꾼 잔디 / 갈아 놓은 흙)
    const tile = new THREE.Mesh(new THREE.PlaneGeometry(PS + 0.5, PS + 0.5), new THREE.MeshLambertMaterial({ map: padTex(!!P), transparent: true, alphaTest: 0.5 }));
    tile.rotation.x = -Math.PI / 2; tile.position.y = 0.03; tile.receiveShadow = true; tile.userData.flat = true; g.add(tile);
    if (!P) { const s = forSaleSign(); s.position.set(0, 0, 0.5); g.add(s); }
    else {
      if (P.h) { const h = buildHouse(P.h, P.wall, P.roof); h.position.set(0, 0.04, -CELL * 1.5); g.add(h); }
      for (const [id, cx, cz, r] of P.items) {
        const it = buildItem(id); const p = cellPos(i, cx, cz).sub(c);
        it.position.set(p.x, 0.04, p.z); it.rotation.y = (r * Math.PI) / 2; it.userData.cell = [cx, cz]; g.add(it);
      }
    }
    g.traverse(o => { if (o.isMesh && !o.userData.flat && !o.userData.puff) o.castShadow = true; });
    bakePlot(g);
    scene.add(g); plots[i] = g;
  }
  function setData(town) {
    data = town || { plots: {} };
    for (let i = 0; i < VILLAGE.COLS * VILLAGE.ROWS; i++) buildPlot(i);
  }

  // 돌아다니는 몽몽이
  const walkers = [];
  function setWalkers(mons) {
    for (const w of walkers) { scene.remove(w.g); disposeGroup(w.g); }
    walkers.length = 0;
    mons.slice(0, 8).forEach(m => {
      const g = buildMonster(m); g.scale.setScalar(0.95);   // 2026-12-20: 0.55 는 위에서 내려다보면 너무 작아 몽몽이가 거의 안 보였다
      g.userData.lean = -0.6;   // 위에서 내려다보는 카메라 쪽으로 몸을 살짝 젖혀 납작해 보이지 않게
      g.position.set(rnd(-W / 3, W / 3), 0.05, rnd(-D / 3, D / 3)); scene.add(g);
      walkers.push({ g, tgt: roadSpot(), wait: rnd(0, 2), hop: 0 });
    });
  }
  function roadSpot() {
    if (Math.random() < 0.5) { const c = Math.floor(rnd(0, VILLAGE.COLS + 1)); return { x: (c - VILLAGE.COLS / 2) * (PS + GAP), z: rnd(-D / 2 + 3, D / 2 - 3) }; }
    const r = Math.floor(rnd(0, VILLAGE.ROWS + 1)); return { x: rnd(-W / 2 + 3, W / 2 - 3), z: (r - VILLAGE.ROWS / 2) * (PS + GAP) };
  }

  // ---------- 카메라 · 입력 ----------
  const cam = { x: 0, z: 2, d: 30 };
  const camT = { ...cam };
  const clamp = () => { camT.x = Math.max(-W / 2, Math.min(W / 2, camT.x)); camT.z = Math.max(-D / 2, Math.min(D / 2, camT.z)); camT.d = Math.max(9, Math.min(42, camT.d)); };
  let active = false, onTap = null;
  const ptrs = new Map(); let moved = 0, pinch0 = 0;
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), plane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), hit = new THREE.Vector3();
  function groundAt(x, y) {
    const r = canvas.getBoundingClientRect();
    ndc.set(((x - r.left) / r.width) * 2 - 1, -((y - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    return ray.ray.intersectPlane(plane, hit) ? hit.clone() : null;
  }
  function locate(p) {
    for (let i = 0; i < VILLAGE.COLS * VILLAGE.ROWS; i++) {
      const c = plotCenter(i), lx = p.x - c.x, lz = p.z - c.z;
      if (Math.abs(lx) <= PS / 2 && Math.abs(lz) <= PS / 2) return { plot: i, cx: Math.min(4, Math.floor((lx + PS / 2) / CELL)), cz: Math.min(4, Math.floor((lz + PS / 2) / CELL)) };
    }
    return null;
  }
  canvas.addEventListener('pointerdown', e => { if (!active) return; ptrs.set(e.pointerId, { x: e.clientX, y: e.clientY }); moved = 0; if (ptrs.size === 2) { const [a, b] = [...ptrs.values()]; pinch0 = Math.hypot(a.x - b.x, a.y - b.y); } });
  canvas.addEventListener('pointermove', e => {
    if (!active || !ptrs.has(e.pointerId)) { if (active && e.pointerType === 'mouse') hover(e); return; }
    const p = ptrs.get(e.pointerId), dx = e.clientX - p.x, dy = e.clientY - p.y;
    if (ptrs.size === 1) {
      moved += Math.abs(dx) + Math.abs(dy);
      const k = camT.d / canvas.clientHeight * 1.3;
      camT.x -= dx * k; camT.z -= dy * k * 1.3; clamp();
    } else if (ptrs.size === 2) {
      p.x = e.clientX; p.y = e.clientY;
      const [a, b] = [...ptrs.values()], dd = Math.hypot(a.x - b.x, a.y - b.y);
      if (pinch0) { camT.d *= pinch0 / dd; clamp(); } pinch0 = dd; moved = 99; return;
    }
    p.x = e.clientX; p.y = e.clientY;
  });
  const up = e => {
    if (!active || !ptrs.has(e.pointerId)) return;
    ptrs.delete(e.pointerId);
    if (ptrs.size === 0 && moved < 10) { const g = groundAt(e.clientX, e.clientY); const L = g && locate(g); onTap?.(L); }
  };
  canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', e => ptrs.delete(e.pointerId));
  canvas.addEventListener('wheel', e => { if (!active) return; e.preventDefault(); camT.d *= 1 + Math.sign(e.deltaY) * 0.1; clamp(); }, { passive: false });
  let editPlot = null;
  function hover(e) {
    const g = groundAt(e.clientX, e.clientY), L = g && locate(g);
    cursor.visible = !!(L && editPlot === L.plot);
    if (cursor.visible) { const p = cellPos(L.plot, L.cx, L.cz); cursor.position.set(p.x, 0.13, p.z); cursor.material.color.set(isHouseCell(L.cx, L.cz) ? 0xff5a5a : 0xffffff); }
  }

  function select(i, edit = false) {
    editPlot = edit ? i : null;
    if (i == null) { selRing.visible = false; gridLines.visible = false; cursor.visible = false; return; }
    const c = plotCenter(i);
    selRing.visible = true; selRing.position.set(c.x, 0.14, c.z);
    gridLines.visible = edit; gridLines.position.set(c.x, 0.08, c.z);
  }
  function focus(i, d = 19) { const c = plotCenter(i); camT.x = c.x; camT.z = c.z + 3.2; camT.d = d; clamp(); }
  function overview() { camT.x = 0; camT.z = 2; camT.d = 30; }
  function flashCell(i, cx, cz) {
    const p = cellPos(i, cx, cz);
    const m = new THREE.Mesh(new THREE.PlaneGeometry(CELL, CELL), new THREE.MeshBasicMaterial({ color: 0xffd451, transparent: true, opacity: 0.8 }));
    m.rotation.x = -Math.PI / 2; m.position.set(p.x, 0.15, p.z); scene.add(m);
    gsap.to(m.material, { opacity: 0, duration: 0.5, onComplete: () => { scene.remove(m); m.geometry.dispose(); m.material.dispose(); } });
  }

  function update(dt, t) {
    for (const k of ['x', 'z', 'd']) cam[k] += (camT[k] - cam[k]) * Math.min(1, dt * 6);
    camera.position.set(cam.x, cam.d * 0.78, cam.z + cam.d * 0.72);
    camera.lookAt(cam.x, 0, cam.z);
    for (const w of walkers) stepWalker(w, dt, roadSpot, 0.05, 1.5);   // 걸음새마다 다르게 (monster.js)
    selRing.material.opacity = 0.6 + Math.sin(t * 4) * 0.35;
    for (const g of plots) for (const o of g?.userData.anim || []) {
      if (o.userData.flicker) o.userData.flicker.scale.y = 1 + Math.sin(t * 12) * 0.12;
      if (o.userData.wave) o.userData.wave.rotation.y = Math.sin(t * 3) * 0.25;
      if (o.userData.spin) o.userData.spin.rotation.y += dt;
      if (o.userData.puff) { const u = o.userData.puff, k = (t * 0.35 + u.ph) % 1; o.position.y = u.y0 + k * 0.9; o.position.x = u.x0 + Math.sin(k * 5 + u.ph) * 0.12; o.scale.setScalar(0.7 + k * 0.9); o.material.opacity = 0.55 * (1 - k); }
    }
  }

  return {
    scene, update, setData, buildPlot: i => buildPlot(i), setWalkers, select, focus, overview, flashCell,
    setActive(v) { active = v; ptrs.clear(); if (!v) { cursor.visible = false; } },
    onTap(fn) { onTap = fn; },
  };
}
