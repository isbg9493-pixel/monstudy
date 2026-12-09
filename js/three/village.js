// 몽몽 마을 3D — 땅 12칸, 집 5종(벽·지붕 색), 꾸미기 물건 20종, 끌어서 둘러보기·핀치 확대
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { part, buildMonster, animateMonster, disposeGroup } from './monster.js';
import { VILLAGE, isHouseCell } from '../levels.js';

const gsap = window.gsap;
const CELL = 1.5, PS = VILLAGE.CELLS * CELL, GAP = 2.2;
const rnd = (a, b) => a + Math.random() * (b - a);

export const plotCenter = i => {
  const c = i % VILLAGE.COLS, r = Math.floor(i / VILLAGE.COLS);
  return new THREE.Vector3((c - (VILLAGE.COLS - 1) / 2) * (PS + GAP), 0, (r - (VILLAGE.ROWS - 1) / 2) * (PS + GAP));
};
const cellPos = (i, cx, cz) => plotCenter(i).add(new THREE.Vector3((cx - 2) * CELL, 0, (cz - 2) * CELL));

// ---------------- 집 ----------------
function buildHouse(type, wall, roof) {
  const g = new THREE.Group();
  const door = (x, z, h = 1.1) => g.add(part(new RoundedBoxGeometry(0.7, h, 0.12, 2, 0.06), '#8a5a2b', { pos: [x, h / 2, z] }));
  const win = (x, y, z) => { g.add(part(new RoundedBoxGeometry(0.55, 0.55, 0.1, 2, 0.05), '#bfe9ff', { pos: [x, y, z] })); };
  if (type === 'cottage') {
    g.add(part(new RoundedBoxGeometry(3.4, 1.9, 2.4, 3, 0.12), wall, { pos: [0, 0.95, 0] }));
    for (let k = 0; k < 4; k++) g.add(part(new THREE.CylinderGeometry(0.09, 0.09, 3.5, 8), '#a26a3a', { pos: [0, 0.3 + k * 0.45, 1.22], rot: [0, 0, Math.PI / 2], outline: false }));
    const r = new THREE.CylinderGeometry(0.01, 2.3, 1.6, 4, 1); r.rotateY(Math.PI / 4);
    g.add(part(r, roof, { pos: [0, 2.7, 0], scale: [1.15, 1, 0.85] }));
    g.add(part(new RoundedBoxGeometry(0.4, 0.9, 0.4, 2, 0.06), '#9aa3b5', { pos: [0.9, 3.0, -0.3] }));
    door(0, 1.23); win(-1.05, 1.15, 1.24); win(1.05, 1.15, 1.24);
  } else if (type === 'mushroom') {
    g.add(part(new THREE.CylinderGeometry(1.1, 1.35, 2.0, 20), wall, { pos: [0, 1.0, 0] }));
    g.add(part(new THREE.SphereGeometry(2.1, 24, 14, 0, Math.PI * 2, 0, Math.PI / 2), roof, { pos: [0, 1.85, 0], scale: [1, 0.85, 1] }));
    for (const [x, z, y] of [[0.8, 1.2, 2.9], [-1.0, 0.7, 3.0], [0.2, -0.6, 3.5], [-0.5, 1.5, 2.6], [1.4, -0.4, 2.8]]) g.add(part(new THREE.SphereGeometry(0.22, 10, 8), '#ffffff', { pos: [x, y, z], scale: [1, 0.5, 1], outline: false }));
    door(0, 1.24, 1.0); win(0.75, 1.3, 1.08);
  } else if (type === 'brick') {
    g.add(part(new RoundedBoxGeometry(3.4, 2.4, 2.4, 3, 0.1), wall, { pos: [0, 1.2, 0] }));
    for (let y = 0.4; y < 2.3; y += 0.4) g.add(part(new THREE.BoxGeometry(3.42, 0.04, 2.42), '#00000022', { pos: [0, y, 0], outline: false, mat: new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.12 }) }));
    g.add(part(new RoundedBoxGeometry(3.8, 0.35, 2.8, 2, 0.1), roof, { pos: [0, 2.55, 0] }));
    g.add(part(new RoundedBoxGeometry(2.4, 0.9, 1.8, 2, 0.1), wall, { pos: [0, 3.15, -0.1] }));
    g.add(part(new RoundedBoxGeometry(2.7, 0.25, 2.1, 2, 0.08), roof, { pos: [0, 3.65, -0.1] }));
    door(0, 1.23); win(-1.1, 1.4, 1.23); win(1.1, 1.4, 1.23); win(0, 3.15, 0.82);
  } else if (type === 'tower') {
    g.add(part(new THREE.CylinderGeometry(1.2, 1.4, 3.6, 18), wall, { pos: [0, 1.8, 0] }));
    g.add(part(new THREE.ConeGeometry(1.6, 1.9, 18), roof, { pos: [0, 4.55, 0] }));
    g.add(part(new THREE.SphereGeometry(0.3, 12, 8), '#ffd451', { pos: [0, 5.65, 0] }));
    g.add(part(new RoundedBoxGeometry(1.6, 1.4, 1.6, 2, 0.1), wall, { pos: [1.4, 0.7, 0.3] }));
    g.add(part(new THREE.ConeGeometry(1.25, 0.9, 4), roof, { pos: [1.4, 1.85, 0.3], rot: [0, Math.PI / 4, 0] }));
    door(0, 1.3); win(0, 2.6, 1.22); win(1.4, 0.8, 1.12);
  } else { // castle
    g.add(part(new RoundedBoxGeometry(3.2, 2.4, 2.2, 3, 0.1), wall, { pos: [0, 1.2, 0] }));
    for (const [x, z] of [[-1.6, -1.1], [1.6, -1.1], [-1.6, 1.1], [1.6, 1.1]]) {
      g.add(part(new THREE.CylinderGeometry(0.5, 0.55, 3.2, 14), wall, { pos: [x, 1.6, z] }));
      g.add(part(new THREE.ConeGeometry(0.65, 1.1, 14), roof, { pos: [x, 3.75, z] }));
    }
    for (let k = -2; k <= 2; k++) g.add(part(new RoundedBoxGeometry(0.4, 0.4, 0.4, 2, 0.05), wall, { pos: [k * 0.6, 2.6, 1.0] }));
    g.add(part(new THREE.CylinderGeometry(0.03, 0.03, 1.2, 6), '#1b1f3b', { pos: [0, 3.2, 0], outline: false }));
    g.add(part(new THREE.BoxGeometry(0.6, 0.35, 0.04), roof, { pos: [0.3, 3.6, 0] }));
    door(0, 1.12, 1.3); win(-0.9, 1.5, 1.12); win(0.9, 1.5, 1.12);
  }
  return g;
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
    case 'bush': for (let k = 0; k < 3; k++) S(new THREE.SphereGeometry(0.4, 12, 8), ['#5fcf6a', '#4fbf5a', '#6fdb77'][k], { pos: [k * 0.35 - 0.35, 0.32, (k % 2) * 0.15] }); break;
    case 'tree': S(new THREE.CylinderGeometry(0.14, 0.2, 1.0, 8), '#9b6a3c', { pos: [0, 0.5, 0] }); S(new THREE.SphereGeometry(0.7, 14, 10), '#4fbf5a', { pos: [0, 1.45, 0] }); S(new THREE.SphereGeometry(0.45, 12, 8), '#6fdb77', { pos: [0.3, 1.85, 0.15] }); break;
    case 'appletree': S(new THREE.CylinderGeometry(0.14, 0.2, 1.0, 8), '#9b6a3c', { pos: [0, 0.5, 0] }); S(new THREE.SphereGeometry(0.75, 14, 10), '#4fbf5a', { pos: [0, 1.5, 0] }); for (const [x, y, z] of [[0.5, 1.4, 0.4], [-0.4, 1.7, 0.45], [0.1, 1.2, 0.68], [-0.55, 1.25, 0.2]]) S(new THREE.SphereGeometry(0.11, 8, 6), '#ff4f4f', { pos: [x, y, z], outline: false }); break;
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
/** 풀밭 무늬: 밝은 풀색 바탕에 진한·연한 풀잎 점 (그림 배경의 들판 느낌) */
function grassTex(W, D) {
  const c = document.createElement('canvas'); c.width = c.height = 512;
  const g = c.getContext('2d');
  g.fillStyle = '#9fd56b'; g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 1400; i++) {
    const x = Math.random() * 512, y = Math.random() * 512, k = Math.random();
    g.fillStyle = k < 0.45 ? '#8cc75c' : k < 0.8 ? '#b4e07e' : k < 0.93 ? '#7fbb52' : ['#ffffff', '#ffe066', '#ff9ec4', '#c9a7ff'][i % 4];
    if (k < 0.93) { g.fillRect(x, y, 2, 6); g.fillRect(x + 3, y + 1, 2, 5); } else { g.beginPath(); g.arc(x, y, 2.5, 0, 7); g.fill(); }
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(W / 10, D / 10);
  return t;
}

