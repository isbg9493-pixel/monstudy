// 섬 꾸미기 — 그라데이션 하늘, 해·달, 무지개, 먼 섬, 풍차, 등대, 열기구, 나비, 반짝이, 징검다리, 밤 모드
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { part } from './monster.js?v=20261210f';

const rnd = (a, b) => a + Math.random() * (b - a);
const pick = a => a[Math.floor(Math.random() * a.length)];

export function isNight() { const h = new Date().getHours(); return h >= 19 || h < 6; }

function glowTexture(color) {
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d'), gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  gr.addColorStop(0, color); gr.addColorStop(0.35, color + 'aa'); gr.addColorStop(1, color + '00');
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

export function decorate(scene, { hemi, sun }) {
  const night = isNight();
  const updaters = [];
  const P = night
    ? { top: '#141a46', mid: '#3a2f78', bottom: '#7a5fa8', fog: 0x6a5a9a, hemi: 0.75, sun: 0.7 }
    : { top: '#4fb4f0', mid: '#8fd3f5', bottom: '#dff6ff', fog: 0xbfe8fb, hemi: 1.25, sun: 1.9 };
  hemi.intensity = P.hemi; sun.intensity = P.sun;
  if (night) sun.color.set(0xb9c4ff);

  // ---- 하늘 돔 ----
  const sky = new THREE.Mesh(new THREE.SphereGeometry(95, 32, 16), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { top: { value: new THREE.Color(P.top) }, mid: { value: new THREE.Color(P.mid) }, bottom: { value: new THREE.Color(P.bottom) } },
    vertexShader: 'varying float h; void main(){ h = normalize(position).y; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
    fragmentShader: 'uniform vec3 top; uniform vec3 mid; uniform vec3 bottom; varying float h; void main(){ vec3 c = h > 0.25 ? mix(mid, top, smoothstep(0.25, 0.8, h)) : mix(bottom, mid, smoothstep(-0.05, 0.25, h)); gl_FragColor = vec4(c, 1.0); }',
  }));
  scene.add(sky);
  scene.background = null;
  scene.fog = new THREE.Fog(P.fog, 35, 85);

  // ---- 해 / 달 ----
  const orbPos = new THREE.Vector3(-28, 24, -60);
  const orb = new THREE.Mesh(new THREE.CircleGeometry(4, 32), new THREE.MeshBasicMaterial({ color: night ? 0xfff6d8 : 0xfff2a0, fog: false }));
  orb.position.copy(orbPos); orb.lookAt(0, 5, 15); scene.add(orb);
  const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(night ? '#cfd8ff' : '#fff3a0'), transparent: true, depthWrite: false, fog: false }));
  glow.position.copy(orbPos); glow.scale.set(26, 26, 1); scene.add(glow);
  updaters.push((dt, t) => { glow.material.opacity = 0.75 + Math.sin(t * 1.2) * 0.12; });

  // ---- 밤: 별 / 낮: 무지개 ----
  if (night) {
    const n = 500, pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { const a = rnd(0, Math.PI * 2), e = rnd(0.12, 1.3), r = 88; pos.set([Math.cos(a) * Math.cos(e) * r, Math.sin(e) * r, Math.sin(a) * Math.cos(e) * r], i * 3); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const stars = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xffffff, size: 0.55, transparent: true, fog: false }));
    scene.add(stars);
    updaters.push((dt, t) => { stars.material.opacity = 0.7 + Math.sin(t * 2.5) * 0.25; stars.rotation.y += dt * 0.004; });
  } else {
    const cols = ['#ff6b6b', '#ffa94d', '#ffe066', '#69db7c', '#4dabf7', '#748ffc', '#b197fc'];
    const rb = new THREE.Group();
    cols.forEach((c, i) => {
      const arc = new THREE.Mesh(new THREE.TorusGeometry(30 - i * 0.9, 0.48, 6, 64, Math.PI), new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.42, fog: false, depthWrite: false }));
      rb.add(arc);
    });
    rb.position.set(14, -3, -62); rb.rotation.y = -0.25; scene.add(rb);
  }

  // ---- 먼 섬들 ----
  for (const [x, z, s] of [[-34, -38, 1.4], [30, -44, 1.8], [44, -10, 1.1], [-46, 2, 1.2]]) {
    const isl = new THREE.Group();
    isl.add(part(new THREE.CylinderGeometry(3, 3.6, 1.2, 20), '#7fcf5f', { pos: [0, 0, 0], shadow: false }));
    isl.add(part(new THREE.CylinderGeometry(3.7, 4, 0.5, 20), '#ffe4a8', { pos: [0, -0.5, 0], shadow: false, outline: false }));
    for (let k = 0; k < 3; k++) isl.add(part(new THREE.SphereGeometry(0.9, 10, 8), pick(['#4fbf5a', '#5fd06a']), { pos: [rnd(-1.6, 1.6), 1.1, rnd(-1.6, 1.6)], shadow: false }));
    if (Math.random() < 0.6) isl.add(part(new THREE.ConeGeometry(1.4, 3, 12), '#8f9bb3', { pos: [0.6, 1.8, -0.5], shadow: false }));
    isl.position.set(x, -0.2, z); isl.scale.setScalar(s); scene.add(isl);
  }

  // ---- 풍차 ----
  const mill = new THREE.Group(); mill.position.set(-6.6, 0, -5.4); mill.rotation.y = 0.5; scene.add(mill);
  mill.add(part(new THREE.CylinderGeometry(0.7, 1.05, 3.4, 16), '#fff6e3', { pos: [0, 1.7, 0] }));
  mill.add(part(new THREE.ConeGeometry(1.0, 1.1, 16), '#ff8aa8', { pos: [0, 3.95, 0] }));
  mill.add(part(new RoundedBoxGeometry(0.5, 0.8, 0.1, 2, 0.05), '#8a5a2b', { pos: [0, 0.45, 1.0] }));
  const blades = new THREE.Group(); blades.position.set(0, 3.2, 0.85); mill.add(blades);
  blades.add(part(new THREE.SphereGeometry(0.22, 10, 8), '#ffd451'));
  for (let i = 0; i < 4; i++) {
    const bl = new THREE.Group(); bl.rotation.z = (i * Math.PI) / 2;
    bl.add(part(new RoundedBoxGeometry(0.42, 1.9, 0.06, 2, 0.03), i % 2 ? '#ffffff' : '#ffd451', { pos: [0, 1.15, 0] }));
    blades.add(bl);
  }
  updaters.push(dt => { blades.rotation.z -= dt * 0.9; });

  // ---- 등대 ----
  const lh = new THREE.Group(); lh.position.set(7.4, 0, -4.2); scene.add(lh);
  for (let i = 0; i < 4; i++) lh.add(part(new THREE.CylinderGeometry(0.75 - i * 0.08, 0.83 - i * 0.08, 0.9, 18), i % 2 ? '#ffffff' : '#ff6b6b', { pos: [0, 0.45 + i * 0.9, 0] }));
  lh.add(part(new THREE.CylinderGeometry(0.62, 0.62, 0.6, 18), '#fff3a0', { pos: [0, 3.9, 0] }));
  lh.add(part(new THREE.ConeGeometry(0.75, 0.7, 18), '#1b1f3b', { pos: [0, 4.55, 0] }));
  const beam = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture('#fff3a0'), transparent: true, depthWrite: false }));
  beam.position.set(0, 3.9, 0); beam.scale.set(night ? 5 : 2.5, night ? 5 : 2.5, 1); lh.add(beam);
  updaters.push((dt, t) => { beam.material.opacity = 0.55 + Math.sin(t * 3) * 0.4; });

  // ---- 징검다리 + 꽃밭 + 버섯 + 덤불 ----
  for (let i = 0; i < 6; i++) scene.add(part(new THREE.CylinderGeometry(0.45, 0.5, 0.12, 12), '#e9e1cc', { pos: [Math.sin(i * 0.9) * 0.4, 0.02, 7.6 - i * 1.05], shadow: false }));
  for (let i = 0; i < 70; i++) {
    const a = rnd(0, Math.PI * 2), r = rnd(2.8, 8.6), x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (Math.abs(x) < 2.6 && z > -3.2 && z < 2.8) continue;
    if (Math.abs(x) < 1.2 && z > 2.8) continue; // 징검다리 길
    const f = new THREE.Group(); f.position.set(x, 0, z);
    f.add(part(new THREE.CylinderGeometry(0.025, 0.025, 0.3, 5), '#3f9b3a', { pos: [0, 0.15, 0], outline: false, shadow: false }));
    const pc = pick(['#ff8aa8', '#ffd451', '#ffffff', '#b48cff', '#ff7a4d', '#7ec8ff']);
    for (let k = 0; k < 5; k++) { const aa = (k / 5) * Math.PI * 2; f.add(part(new THREE.SphereGeometry(0.07, 8, 6), pc, { pos: [Math.cos(aa) * 0.08, 0.32, Math.sin(aa) * 0.08], outline: false, shadow: false })); }
    f.add(part(new THREE.SphereGeometry(0.05, 8, 6), '#ffd451', { pos: [0, 0.34, 0], outline: false, shadow: false }));
    scene.add(f);
  }
  for (const [x, z] of [[-3.2, 5.2], [3.6, 5.6], [-5.5, -1.5], [5.2, 1.6], [-2.5, -6], [2.2, 6.8]]) {
    const m = new THREE.Group(); m.position.set(x, 0, z);
    m.add(part(new THREE.CylinderGeometry(0.1, 0.13, 0.35, 8), '#fff6e3', { pos: [0, 0.17, 0] }));
    m.add(part(new THREE.SphereGeometry(0.28, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), pick(['#ff6b6b', '#ffa94d', '#b48cff']), { pos: [0, 0.32, 0] }));
    scene.add(m);
  }
  for (const [x, z, s] of [[-8.2, 3.2, 1], [8.3, -1.2, 0.9], [-1.5, -8.1, 1.1], [4.8, -7, 0.8], [-6.8, 6.2, 0.9]]) {
    const b = new THREE.Group(); b.position.set(x, 0, z); b.scale.setScalar(s);
    for (let k = 0; k < 3; k++) b.add(part(new THREE.SphereGeometry(0.5, 12, 8), pick(['#5fcf6a', '#4fbf5a', '#6fdb77']), { pos: [k * 0.45 - 0.45, 0.35, rnd(-0.2, 0.2)] }));
    scene.add(b);
  }

  // ---- 물결 거품 ----
  const foam = new THREE.Mesh(new THREE.TorusGeometry(10.9, 0.12, 6, 64), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.8 }));
  foam.rotation.x = Math.PI / 2; foam.position.y = -0.5; scene.add(foam);
  updaters.push((dt, t) => { const s = 1 + Math.sin(t * 1.3) * 0.015; foam.scale.set(s, s, 1); foam.material.opacity = 0.55 + Math.sin(t * 1.3) * 0.25; });

  // ---- 바다 반짝이 ----
  {
    const n = 160, pos = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { const a = rnd(0, Math.PI * 2), r = rnd(12, 40); pos.set([Math.cos(a) * r, -0.45, Math.sin(a) * r], i * 3); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const sp = new THREE.Points(g, new THREE.PointsMaterial({ color: 0xffffff, size: 0.25, transparent: true }));
    scene.add(sp);
    updaters.push((dt, t) => { sp.material.opacity = 0.35 + Math.abs(Math.sin(t * 1.7)) * 0.6; sp.rotation.y += dt * 0.01; });
  }

  // ---- 열기구 ----
  const balloons = [];
  for (let i = 0; i < 3; i++) {
    const b = new THREE.Group();
    const c = ['#ff8aa8', '#ffd451', '#6fe0b8'][i];
    b.add(part(new THREE.SphereGeometry(1, 18, 14), c, { scale: [1, 1.15, 1], shadow: false }));
    for (let k = 0; k < 4; k++) b.add(part(new THREE.SphereGeometry(1.01, 18, 14, (k * Math.PI) / 2, 0.35), '#ffffff', { scale: [1, 1.15, 1], outline: false, shadow: false }));
    b.add(part(new RoundedBoxGeometry(0.5, 0.4, 0.5, 2, 0.08), '#a26a3a', { pos: [0, -1.75, 0], shadow: false }));
    for (const [x, z] of [[-0.2, -0.2], [0.2, -0.2], [-0.2, 0.2], [0.2, 0.2]]) b.add(part(new THREE.CylinderGeometry(0.015, 0.015, 0.65, 4), '#1b1f3b', { pos: [x, -1.3, z], outline: false, shadow: false }));
    b.position.set(rnd(-16, 16), rnd(9, 13), rnd(-26, -14)); b.scale.setScalar(rnd(0.9, 1.3));
    b.userData = { base: b.position.clone(), ph: rnd(0, 6), v: rnd(0.25, 0.5) };
    scene.add(b); balloons.push(b);
  }
  updaters.push((dt, t) => {
    for (const b of balloons) {
      const u = b.userData; b.position.y = u.base.y + Math.sin(t * 0.6 + u.ph) * 0.6;
      b.position.x += u.v * dt; if (b.position.x > 30) b.position.x = -30;
    }
  });

  // ---- 나비 ----
  const flies = [];
  for (let i = 0; i < (night ? 0 : 7); i++) {
    const f = new THREE.Group();
    const c = pick(['#ff8aa8', '#ffd451', '#7ec8ff', '#b48cff', '#ffffff']);
    for (const sx of [-1, 1]) {
      const w = new THREE.Mesh(new THREE.CircleGeometry(0.16, 10), new THREE.MeshBasicMaterial({ color: c, side: THREE.DoubleSide }));
      w.position.x = sx * 0.13; w.userData.sx = sx;
      const hinge = new THREE.Group(); hinge.add(w); f.add(hinge);
    }
    f.userData = { cx: rnd(-6, 6), cz: rnd(-5, 6), r: rnd(1, 2.5), sp: rnd(0.5, 1.1), ph: rnd(0, 6), y: rnd(0.8, 2) };
    if (Math.abs(f.userData.cx) < 2.5 && f.userData.cz < 2) f.userData.cx += 5;
    scene.add(f); flies.push(f);
  }
  updaters.push((dt, t) => {
    for (const f of flies) {
      const u = f.userData, a = t * u.sp + u.ph;
      f.position.set(u.cx + Math.sin(a) * u.r, u.y + Math.sin(a * 3) * 0.25, u.cz + Math.sin(a * 2) * u.r * 0.5);
      f.rotation.y = a;
      f.children.forEach((h, k) => { h.rotation.y = Math.sin(t * 18 + k) * 0.9 * (k ? 1 : -1); });
    }
  });

  // ---- 밤 등불 ----
  if (night) {
    for (const [x, z] of [[-1.6, 6.5], [1.6, 4.4], [-3, 2.5], [3.2, 2.2]]) {
      const l = new THREE.Group(); l.position.set(x, 0, z);
      l.add(part(new THREE.CylinderGeometry(0.05, 0.05, 1.3, 6), '#1b1f3b', { pos: [0, 0.65, 0], outline: false }));
      l.add(part(new THREE.SphereGeometry(0.2, 12, 8), '#fff3a0', { pos: [0, 1.4, 0], mat: new THREE.MeshBasicMaterial({ color: 0xfff3a0 }) }));
      const pl = new THREE.PointLight(0xffd27a, 4, 5); pl.position.set(0, 1.4, 0); l.add(pl);
      scene.add(l);
    }
  }

  return (dt, t) => { for (const u of updaters) u(dt, t); };
}

// 뽑기 기계 꼬마전구
export function machineBulbs(machine, y, r) {
  const bulbs = [];
  const cols = [0xff8aa8, 0xffd451, 0x6fe0b8, 0x8fb8ff];
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const b = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), new THREE.MeshBasicMaterial({ color: cols[i % 4] }));
    b.position.set(Math.cos(a) * r, y, Math.sin(a) * r); machine.add(b); bulbs.push(b);
  }
  return (dt, t) => {
    const k = Math.floor(t * 6);
    bulbs.forEach((b, i) => b.material.color.setHex((i + k) % 3 === 0 ? 0xffffff : cols[(i + Math.floor(t * 2)) % 4]));
  };
}
