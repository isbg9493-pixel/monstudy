// 3D 세계 — 섬(홈), 물리 뽑기 기계, 대결 무대를 한 렌더러로 다룬다
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { buildMonster, animateMonster, part, toon, disposeGroup } from './monster.js';
import { RARITY } from '../levels.js';
import { decorate, machineBulbs, isNight } from './decor.js';
import { createVillage } from './village.js';

const gsap = window.gsap;
const SKY = 0x8fd3f5;
const DOME = { x: 0, y: 3.55, z: -1, r: 1.45 };
const CAP_R = 0.3;
const CAP_COLORS = ['#ff8aa8', '#ffd451', '#6fe0b8', '#8fb8ff', '#b48cff', '#ffa45c'];

export async function initScene(canvas) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 200);
  const camHome = { pos: new THREE.Vector3(0, 7.5, 15.5), look: new THREE.Vector3(0, 1.6, 0) };
  const camLook = camHome.look.clone();
  camera.position.copy(camHome.pos);

  // ---------- 홈 섬 ----------
  const home = new THREE.Scene();
  home.background = new THREE.Color(SKY);
  home.fog = new THREE.Fog(SKY, 30, 70);
  const hemi = new THREE.HemisphereLight(0xffffff, 0x7fa0c8, 1.25); home.add(hemi);
  const sun = new THREE.DirectionalLight(0xffffff, 1.9);
  sun.position.set(6, 14, 8); sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  Object.assign(sun.shadow.camera, { left: -11, right: 11, top: 11, bottom: -11, near: 1, far: 40 });
  home.add(sun);
  const updDecor = decorate(home, { hemi, sun });

  const water = new THREE.Mesh(new THREE.CircleGeometry(80, 48), new THREE.MeshToonMaterial({ color: 0x5ec4ef }));
  water.rotation.x = -Math.PI / 2; water.position.y = -0.55; home.add(water);
  const sand = part(new THREE.CylinderGeometry(10, 10.6, 0.7, 48), '#ffe4a8', { pos: [0, -0.4, 0], shadow: false });
  sand.children[0].receiveShadow = true; home.add(sand);
  const ground = part(new THREE.CylinderGeometry(9, 9.3, 0.6, 48), '#8ad86b', { pos: [0, -0.3, 0], shadow: false });
  ground.children[0].receiveShadow = true; home.add(ground);

  const rnd = (a, b) => a + Math.random() * (b - a);
  const decor = new THREE.Group(); home.add(decor);
  const tree = (x, z, s = 1) => {
    const t = new THREE.Group();
    t.add(part(new THREE.CylinderGeometry(0.18, 0.25, 1.2, 10), '#9b6a3c', { pos: [0, 0.6, 0] }));
    t.add(part(new THREE.SphereGeometry(0.9, 16, 12), pickColor(['#4fbf5a', '#5fd06a', '#45a850']), { pos: [0, 1.7, 0], scale: [1, 0.9, 1] }));
    t.add(part(new THREE.SphereGeometry(0.6, 16, 12), '#6fdb77', { pos: [0.4, 2.2, 0.2] }));
    t.position.set(x, 0, z); t.scale.setScalar(s); decor.add(t);
  };
  const pickColor = arr => arr[Math.floor(Math.random() * arr.length)];
  [[-7, -3], [-6, 3.5], [6.8, -2.5], [6, 4], [-3.5, -6.5], [3.8, -6.8], [-8, 0.5], [8, 1]].forEach(([x, z]) => tree(x, z, rnd(0.8, 1.15)));
  for (let i = 0; i < 26; i++) {
    const a = rnd(0, Math.PI * 2), r = rnd(3, 8.3), x = Math.cos(a) * r, z = Math.sin(a) * r;
    if (Math.abs(x) < 2.5 && z < 2) continue;
    decor.add(part(new THREE.SphereGeometry(0.14, 10, 8), pickColor(['#ff8aa8', '#ffd451', '#ffffff', '#b48cff']), { pos: [x, 0.12, z], outline: false }));
  }
  for (const [x, z, s] of [[-4.5, 5.5, 0.6], [5, 6, 0.45], [-7.5, -5, 0.7]]) decor.add(part(new RoundedBoxGeometry(1, 0.7, 0.9, 3, 0.25), '#c9ccd6', { pos: [x, 0.2, z], scale: [s, s, s], rot: [0, rnd(0, 3), 0] }));
  const clouds = new THREE.Group(); home.add(clouds);
  for (let i = 0; i < 6; i++) {
    const c = new THREE.Group();
    for (let k = 0; k < 4; k++) c.add(part(new THREE.SphereGeometry(1, 14, 10), '#ffffff', { pos: [k * 0.9 - 1.3, Math.sin(k) * 0.3, 0], scale: [1, 0.7, 0.8].map(v => v * rnd(0.7, 1.1)), outline: false, shadow: false }));
    c.position.set(rnd(-30, 30), rnd(9, 15), rnd(-35, -15)); c.userData.v = rnd(0.2, 0.5);
    clouds.add(c);
  }

  // ---------- 뽑기 기계 ----------
  const machine = new THREE.Group(); home.add(machine);
  machine.position.set(DOME.x, 0, DOME.z);
  machine.add(part(new RoundedBoxGeometry(2.8, 2.3, 2.6, 4, 0.35), '#ff8aa8', { pos: [0, 1.15, 0] }));
  machine.add(part(new RoundedBoxGeometry(2.3, 0.6, 0.2, 3, 0.08), '#fff6e3', { pos: [0, 1.75, 1.3] }));
  machine.add(part(new THREE.CylinderGeometry(1.3, 1.45, 0.35, 32), '#ffd451', { pos: [0, 2.45, 0] }));
  const chute = part(new RoundedBoxGeometry(0.9, 0.75, 0.3, 3, 0.12), '#1b1f3b', { pos: [0, 0.75, 1.22], outline: false });
  machine.add(chute);
  machine.add(part(new RoundedBoxGeometry(1.2, 0.18, 0.9, 3, 0.08), '#ffd451', { pos: [0, 0.18, 1.6] }));
  const crank = new THREE.Group(); crank.position.set(0.95, 1.4, 1.32); machine.add(crank);
  crank.add(part(new THREE.CylinderGeometry(0.35, 0.35, 0.15, 24), '#fff6e3', { rot: [Math.PI / 2, 0, 0] }));
  crank.add(part(new RoundedBoxGeometry(0.7, 0.16, 0.12, 2, 0.05), '#6fe0b8', { pos: [0, 0, 0.12] }));
  crank.add(part(new THREE.SphereGeometry(0.11, 12, 10), '#ff8aa8', { pos: [0.3, 0, 0.22] }));
  const glass = new THREE.Mesh(new THREE.SphereGeometry(DOME.r, 40, 28), new THREE.MeshPhysicalMaterial({ color: 0xdff6ff, transparent: true, opacity: 0.22, roughness: 0.05, metalness: 0, depthWrite: false }));
  glass.position.set(0, DOME.y, 0); machine.add(glass);
  machine.add(part(new THREE.CylinderGeometry(0.45, 0.55, 0.3, 24), '#ffd451', { pos: [0, DOME.y + DOME.r - 0.05, 0] }));
  const topStar = part(new THREE.SphereGeometry(0.22, 14, 10), '#ff8aa8', { pos: [0, DOME.y + DOME.r + 0.3, 0] });
  machine.add(topStar);
  const updBulbs = machineBulbs(machine, 2.62, 1.38);
  // 기계에 붙은 '뽑기' 글씨 패널
  const label = makeLabel('뽑기 10🍬');
  label.position.set(0, 1.75, 1.42); label.scale.set(2.1, 0.55, 1); machine.add(label);

  // 캡슐 메시
  const capTop = new THREE.SphereGeometry(CAP_R, 20, 12, 0, Math.PI * 2, 0, Math.PI / 2);
  const capBot = new THREE.SphereGeometry(CAP_R, 20, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2);
  function makeCapsule(color) {
    const g = new THREE.Group();
    const top = part(capTop, color); const bot = part(capBot, '#fff6e3');
    const band = part(new THREE.CylinderGeometry(CAP_R * 1.02, CAP_R * 1.02, 0.05, 20), '#1b1f3b', { outline: false });
    g.add(top, bot, band); g.userData = { top, bot };
    return g;
  }

  // ---------- 물리 (Rapier) ----------
  let RAPIER = null, world = null;
  const caps = []; // {mesh, body}
  try {
    const mod = await import('https://cdn.jsdelivr.net/npm/@dimforge/rapier3d-compat@0.14.0/rapier.es.js');
    RAPIER = mod.default || mod;
    await RAPIER.init();
    world = new RAPIER.World({ x: 0, y: -9.81, z: 0 });
    const sg = new THREE.SphereGeometry(DOME.r - 0.02, 24, 18).toNonIndexed();
    const verts = new Float32Array(sg.attributes.position.array);
    for (let i = 0; i < verts.length; i += 3) { verts[i] += DOME.x; verts[i + 1] += DOME.y; verts[i + 2] += DOME.z; }
    const idx = new Uint32Array(verts.length / 3).map((_, i) => i);
    world.createCollider(RAPIER.ColliderDesc.trimesh(verts, idx).setRestitution(0.35).setFriction(0.4));
    world.createCollider(RAPIER.ColliderDesc.cuboid(1.4, 0.05, 1.4).setTranslation(DOME.x, DOME.y - 0.95, DOME.z));
  } catch (e) { console.warn('[scene] 물리 엔진 없이 진행', e); world = null; }

  function addCapsule(i, fromTop = false) {
    const mesh = makeCapsule(CAP_COLORS[i % CAP_COLORS.length]);
    const a = i * 2.4, rr = 0.25 + (i % 3) * 0.33;
    const p = fromTop ? { x: DOME.x + rnd(-0.3, 0.3), y: DOME.y + 0.8, z: DOME.z + rnd(-0.3, 0.3) }
      : { x: DOME.x + Math.cos(a) * rr, y: DOME.y - 0.6 + Math.floor(i / 6) * 0.5, z: DOME.z + Math.sin(a) * rr };
    mesh.position.set(p.x, p.y, p.z);
    mesh.rotation.set(rnd(0, 3), rnd(0, 3), rnd(0, 3));
    home.add(mesh);
    let body = null;
    if (world) {
      body = world.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(p.x, p.y, p.z).setLinearDamping(0.3).setAngularDamping(0.4).setCcdEnabled(true));
      world.createCollider(RAPIER.ColliderDesc.ball(CAP_R).setRestitution(0.45).setFriction(0.5).setDensity(1), body);
    }
    caps.push({ mesh, body });
  }
  for (let i = 0; i < 14; i++) addCapsule(i);

  function shakeCapsules(strength = 1) {
    for (const c of caps) {
      if (c.body) { c.body.wakeUp(); c.body.applyImpulse({ x: rnd(-0.25, 0.25) * strength, y: rnd(0.3, 0.75) * strength, z: rnd(-0.25, 0.25) * strength }, true); c.body.applyTorqueImpulse({ x: rnd(-0.02, 0.02), y: rnd(-0.02, 0.02), z: rnd(-0.02, 0.02) }, true); }
      else gsap.to(c.mesh.position, { y: '+=' + rnd(0.1, 0.4), yoyo: true, repeat: 1, duration: 0.15 });
    }
  }
  function removeOneCapsule() {
    const c = caps.shift(); if (!c) return;
    home.remove(c.mesh);
    if (c.body) world.removeRigidBody(c.body);
  }

  // ---------- 섬에 사는 몽몽이 ----------
  const residents = [];
  function setResidents(list) {
    for (const r of residents) { home.remove(r.g); disposeGroup(r.g); }
    residents.length = 0;
    list.slice(0, 8).forEach((m, i) => {
      const g = buildMonster(m); g.scale.setScalar(0.62);
      const spot = freeSpot(); g.position.set(spot.x, 0, spot.z);
      home.add(g);
      residents.push({ g, target: freeSpot(), wait: rnd(0, 3), speed: rnd(0.7, 1.1), hop: 0 });
    });
  }
  function freeSpot() {
    for (let k = 0; k < 30; k++) {
      const a = rnd(0, Math.PI * 2), r = rnd(2.5, 7.3), x = Math.cos(a) * r, z = Math.sin(a) * r;
      if (Math.abs(x) < 2.3 && z > -3 && z < 2.6) continue;
      return { x, z };
    }
    return { x: 4, z: 3 };
  }
  function updateResidents(dt) {
    for (const r of residents) {
      animateMonster(r.g, dt);
      if (r.wait > 0) { r.wait -= dt; r.g.position.y = 0; continue; }
      const dx = r.target.x - r.g.position.x, dz = r.target.z - r.g.position.z, d = Math.hypot(dx, dz);
      if (d < 0.15) { r.target = freeSpot(); r.wait = rnd(1.5, 4); continue; }
      const step = Math.min(d, r.speed * dt);
      r.g.position.x += (dx / d) * step; r.g.position.z += (dz / d) * step;
      r.hop += dt * 9; r.g.position.y = Math.abs(Math.sin(r.hop)) * 0.18;
      const want = Math.atan2(dx, dz);
      let diff = want - r.g.rotation.y; diff = Math.atan2(Math.sin(diff), Math.cos(diff));
      r.g.rotation.y += diff * Math.min(1, dt * 6);
    }
  }

  // ---------- 대결 무대 ----------
  const arena = new THREE.Scene();
  arena.background = new THREE.Color(0x2d2a5e);
  arena.fog = new THREE.Fog(0x2d2a5e, 18, 45);
  arena.add(new THREE.HemisphereLight(0xc8d6ff, 0x403070, 1.3));
  const spot = new THREE.DirectionalLight(0xffffff, 2); spot.position.set(3, 10, 6); spot.castShadow = true;
  spot.shadow.mapSize.set(1024, 1024); Object.assign(spot.shadow.camera, { left: -8, right: 8, top: 8, bottom: -8 });
  arena.add(spot);
  const stage = part(new THREE.CylinderGeometry(6, 6.4, 0.8, 48), '#6b5fd6', { pos: [0, -0.4, 0], shadow: false });
  stage.children[0].receiveShadow = true; arena.add(stage);
  arena.add(part(new THREE.CylinderGeometry(5.2, 5.2, 0.05, 48), '#8c80ff', { pos: [0, 0.02, 0], outline: false, shadow: false }));
  const padL = part(new THREE.CylinderGeometry(1.2, 1.2, 0.2, 32), '#4db3ff', { pos: [-2.6, 0.1, 0] });
  const padR = part(new THREE.CylinderGeometry(1.2, 1.2, 0.2, 32), '#ff7a4d', { pos: [2.6, 0.1, 0] });
  arena.add(padL, padR);
  const starsGeo = new THREE.BufferGeometry();
  const sp = new Float32Array(600 * 3); for (let i = 0; i < sp.length; i += 3) { sp[i] = rnd(-40, 40); sp[i + 1] = rnd(4, 30); sp[i + 2] = rnd(-40, -10); }
  starsGeo.setAttribute('position', new THREE.BufferAttribute(sp, 3));
  arena.add(new THREE.Points(starsGeo, new THREE.PointsMaterial({ color: 0xffffff, size: 0.15 })));
  let fighters = { L: null, R: null };

  function battleSetup(lMon, rMon) {
    for (const k of ['L', 'R']) if (fighters[k]) { arena.remove(fighters[k]); disposeGroup(fighters[k]); fighters[k] = null; }
    if (lMon) { const g = buildMonster(lMon); g.position.set(-2.6, 0.2, 0); g.rotation.y = 0.9; arena.add(g); fighters.L = g; popIn(g); }
    if (rMon) { const g = buildMonster(rMon); g.position.set(2.6, 0.2, 0); g.rotation.y = -0.9; arena.add(g); fighters.R = g; popIn(g); }
  }
  function popIn(g) { g.scale.setScalar(0.01); gsap.to(g.scale, { x: 1, y: 1, z: 1, duration: 0.6, ease: 'back.out(2.2)' }); }

  function battleClash(result) { // 'L' | 'R' | 'D'
    return new Promise(res => {
      const L = fighters.L, R = fighters.R;
      if (!L || !R) return res();
      const tl = gsap.timeline({ onComplete: res });
      if (result === 'D') {
        tl.to(L.position, { x: -0.9, duration: 0.25, ease: 'power2.in' }, 0).to(R.position, { x: 0.9, duration: 0.25, ease: 'power2.in' }, 0)
          .add(() => burst(arena, new THREE.Vector3(0, 1.2, 0), '#ffffff'))
          .to(L.position, { x: -2.6, duration: 0.5, ease: 'back.out(2)' }).to(R.position, { x: 2.6, duration: 0.5, ease: 'back.out(2)' }, '<');
        return;
      }
      const W = result === 'L' ? L : R, Lo = result === 'L' ? R : L, dir = result === 'L' ? 1 : -1, home0 = W.position.x;
      tl.to(W.position, { y: 1.4, duration: 0.25, ease: 'power2.out' })
        .to(W.position, { x: Lo.position.x - dir * 1.4, y: 0.4, duration: 0.25, ease: 'power3.in' })
        .add(() => burst(arena, Lo.position.clone().add(new THREE.Vector3(0, 1, 0)), '#ffd451'))
        .to(Lo.position, { x: Lo.position.x + dir * 1.2, duration: 0.3, ease: 'power2.out' }, '<')
        .to(Lo.rotation, { z: -dir * 0.6, duration: 0.15, yoyo: true, repeat: 3 }, '<')
        .to(W.position, { x: home0, y: 0.2, duration: 0.5, ease: 'power2.out' })
        .to(Lo.position, { x: result === 'L' ? 2.6 : -2.6, duration: 0.5 }, '<')
        .to(W.scale, { x: 1.15, y: 1.15, z: 1.15, duration: 0.18, yoyo: true, repeat: 1 });
    });
  }

  // 반짝이 파편
  const bursts = [];
  function burst(scene, pos, color, n = 40, speed = 4) {
    const geo = new THREE.BufferGeometry(), p = new Float32Array(n * 3), v = [];
    for (let i = 0; i < n; i++) { p.set([pos.x, pos.y, pos.z], i * 3); v.push(new THREE.Vector3(rnd(-1, 1), rnd(0, 1.5), rnd(-1, 1)).normalize().multiplyScalar(rnd(0.5, 1) * speed)); }
    geo.setAttribute('position', new THREE.BufferAttribute(p, 3));
    const pts = new THREE.Points(geo, new THREE.PointsMaterial({ color, size: 0.22, transparent: true }));
    scene.add(pts); bursts.push({ pts, v, life: 1, scene });
  }
  function updateBursts(dt) {
    for (let i = bursts.length - 1; i >= 0; i--) {
      const b = bursts[i]; b.life -= dt;
      const a = b.pts.geometry.attributes.position;
      for (let k = 0; k < b.v.length; k++) { b.v[k].y -= 6 * dt; a.array[k * 3] += b.v[k].x * dt; a.array[k * 3 + 1] += b.v[k].y * dt; a.array[k * 3 + 2] += b.v[k].z * dt; }
      a.needsUpdate = true; b.pts.material.opacity = Math.max(0, b.life);
      if (b.life <= 0) { b.scene.remove(b.pts); b.pts.geometry.dispose(); b.pts.material.dispose(); bursts.splice(i, 1); }
    }
  }

  // ---------- 뽑기 연출 ----------
  let mode = 'home', gachaState = null;
  function flyCam(pos, look, dur = 1) {
    gsap.to(camera.position, { x: pos.x, y: pos.y, z: pos.z, duration: dur, ease: 'power2.inOut' });
    gsap.to(camLook, { x: look.x, y: look.y, z: look.z, duration: dur, ease: 'power2.inOut' });
  }
  function gachaPull(mon, rarity) {
    return new Promise(resolve => {
      mode = 'gacha';
      flyCam(new THREE.Vector3(0.6, 3.2, 7.2), new THREE.Vector3(0, 1.8, 0.2), 0.9);
      const tl = gsap.timeline();
      tl.to(crank.rotation, { z: '-=' + Math.PI * 4, duration: 1.6, ease: 'power1.inOut', delay: 0.6 });
      let shakes = 0;
      const shakeIv = setInterval(() => { shakeCapsules(1.1); if (++shakes > 8) clearInterval(shakeIv); }, 170);
      tl.add(() => {
        removeOneCapsule();
        const cap = makeCapsule(rarity >= 4 ? '#ffc21a' : rarity === 3 ? '#a66bff' : rarity === 2 ? '#4d9bff' : pickColor(CAP_COLORS));
        cap.position.set(DOME.x, 0.75, DOME.z + 1.2); cap.scale.setScalar(0.8);
        home.add(cap);
        gachaState = { cap, mon, rarity, resolve, opened: false };
        gsap.timeline()
          .to(cap.position, { z: DOME.z + 2.7, y: 0.45, duration: 0.45, ease: 'power2.in' })
          .to(cap.position, { y: 1.15, duration: 0.3, ease: 'power2.out' })
          .to(cap.position, { y: 0.5, z: 2.1, duration: 0.35, ease: 'bounce.out' })
          .to(cap.scale, { x: 1.5, y: 1.5, z: 1.5, duration: 0.4, ease: 'back.out(2)' }, '<')
          .to(cap.rotation, { x: 0.2, y: 0, z: 0.15, duration: 0.4 }, '<')
          .add(() => {
            gachaState.ready = true;
            gachaState.wobble = gsap.to(cap.rotation, { z: -0.15, duration: 0.35, yoyo: true, repeat: -1, ease: 'sine.inOut' });
            flyCam(new THREE.Vector3(0, 2.9, 8.2), new THREE.Vector3(0, 1.3, 1.2), 0.6);
            if (onEvent) onEvent('capsuleReady');
          });
      });
    });
  }
  function openCapsule() {
    const s = gachaState; if (!s || !s.ready || s.opened) return;
    s.opened = true; s.wobble?.kill();
    const { cap, mon, rarity } = s;
    const col = RARITY[rarity]?.color || '#ffffff';
    gsap.timeline()
      .to(cap.rotation, { z: 0.35, duration: 0.07, yoyo: true, repeat: 5 })
      .add(() => {
        burst(home, cap.position.clone().add(new THREE.Vector3(0, 0.4, 0)), col, 70, 5);
        burst(home, cap.position.clone().add(new THREE.Vector3(0, 0.4, 0)), '#ffffff', 40, 3.5);
        flash.position.copy(cap.position).add(new THREE.Vector3(0, 0.6, 0.5));
        gsap.fromTo(flash, { intensity: 25 }, { intensity: 0, duration: 0.9 });
      })
      .to(cap.userData.top.position, { y: 1.2, x: -0.4, duration: 0.5, ease: 'power2.out' }, '<')
      .to(cap.userData.top.rotation, { z: 1.4, duration: 0.5 }, '<')
      .to(cap.userData.bot.position, { y: -0.4, duration: 0.4 }, '<')
      .to(cap.scale, { x: 0.01, y: 0.01, z: 0.01, duration: 0.4, delay: 0.15 })
      .add(() => {
        home.remove(cap);
        const g = buildMonster(mon); g.position.set(cap.position.x, 0.15, cap.position.z); g.scale.setScalar(0.01);
        home.add(g); s.monG = g;
        gsap.to(g.scale, { x: 0.75, y: 0.75, z: 0.75, duration: 0.8, ease: 'elastic.out(1, 0.5)' });
        gsap.fromTo(g.rotation, { y: -Math.PI * 2 }, { y: 0, duration: 1, ease: 'power3.out' });
        setTimeout(() => s.resolve(), 1400);
      });
  }
  const flash = new THREE.PointLight(0xffffff, 0, 12); home.add(flash);
  function gachaEnd() {
    const s = gachaState; gachaState = null;
    if (s?.monG) { const g = s.monG; gsap.to(g.scale, { x: 0.01, y: 0.01, z: 0.01, duration: 0.3, onComplete: () => { home.remove(g); disposeGroup(g); } }); }
    if (s?.cap?.parent) home.remove(s.cap);
    addCapsule(Math.floor(Math.random() * 6), true);
    flyCam(camHome.pos, camHome.look, 0.9);
    mode = 'home';
  }

  // ---------- 진화 연출 ----------
  let evoState = null;
  function evolve(fromM, toM) {
    return new Promise(res => {
      mode = 'evolve';
      flyCam(new THREE.Vector3(0, 2.9, 8.2), new THREE.Vector3(0, 1.3, 1.2), 0.8);
      const g = buildMonster(fromM), g2 = buildMonster(toM);
      for (const x of [g, g2]) { x.position.set(0, 0.1, 2.1); x.scale.setScalar(0.01); home.add(x); }
      g2.visible = false;
      evoState = { g, g2 };
      const col = RARITY[toM.r]?.color || '#ffffff';
      const tl = gsap.timeline({ delay: 0.6 });
      tl.to(g.scale, { x: 0.7, y: 0.7, z: 0.7, duration: 0.5, ease: 'back.out(2)' })
        .to(g.rotation, { y: Math.PI * 6, duration: 2.6, ease: 'power2.in' }, '+=0.3');
      // 옛 모습과 새 모습이 점점 빠르게 번갈아 보이기
      let t = 1.4, gap = 0.32;
      while (gap > 0.04) { tl.call(() => { g.visible = !g.visible; g2.visible = !g2.visible; g2.rotation.y = g.rotation.y; g2.scale.copy(g.scale); }, null, t); t += gap; gap *= 0.82; }
      tl.call(() => {
        g.visible = false; g2.visible = true; g2.rotation.y = 0;
        burst(home, new THREE.Vector3(0, 1.2, 2.1), col, 90, 6);
        burst(home, new THREE.Vector3(0, 1.2, 2.1), '#ffffff', 60, 4);
        flash.position.set(0, 1.4, 2.8); gsap.fromTo(flash, { intensity: 35 }, { intensity: 0, duration: 1.2 });
        gsap.fromTo(g2.scale, { x: 0.5, y: 0.5, z: 0.5 }, { x: 0.78, y: 0.78, z: 0.78, duration: 0.9, ease: 'elastic.out(1, 0.45)' });
        g2.scale.setScalar(0.78);
        setTimeout(res, 1300);
      }, null, t + 0.1);
    });
  }
  function evolveEnd() {
    const s = evoState; evoState = null;
    if (s) for (const x of [s.g, s.g2]) gsap.to(x.scale, { x: 0.01, y: 0.01, z: 0.01, duration: 0.3, onComplete: () => { home.remove(x); disposeGroup(x); } });
    flyCam(camHome.pos, camHome.look, 0.9);
    mode = 'home';
  }

  // ---------- 몽몽 마을 ----------
  const village = createVillage({ camera, canvas });

  // ---------- 입력 ----------
  let onEvent = null;
  const ray = new THREE.Raycaster(), ndc = new THREE.Vector2();
  canvas.addEventListener('pointerdown', e => {
    if (mode === 'gacha') { if (gachaState?.ready) openCapsule(); return; }
    if (mode !== 'home') return;
    const r = canvas.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    ray.setFromCamera(ndc, camera);
    if (ray.intersectObject(machine, true).length) { onEvent?.('machine'); return; }
    for (const rs of residents) {
      if (ray.intersectObject(rs.g, true).length) {
        gsap.to(rs.g.position, { y: 0.9, duration: 0.2, yoyo: true, repeat: 1, ease: 'power2.out' });
        onEvent?.('resident', rs.g.userData.mon);
        return;
      }
    }
  });

  // ---------- 크기·루프 ----------
  function resize() {
    const w = canvas.clientWidth || window.innerWidth, h = canvas.clientHeight || window.innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.fov = w / h < 0.8 ? 55 : 40; // 세로 화면이면 더 넓게
    camera.updateProjectionMatrix();
  }
  window.addEventListener('resize', resize); resize();

  const clock = new THREE.Clock();
  let acc = 0, running = true;
  function loop() {
    if (!running) return;
    requestAnimationFrame(loop);
    const dt = Math.min(clock.getDelta(), 0.05);
    if (mode === 'village') {
      village.update(dt, clock.elapsedTime); updateBursts(dt);
      renderer.render(village.scene, camera);
      return;
    }
    if (mode === 'battle') {
      for (const k of ['L', 'R']) if (fighters[k]) animateMonster(fighters[k], dt);
      updateBursts(dt);
      camera.position.set(Math.sin(clock.elapsedTime * 0.2) * 1.5, 3.6, 10.5);
      camera.lookAt(0, 1.2, 0);
      renderer.render(arena, camera);
      return;
    }
    if (world) {
      acc += dt;
      while (acc >= 1 / 60) { world.step(); acc -= 1 / 60; }
      for (const c of caps) {
        const t = c.body.translation(), q = c.body.rotation();
        // 혹시 돔 밖으로 빠져나간 캡슐은 다시 넣기
        if (Math.hypot(t.x - DOME.x, t.y - DOME.y, t.z - DOME.z) > DOME.r + 0.5) { c.body.setTranslation({ x: DOME.x, y: DOME.y, z: DOME.z }, true); c.body.setLinvel({ x: 0, y: 0, z: 0 }, true); }
        c.mesh.position.set(t.x, t.y, t.z); c.mesh.quaternion.set(q.x, q.y, q.z, q.w);
      }
    }
    topStar.rotation.y += dt * 1.5;
    topStar.position.y = DOME.y + DOME.r + 0.3 + Math.sin(clock.elapsedTime * 2) * 0.06;
    for (const c of clouds.children) { c.position.x += c.userData.v * dt; if (c.position.x > 35) c.position.x = -35; }
    updDecor(dt, clock.elapsedTime); updBulbs(dt, clock.elapsedTime);
    if (evoState?.g) animateMonster(evoState.g, dt); if (evoState?.g2) animateMonster(evoState.g2, dt);
    updateResidents(dt);
    if (gachaState?.monG) animateMonster(gachaState.monG, dt);
    updateBursts(dt);
    camera.lookAt(camLook);
    renderer.render(home, camera);
  }
  loop();

  return {
    physics: !!world,
    setResidents,
    gachaPull, gachaEnd, openCapsule, evolve, evolveEnd, night: isNight(),
    village,
    villageEnter() { mode = 'village'; village.setActive(true); camera.fov = 40; resize(); },
    villageExit() { village.setActive(false); mode = 'home'; camera.position.copy(camHome.pos); camLook.copy(camHome.look); resize(); },
    battleStart() { mode = 'battle'; },
    battleSetup, battleClash,
    battleEnd() { mode = 'home'; battleSetup(null, null); camera.position.copy(camHome.pos); camLook.copy(camHome.look); },
    on(fn) { onEvent = fn; },
    pause(v) { if (v) running = false; else if (!running) { running = true; clock.getDelta(); loop(); } },
  };
}

function makeLabel(txt) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 128;
  const x = c.getContext('2d');
  x.fillStyle = '#fff6e3'; x.fillRect(0, 0, 512, 128);
  x.fillStyle = '#1b1f3b'; x.font = 'bold 78px Jua, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle';
  x.fillText(txt, 256, 68);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ map: t }));
}