export function createVillage({ camera, canvas }) {
  const scene = new THREE.Scene();
  scene.background = null;   // 마을 그림 배경 (CSS #world[data-bg=village]) — 땅판만 3D
  scene.add(new THREE.HemisphereLight(0xffffff, 0x7fa0c8, 1.3));
  const sun = new THREE.DirectionalLight(0xffffff, 1.8);
  sun.position.set(12, 25, 14); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, { left: -30, right: 30, top: 25, bottom: -25, near: 1, far: 80 });
  scene.add(sun);

  const W = VILLAGE.COLS * (PS + GAP) + 10, D = VILLAGE.ROWS * (PS + GAP) + 10;
  // 땅: 그림 배경과 어울리는 밝은 풀색 + 풀 무늬(캔버스로 그린 점·풀잎)
  const ground = new THREE.Mesh(new RoundedBoxGeometry(W, 1, D, 4, 0.5), new THREE.MeshLambertMaterial({ color: 0xffffff, map: grassTex(W, D) }));
  ground.position.y = -0.5; ground.receiveShadow = true; scene.add(ground);
  const sea = new THREE.Mesh(new THREE.CircleGeometry(120, 48), new THREE.MeshToonMaterial({ color: 0x5ec4ef }));
  sea.rotation.x = -Math.PI / 2; sea.position.y = -0.9;   // (바다 대신 그림 배경)
  // 길
  const roadM = new THREE.MeshLambertMaterial({ color: 0xead2a0 });   // 그림 속 흙길 색
  for (let c = 0; c <= VILLAGE.COLS; c++) { const m = new THREE.Mesh(new THREE.BoxGeometry(GAP * 0.8, 0.04, D - 4), roadM); m.position.set((c - VILLAGE.COLS / 2) * (PS + GAP), 0.01, 0); m.receiveShadow = true; scene.add(m); }
  for (let r = 0; r <= VILLAGE.ROWS; r++) { const m = new THREE.Mesh(new THREE.BoxGeometry(W - 4, 0.04, GAP * 0.8), roadM); m.position.set(0, 0.012, (r - VILLAGE.ROWS / 2) * (PS + GAP)); m.receiveShadow = true; scene.add(m); }
  // 가장자리 나무
  for (let k = 0; k < 34; k++) {
    const side = k % 4, t = rnd(-0.5, 0.5);
    const x = side < 2 ? t * (W - 3) : (side === 2 ? -1 : 1) * (W / 2 - 1.5), z = side < 2 ? (side ? -1 : 1) * (D / 2 - 1.5) : t * (D - 3);
    if (side === 0 && Math.abs(x) < 4) continue; // 입구
    const tr = buildItem(Math.random() < 0.3 ? 'appletree' : 'tree'); tr.position.set(x, 0, z); tr.scale.setScalar(rnd(0.9, 1.4)); scene.add(tr);
  }
  // 입구 아치
  const arch = new THREE.Group(); arch.position.set(0, 0, D / 2 - 1.3); scene.add(arch);
  for (const x of [-2, 2]) arch.add(part(new THREE.CylinderGeometry(0.18, 0.2, 3, 10), '#c98a4b', { pos: [x, 1.5, 0] }));
  arch.add(part(new RoundedBoxGeometry(4.8, 0.7, 0.3, 2, 0.1), '#ff8aa8', { pos: [0, 3.1, 0] }));
  {
    const c = document.createElement('canvas'); c.width = 512; c.height = 80; const x = c.getContext('2d');
    x.fillStyle = '#ff8aa8'; x.fillRect(0, 0, 512, 80); x.fillStyle = '#fff'; x.font = 'bold 54px Jua, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('몽몽 마을', 256, 44);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
    const sign = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 0.68), new THREE.MeshBasicMaterial({ map: t })); sign.position.set(0, 3.1, 0.17); arch.add(sign);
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
    if (plots[i]) { scene.remove(plots[i]); disposeGroup(plots[i]); }
    const P = data.plots[i], g = new THREE.Group(), c = plotCenter(i);
    g.position.copy(c);
    const tile = new THREE.Mesh(new RoundedBoxGeometry(PS, 0.12, PS, 2, 0.1), new THREE.MeshLambertMaterial({ color: P ? 0xb5e889 : 0xd9c39a }));
    tile.position.y = 0.04; tile.receiveShadow = true; g.add(tile);
    if (!P) { const s = forSaleSign(); s.position.set(0, 0, 0.5); g.add(s); }
    else {
      if (P.h) { const h = buildHouse(P.h, P.wall, P.roof); h.position.set(0, 0.1, -CELL * 1.5); g.add(h); }
      for (const [id, cx, cz, r] of P.items) {
        const it = buildItem(id); const p = cellPos(i, cx, cz).sub(c);
        it.position.set(p.x, 0.1, p.z); it.rotation.y = (r * Math.PI) / 2; it.userData.cell = [cx, cz]; g.add(it);
      }
    }
    g.traverse(o => { if (o.isMesh) o.castShadow = true; });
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
      const g = buildMonster(m); g.scale.setScalar(0.55);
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
    for (const w of walkers) {
      animateMonster(w.g, dt);
      if (w.wait > 0) { w.wait -= dt; w.g.position.y = 0.05; continue; }
      const dx = w.tgt.x - w.g.position.x, dz = w.tgt.z - w.g.position.z, d = Math.hypot(dx, dz);
      if (d < 0.2) { w.tgt = roadSpot(); w.wait = rnd(1, 3); continue; }
      const st = Math.min(d, 1.4 * dt); w.g.position.x += (dx / d) * st; w.g.position.z += (dz / d) * st;
      w.hop += dt * 9; w.g.position.y = 0.05 + Math.abs(Math.sin(w.hop)) * 0.15;
      w.g.rotation.y = Math.atan2(dx, dz);
    }
    selRing.material.opacity = 0.6 + Math.sin(t * 4) * 0.35;
    for (const g of plots) g?.traverse(o => {
      if (o.userData.flicker) o.userData.flicker.scale.y = 1 + Math.sin(t * 12) * 0.12;
      if (o.userData.wave) o.userData.wave.rotation.y = Math.sin(t * 3) * 0.25;
      if (o.userData.spin) o.userData.spin.rotation.y += dt;
    });
  }

  return {
    scene, update, setData, buildPlot: i => buildPlot(i), setWalkers, select, focus, overview, flashCell,
    setActive(v) { active = v; ptrs.clear(); if (!v) { cursor.visible = false; } },
    onTap(fn) { onTap = fn; },
  };
}
