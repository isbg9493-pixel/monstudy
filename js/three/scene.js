// 3D 세계 — 섬(홈), 물리 뽑기 기계, 대결 무대를 한 렌더러로 다룬다
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { buildMonster, animateMonster, stepWalker, setFace, idleAct, part, toon, disposeGroup } from './monster.js?v=20261217b';
import { RARITY } from '../levels.js?v=20261217b';
import { decorate, machineBulbs, isNight } from './decor.js?v=20261217b';
import { createVillage } from './village.js?v=20261217b';
import { makeEnv, lightScene, blobShadow, sparkles, sparkTex, raysTex, ringTex, heartTex, pillarTex, gold, wood, porcelain, pearl, gem as gemPhys, glassBody, glassEdge } from './look.js?v=20261217b';

const gsap = window.gsap;
const SKY = 0x8fd3f5;
const DOME = { x: 0, y: 3.55, z: -1, r: 1.45 };
const CAP_R = 0.27;   // 보석·구슬 크기(물리 공 반지름)
// 💎 보석 색 — 성급별로 나오는 보석 색 (1★ 아쿠아 구슬 · 2★ 에메랄드 · 3★ 사파이어 · 4★ 자수정 · 5★ 루비 · 6★ 황금)
const GEM_BY_R = { 1: '#7fe3ff', 2: '#3ddc84', 3: '#4d8bff', 4: '#b06bff', 5: '#ff4d6d', 6: '#ffcf33' };
const GEM_COLORS = ['#ff5c8a', '#ffcf33', '#3ddc84', '#4d8bff', '#b06bff', '#4fe3e0', '#ff9a4d', '#ff8ad8'];

export async function initScene(canvas) {
  // 배경은 그림(CSS: #world[data-bg]) — 3D 는 투명하게 그 위에 몽몽이·뽑기 기계만 그린다 (2026-12-10)
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
  renderer.setClearColor(0x000000, 0);
  canvas.dataset.bg = 'home';
  if (isNight()) canvas.classList.add('night');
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
  home.background = null;   // 마을 그림 배경 (CSS)
  // 🎨 공통 룩(look.js): 그림 배경처럼 왼쪽 위에서 오는 따뜻한 햇빛 + 풀빛 아랫빛 + 푸른 테두리 빛, 금속·유리·보석은 주변을 비춤(환경맵)
  const env = makeEnv(renderer);
  const { hemi, sun } = lightScene(home, { night: isNight(), env });
  const updDecor = () => {};
  // 땅: 보이지 않고 그림자만 받는 판 (몽몽이·기계가 그림 속 풀밭에 서 있는 것처럼)
  const ground = new THREE.Mesh(new THREE.CircleGeometry(11, 48), new THREE.ShadowMaterial({ opacity: 0.3 }));
  ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; home.add(ground);

  const rnd = (a, b) => a + Math.random() * (b - a);
  const decor = new THREE.Group();   // (예전 섬 나무·꽃·돌 — 그림 배경에 있어서 장면에 넣지 않음)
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
  const clouds = new THREE.Group();   // (구름도 그림에 있음)
  for (let i = 0; i < 6; i++) {
    const c = new THREE.Group();
    for (let k = 0; k < 4; k++) c.add(part(new THREE.SphereGeometry(1, 14, 10), '#ffffff', { pos: [k * 0.9 - 1.3, Math.sin(k) * 0.3, 0], scale: [1, 0.7, 0.8].map(v => v * rnd(0.7, 1.1)), outline: false, shadow: false }));
    c.position.set(rnd(-30, 30), rnd(9, 15), rnd(-35, -15)); c.userData.v = rnd(0.2, 0.5);
    clouds.add(c);
  }

  // ---------- 💎 보석 뽑기 기계 (2026-12-10 밤 다시 만듦): 결 있는 나무 단 → 도자기 기둥 → 금 받침·발톱 → 커다란 유리 구슬 ----------
  // 모양은 옆선(lathe)을 돌려 매끈하게, 재질은 look.js (금·나무·도자기·유리·보석이 주변을 비춤)
  const machine = new THREE.Group(); home.add(machine);
  machine.position.set(DOME.x, 0, DOME.z);
  const lathe = (pts, seg = 48) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg);
  { const sh = blobShadow(5.0, 3.9, 0.8); sh.position.set(0.35, 0.02, 0.25); machine.add(sh); }   // 접지 그림자 (오른쪽 아래로 살짝 — 빛이 왼쪽 위에서)
  machine.add(part(lathe([[0, 0], [1.52, 0], [1.6, 0.07], [1.6, 0.2], [1.5, 0.28], [1.36, 0.3], [1.3, 0.38], [1.3, 0.5], [1.2, 0.56], [0, 0.56]]), 0, { mat: wood() }));   // 나무 단 (두 층)
  machine.add(part(new THREE.TorusGeometry(1.33, 0.055, 12, 56), 0, { pos: [0, 0.3, 0], rot: [Math.PI / 2, 0, 0], mat: gold(), outline: false }));
  for (let i = 0; i < 8; i++) {   // 나무 단에 박힌 작은 보석 여덟
    const a = (i / 8) * Math.PI * 2 + Math.PI / 8;
    machine.add(part(new THREE.SphereGeometry(0.085, 12, 10), 0, { pos: [Math.cos(a) * 1.6, 0.135, Math.sin(a) * 1.6], scale: [1, 1, 0.6], rot: [0, -a + Math.PI / 2, 0], mat: gemPhys(GEM_COLORS[i % GEM_COLORS.length], true), outline: false, shadow: false }));
  }
  machine.add(part(lathe([[1.08, 0.56], [0.98, 0.62], [0.74, 0.76], [0.6, 0.98], [0.55, 1.22], [0.58, 1.46], [0.72, 1.66], [0.92, 1.78]]), 0, { mat: porcelain() }));   // 도자기 기둥 (허리가 잘록)
  machine.add(part(new THREE.TorusGeometry(0.98, 0.06, 12, 48), 0, { pos: [0, 0.62, 0], rot: [Math.PI / 2, 0, 0], mat: gold(), outline: false }));
  machine.add(part(new THREE.TorusGeometry(0.57, 0.05, 12, 40), 0, { pos: [0, 1.22, 0], rot: [Math.PI / 2, 0, 0], mat: gold(), outline: false }));
  machine.add(part(lathe([[0.86, 1.76], [1.0, 1.82], [1.12, 1.98], [1.14, 2.1], [1.06, 2.16], [0.96, 2.12], [0.9, 2.0], [0.8, 1.9]]), 0, { mat: gold() }));              // 금 받침 그릇
  for (let i = 0; i < 4; i++) {   // 구슬을 감싸 쥔 금 발톱 넷 — 구슬 겉을 따라 휘어 올라감
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4, R = DOME.r + 0.06, pts = [];
    for (let k = 0; k <= 6; k++) { const el = -1.0 + k * 0.2, rr = Math.cos(el) * R; pts.push(new THREE.Vector3(Math.cos(a) * rr, DOME.y + Math.sin(el) * R, Math.sin(a) * rr)); }
    machine.add(part(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 18, 0.075, 10), 0, { mat: gold() }));
    const tip = pts[pts.length - 1];
    machine.add(part(new THREE.SphereGeometry(0.13, 14, 12), 0, { pos: [tip.x, tip.y + 0.04, tip.z], mat: pearl('#ff8aa8') }));
  }
  // 유리 구슬: 맑은 몸통(주변 반사) + 비스듬한 가장자리가 하얗게 빛나는 겉(프레넬) + 만화풍 남색 테두리·하얀 반사
  const glass = new THREE.Group(); glass.position.set(0, DOME.y, 0); machine.add(glass);
  { const sg = new THREE.SphereGeometry(DOME.r, 56, 40);
    const body = new THREE.Mesh(sg, glassBody()); body.renderOrder = 3; glass.add(body);
    const edge = new THREE.Mesh(sg, glassEdge()); edge.scale.setScalar(1.004); edge.renderOrder = 4; glass.add(edge); }
  const rim = new THREE.Sprite(new THREE.SpriteMaterial({ map: glassRimTex(), transparent: true, depthWrite: false }));
  rim.position.set(0, DOME.y, 0); rim.scale.setScalar(DOME.r * 2.12); rim.renderOrder = 5; machine.add(rim);
  const inner = new THREE.Sprite(new THREE.SpriteMaterial({ map: radialTex('#fff6c8'), transparent: true, opacity: 0.3, depthWrite: false, blending: THREE.AdditiveBlending }));
  inner.position.set(0, DOME.y - 0.1, 0); inner.scale.setScalar(3.2); machine.add(inner);
  const orbLight = new THREE.PointLight(0xfff0c0, 1.6, 7); orbLight.position.set(0, DOME.y, 0.3); machine.add(orbLight);
  machine.add(part(lathe([[0.5, DOME.y + DOME.r - 0.2], [0.46, DOME.y + DOME.r - 0.06], [0.34, DOME.y + DOME.r + 0.04], [0.16, DOME.y + DOME.r + 0.1], [0.1, DOME.y + DOME.r + 0.2], [0, DOME.y + DOME.r + 0.22]], 32), 0, { mat: gold() }));   // 금 뚜껑
  const topStar = part(new THREE.OctahedronGeometry(0.3, 0), 0, { pos: [0, DOME.y + DOME.r + 0.52, 0], scale: [1, 1.4, 1], mat: gemPhys('#ffd451') });
  machine.add(topStar);
  { const h = new THREE.Sprite(new THREE.SpriteMaterial({ map: radialTex('#ffe9a0'), transparent: true, opacity: 0.7, depthWrite: false, blending: THREE.AdditiveBlending })); h.scale.setScalar(1.5); topStar.add(h); }
  const updBulbs = machineBulbs(machine, 2.13, 1.16);
  // 이름표: 금테 두른 나무 간판
  machine.add(part(new RoundedBoxGeometry(1.5, 0.5, 0.12, 3, 0.06), 0, { pos: [0, 1.13, 0.66], rot: [-0.08, 0, 0], mat: gold() }));
  const label = makeLabel('보석 뽑기');
  label.position.set(0, 1.13, 0.73); label.rotation.x = -0.08; label.scale.set(1.36, 0.37, 1); machine.add(label);
  // 마법진: 바닥에 빛나는 원 (뽑을 때 밝게 돌아감)
  const circle = new THREE.Mesh(new THREE.PlaneGeometry(5.4, 5.4), new THREE.MeshBasicMaterial({ map: magicCircleTex(), transparent: true, opacity: 0.35, depthWrite: false, blending: THREE.AdditiveBlending }));
  circle.rotation.x = -Math.PI / 2; circle.position.set(0, 0.03, 0); machine.add(circle);
  // ✨ 반짝이: 구슬 속·금 장식·꼭대기 별에서 가끔 번쩍
  const updSpark = sparkles(machine, [[-0.55, DOME.y + 0.5, 0.9], [0.6, DOME.y - 0.2, 1.0], [0.1, DOME.y + 0.9, 0.8], [-0.2, DOME.y - 0.6, 1.1], [0.95, 2.1, 0.6], [-1.0, 2.05, 0.5], [0, DOME.y + DOME.r + 0.6, 0.2], [1.35, 0.35, 0.8], [-1.3, 0.3, 0.9]], { size: 0.62 });

  // 보석·구슬 메시: 반은 각진 보석, 반은 동그란 구슬
  const GEO = { gem: new THREE.OctahedronGeometry(CAP_R, 0), ico: new THREE.IcosahedronGeometry(CAP_R * 0.95, 0), marble: new THREE.SphereGeometry(CAP_R * 0.92, 20, 14) };
  function makeGem(color, kind) {
    kind = kind || ['gem', 'ico', 'marble'][Math.floor(Math.random() * 3)];
    const g = part(GEO[kind], color, { mat: gemPhys(color, kind === 'marble'), outline: false, scale: kind === 'gem' ? [1, 1.3, 1] : [1, 1, 1] });
    g.userData.kind = kind;
    return g;
  }
  // ---------- 물리 (Rapier) ----------
  let RAPIER = null, world = null;
  const caps = []; // {mesh, body}
  try {
    // Rapier 0.14: 저장소 안 파일(vendor/)을 먼저 — 학교망이 외부 주소를 막아도 되게(2026-12-16). 못 읽으면 예전처럼 CDN
    const mod = await import(new URL('../../vendor/rapier.es.js', import.meta.url).href)
      .catch(() => import('https://cdn.jsdelivr.net/npm/@dimforge/rapier3d-compat@0.14.0/rapier.es.js'));
    RAPIER = mod.default || mod;
    await RAPIER.init();
    world = new RAPIER.World({ x: 0, y: -9.81, z: 0 });
    const sg = new THREE.SphereGeometry(DOME.r - 0.02, 24, 18).toNonIndexed();
    const verts = new Float32Array(sg.attributes.position.array);
    for (let i = 0; i < verts.length; i += 3) { verts[i] += DOME.x; verts[i + 1] += DOME.y; verts[i + 2] += DOME.z; }
    const idx = new Uint32Array(verts.length / 3).map((_, i) => i);
    world.createCollider(RAPIER.ColliderDesc.trimesh(verts, idx).setRestitution(0.35).setFriction(0.4));
    world.createCollider(RAPIER.ColliderDesc.cuboid(1.4, 0.05, 1.4).setTranslation(DOME.x, DOME.y - DOME.r + 0.12, DOME.z));   // 안전 바닥 (구슬 바닥 가까이)
  } catch (e) { console.warn('[scene] 물리 엔진 없이 진행', e); world = null; }

  function addCapsule(i, fromTop = false) {
    const mesh = makeGem(GEM_COLORS[i % GEM_COLORS.length]);
    // 물리가 없을 때(인터넷이 느려 물리 엔진을 못 받음)도 구슬 바닥에 소복이 쌓인 모양으로: 아래층 7 · 가운데 6 · 위 3
    const L = i < 7 ? 0 : i < 13 ? 1 : 2, n = [7, 6, 3][L], k = i - [0, 7, 13][L];
    const a = (k / n) * Math.PI * 2 + L * 0.5, rr = k === 0 && L !== 1 ? 0 : [0.62, 0.5, 0.3][L];
    const p = fromTop ? { x: DOME.x + rnd(-0.3, 0.3), y: DOME.y + (world ? 0.8 : -0.25), z: DOME.z + rnd(-0.3, 0.3) }
      : { x: DOME.x + Math.cos(a) * rr, y: DOME.y - DOME.r + 0.36 + L * 0.4, z: DOME.z + Math.sin(a) * rr };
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
  for (let i = 0; i < 16; i++) addCapsule(i);

  function shakeCapsules(strength = 1) {
    for (const c of caps) {
      if (c.body) { c.body.wakeUp(); c.body.applyImpulse({ x: rnd(-0.25, 0.25) * strength, y: rnd(0.3, 0.75) * strength, z: rnd(-0.25, 0.25) * strength }, true); c.body.applyTorqueImpulse({ x: rnd(-0.02, 0.02), y: rnd(-0.02, 0.02), z: rnd(-0.02, 0.02) }, true); }
      else { const y0 = c.mesh.userData.y0 ??= c.mesh.position.y; gsap.killTweensOf(c.mesh.position); gsap.fromTo(c.mesh.position, { y: y0 }, { y: y0 + rnd(0.1, 0.4), yoyo: true, repeat: 1, duration: 0.15 }); }
    }
  }
  // 보석을 구슬 안에서 빙글빙글 돌리기 (뽑을 때)
  function swirlGems(k = 1) {
    for (const c of caps) {
      if (!c.body) { const y0 = c.mesh.userData.y0 ??= c.mesh.position.y; gsap.killTweensOf(c.mesh.position); gsap.fromTo(c.mesh.position, { y: y0 }, { y: y0 + rnd(0.1, 0.35), yoyo: true, repeat: 1, duration: 0.18 }); continue; }
      const t = c.body.translation(), dx = t.x - DOME.x, dz = t.z - DOME.z, d = Math.hypot(dx, dz) || 0.01;
      c.body.wakeUp();
      c.body.applyImpulse({ x: (-dz / d) * 0.16 * k, y: rnd(0.12, 0.3) * k, z: (dx / d) * 0.16 * k }, true);
      c.body.applyTorqueImpulse({ x: rnd(-0.02, 0.02), y: rnd(-0.03, 0.03), z: rnd(-0.02, 0.02) }, true);
    }
  }
  function removeOneCapsule() {
    const c = caps.shift(); if (!c) return;
    home.remove(c.mesh);
    if (c.body) world.removeRigidBody(c.body);
  }

  // ---------- 섬에 사는 몽몽이 ----------
  const residents = [], RES_SCALE = 0.82;
  // 뽑기·진화 연출 동안은 숨긴다 — 카메라 앞을 지나가며 보석을 가렸음
  const showResidents = v => { for (const r of residents) r.g.visible = v; };
  function setResidents(list) {
    for (const r of residents) { home.remove(r.g); disposeGroup(r.g); }
    residents.length = 0;
    list.slice(0, 8).forEach(m => {
      const g = buildMonster(m); g.scale.setScalar(RES_SCALE);   // 섬 몽몽이 크기 (0.62 → 0.82: 멀리서도 얼굴이 보이게)
      const spot = freeSpot(); g.position.set(spot.x, 0, spot.z);
      setFace(g, Math.random() - 0.5);
      home.add(g);
      residents.push({ g, tgt: freeSpot(), wait: rnd(0, 3) });
    });
  }
  // 🌊 배경 그림의 강·연못 위로는 걷지 않게: 그림을 작게 읽어 '물' 지도를 만들고, 땅 위 자리를 화면→그림 좌표로 옮겨 확인
  const water = { ok: false, w: 96, h: 64, d: null, iw: 3, ih: 2 };
  { const im = new Image(); im.onload = () => {
      try {
        const c = document.createElement('canvas'); c.width = water.w; c.height = water.h;
        const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0, water.w, water.h);
        const px = g.getImageData(0, 0, water.w, water.h).data; water.d = new Uint8Array(water.w * water.h);
        for (let i = 0; i < water.w * water.h; i++) { const r = px[i * 4], gg = px[i * 4 + 1], b = px[i * 4 + 2]; water.d[i] = b > r + 28 && b > gg - 6 && b > 110 ? 1 : 0; }
        water.iw = im.naturalWidth; water.ih = im.naturalHeight; water.ok = true;
        for (const r of residents) if (r.g.userData.gait !== 'fly') { const sp = freeSpot(); r.g.position.set(sp.x, 0, sp.z); r.tgt = freeSpot(); }   // 이미 물 위에 선 몽몽이 옮기기
      } catch { /* 그림을 못 읽으면 예전처럼 어디든 */ }
    }; im.src = 'assets/bg/village-s.webp'; }
  const homeCam = new THREE.PerspectiveCamera(40, 1, 0.1, 200), _v = new THREE.Vector3();
  function onWater(x, z) {
    if (!water.ok) return false;
    const W = canvas.clientWidth || innerWidth, H = canvas.clientHeight || innerHeight;
    homeCam.fov = camera.fov; homeCam.aspect = W / H; homeCam.position.copy(camHome.pos); homeCam.lookAt(camHome.look); homeCam.updateProjectionMatrix(); homeCam.updateMatrixWorld();
    _v.set(x, 0, z).project(homeCam);
    const sx = (_v.x + 1) / 2 * W, sy = (1 - _v.y) / 2 * H;
    const sc = Math.max(W / water.iw, H / water.ih), u = (sx - (W - water.iw * sc) / 2) / (water.iw * sc), v = (sy - (H - water.ih * sc) / 2) / (water.ih * sc);   // background: center / cover
    if (u < 0 || u > 1 || v < 0 || v > 1) return false;
    const cx = Math.min(water.w - 1, Math.floor(u * water.w)), cy = Math.min(water.h - 1, Math.floor(v * water.h));
    let n = 0; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) n += water.d[Math.max(0, Math.min(water.h - 1, cy + dy)) * water.w + Math.max(0, Math.min(water.w - 1, cx + dx))];
    return n >= 4;
  }
  function freeSpot(from) {
    let last = { x: 4, z: 3 };
    for (let k = 0; k < 60; k++) {
      const a = rnd(0, Math.PI * 2), r = rnd(2.6, 7.3), x = Math.cos(a) * r, z = Math.sin(a) * r;
      if (Math.abs(x) < 2.6 && z > -3.2 && z < 2.8) continue;   // 기계·마법진 자리 비우기
      last = { x, z };
      if (onWater(x, z)) continue;
      if (from && (onWater((from.x + x) / 2, (from.z + z) / 2) || onWater(from.x + (x - from.x) * 0.25, from.z + (z - from.z) * 0.25) || onWater(from.x + (x - from.x) * 0.75, from.z + (z - from.z) * 0.75))) continue;   // 가는 길이 물을 건너면 다른 곳
      return { x, z };
    }
    return from ? { x: from.x, z: from.z } : last;
  }
  // 걷기·뒤뚱·깡총·기기·날기 — 몽몽이마다 걸음새가 달라요 (monster.js stepWalker)
  // 나는 몽몽이는 물 위도 지나가고, 걷는 몽몽이는 땅으로만
  function updateResidents(dt) { for (const r of residents) stepWalker(r, dt, r.g.userData.gait === 'fly' ? freeSpotAny : () => freeSpot(r.g.position), 0, 1); }
  const freeSpotAny = () => { const w = water.ok; water.ok = false; const p = freeSpot(); water.ok = w; return p; };

  // ---------- 대결 무대 ----------
  const arena = new THREE.Scene();
  arena.background = null;   // 하늘 경기장 그림 배경 (CSS)
  lightScene(arena, { night: isNight(), shadow: 8, env });
  // 경기장 바닥은 그림 — 그림자만 받는 판 + 두 자리 발판(빛 고리가 천천히 돌고, 가운데가 은은히 빛남)
  const aGround = new THREE.Mesh(new THREE.PlaneGeometry(30, 30), new THREE.ShadowMaterial({ opacity: 0.3 }));
  aGround.rotation.x = -Math.PI / 2; aGround.receiveShadow = true; arena.add(aGround);
  const FX = 2.7, FS = 1.22;   // 두 몽몽이 자리(가운데에서 떨어진 거리) · 크기
  const pads = [];
  for (const [x, c] of [[-FX, '#4db3ff'], [FX, '#ff7a4d']]) {
    const flat = (tex, size, op, add = true) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(size, size), new THREE.MeshBasicMaterial({ map: tex, color: c, transparent: true, opacity: op, depthWrite: false, blending: add ? THREE.AdditiveBlending : THREE.NormalBlending })); m.rotation.x = -Math.PI / 2; m.position.set(x, 0.02, 0); arena.add(m); return m; };
    const glow = flat(radialTex('#ffffff'), 4.6, 0.55), ring = flat(magicCircleTex(), 3.3, 0.7), edge = flat(ringTex(), 3.2, 0.85);
    edge.position.y = 0.03; pads.push({ glow, ring, edge, dir: x < 0 ? 1 : -1 });
  }
  const aFlash = new THREE.PointLight(0xffffff, 0, 14); aFlash.position.set(0, 2.2, 2.5); arena.add(aFlash);
  const kick = { shake: 0, zoom: 0 };   // 부딪칠 때 화면 흔들림·당겨 보기
  let fighters = { L: null, R: null };

  function battleSetup(lMon, rMon) {
    for (const k of ['L', 'R']) if (fighters[k]) { arena.remove(fighters[k]); disposeGroup(fighters[k]); fighters[k] = null; }
    if (lMon) { const g = buildMonster(lMon); g.position.set(-FX, 0.05, 0); setFace(g, 1); arena.add(g); fighters.L = g; popIn(g, '#9fd8ff'); }
    if (rMon) { const g = buildMonster(rMon); g.position.set(FX, 0.05, 0); setFace(g, -1); arena.add(g); fighters.R = g; popIn(g, '#ffc0a0'); }
  }
  // 등장: 위에서 툭 떨어져 꾹 눌렸다가 통 — 발밑에 빛 고리와 반짝이
  function popIn(g, col) {
    g.scale.setScalar(FS * 0.2); const x = g.position.x; g.position.y = 3.2;
    gsap.timeline()
      .to(g.position, { y: 0.05, duration: 0.34, ease: 'power2.in' })
      .to(g.scale, { x: FS, y: FS, z: FS, duration: 0.3, ease: 'power1.out' }, 0)
      .add(() => { shock(new THREE.Vector3(x, 0.5, 0.4), col, 3.6, arena); burst(arena, new THREE.Vector3(x, 0.3, 0.3), '#ffffff', 26, 3); })
      .to(g.scale, { x: FS * 1.18, y: FS * 0.78, duration: 0.09 })
      .to(g.scale, { x: FS, y: FS, duration: 0.5, ease: 'elastic.out(1, 0.4)' });
  }

  function battleClash(result) { // 'L' | 'R' | 'D'
    return new Promise(res => {
      const L = fighters.L, R = fighters.R;
      if (!L || !R) return res();
      const tl = gsap.timeline({ onComplete: res });
      const impact = (pos, col, big) => {   // 부딪침: 빛 고리 + 별 파편 + 번쩍 + 화면 흔들림
        shock(pos, col, big ? 4.6 : 3.6, arena); if (big) setTimeout(() => shock(pos, '#ffffff', 6.2, arena), 110);
        burst(arena, pos, col, 60, 6); burst(arena, pos, '#ffffff', 34, 4.5);
        aFlash.color.set(col); aFlash.position.set(pos.x, 2.2, 2.5); gsap.fromTo(aFlash, { intensity: 26 }, { intensity: 0, duration: 0.8 });
        gsap.fromTo(kick, { shake: big ? 0.34 : 0.2 }, { shake: 0, duration: 0.55, ease: 'power2.out' });
      };
      gsap.to(kick, { zoom: 1, duration: 0.3, ease: 'power2.out' });   // 살짝 당겨 보기
      if (result === 'D') {
        tl.to(L.position, { x: -0.9, duration: 0.25, ease: 'power2.in' }, 0).to(R.position, { x: 0.9, duration: 0.25, ease: 'power2.in' }, 0)
          .add(() => impact(new THREE.Vector3(0, 1.3, 0.3), '#ffffff', false))
          .to(L.position, { x: -FX, duration: 0.5, ease: 'back.out(2)' }).to(R.position, { x: FX, duration: 0.5, ease: 'back.out(2)' }, '<')
          .add(() => gsap.to(kick, { zoom: 0, duration: 0.5 }), '<');
        return;
      }
      const W = result === 'L' ? L : R, Lo = result === 'L' ? R : L, dir = result === 'L' ? 1 : -1, home0 = W.position.x;
      const wcol = result === 'L' ? '#7fd0ff' : '#ffb07a';
      tl.to(W.scale, { x: FS * 1.15, y: FS * 0.85, duration: 0.12 })                                   // 웅크렸다가
        .to(W.scale, { x: FS, y: FS, duration: 0.12 })
        .to(W.position, { y: 1.5, duration: 0.25, ease: 'power2.out' }, '<')
        .to(W.position, { x: Lo.position.x - dir * 1.5, y: 0.4, duration: 0.2, ease: 'power3.in' })    // 내리꽂기
        .add(() => impact(Lo.position.clone().add(new THREE.Vector3(-dir * 0.5, 1.1, 0.3)), '#ffd451', true))
        .to(Lo.position, { x: Lo.position.x + dir * 1.3, y: 0.7, duration: 0.18, ease: 'power2.out' }, '<')
        .to(Lo.scale, { x: FS * 0.8, y: FS * 1.15, duration: 0.1 }, '<')
        .add(() => idleAct(Lo, 'spin'), '<')
        .to(Lo.position, { y: 0.05, duration: 0.22, ease: 'bounce.out' })
        .to(Lo.scale, { x: FS, y: FS, duration: 0.3 }, '<')
        .to(W.position, { x: home0, y: 0.05, duration: 0.5, ease: 'power2.out' }, '<')
        .to(Lo.position, { x: result === 'L' ? FX : -FX, duration: 0.5 }, '>-0.25')
        .add(() => { gsap.to(kick, { zoom: 0, duration: 0.6 }); idleAct(W, 'jump'); hearts(arena, W.position.clone().setY(2.2), 1.3);
          for (const c of [wcol, '#ffd451', '#ffffff']) burst(arena, W.position.clone().add(new THREE.Vector3(0, 2.2, 0.2)), c, 22, 3.6); });
    });
  }

  // 반짝이 파편
  const bursts = [];
  function burst(scene, pos, color, n = 40, speed = 4) {
    const geo = new THREE.BufferGeometry(), p = new Float32Array(n * 3), v = [];
    for (let i = 0; i < n; i++) { p.set([pos.x, pos.y, pos.z], i * 3); v.push(new THREE.Vector3(rnd(-1, 1), rnd(0, 1.5), rnd(-1, 1)).normalize().multiplyScalar(rnd(0.5, 1) * speed)); }
    geo.setAttribute('position', new THREE.BufferAttribute(p, 3));
    const pts = new THREE.Points(geo, new THREE.PointsMaterial({ color, size: 0.42, map: sparkTex(), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));   // 네모 점 대신 반짝이 별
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
  // 💎 뽑기: 마법진이 빛나고 → 구슬 속 보석이 빙글빙글 → 보석 하나가 위로 솟아 → 앞에 둥실 내려와 반짝 → 톡! 누르면 깨지며 몽몽이
  function gachaPull(mon, rarity) {
    return new Promise(resolve => {
      mode = 'gacha'; showResidents(false);
      flyCam(new THREE.Vector3(0, 3.9, 11.2), new THREE.Vector3(0, 2.6, 0), 0.9);
      const col = GEM_BY_R[rarity] || '#ffffff';
      const tl = gsap.timeline({ delay: 0.5 });
      gachaRun = { tl, resolve };
      tl.to(circle.material, { opacity: 1, duration: 0.5 }, 0)
        .to(circle.rotation, { z: '+=' + Math.PI * 2, duration: 2.2, ease: 'power1.inOut' }, 0)
        .to(inner.material, { opacity: 1, duration: 0.6 }, 0)
        .to(orbLight, { intensity: 3.6, duration: 1.4 }, 0)
        .add(() => orbLight.color.set(col), 1.0)
        .to(glass.scale, { x: 1.04, y: 1.04, z: 1.04, duration: 0.16, yoyo: true, repeat: 7 }, 0.3);
      let n = 0;
      const iv = setInterval(() => { swirlGems(1.1); if (++n > 9) clearInterval(iv); }, 160);
      gachaRun.iv = iv;
      tl.add(() => {
        removeOneCapsule();
        const gem = makeGem(col, rarity === 1 ? 'marble' : 'gem');
        gem.position.set(DOME.x, DOME.y + 0.6, DOME.z); gem.scale.setScalar(0.9);
        const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: radialTex(col), transparent: true, opacity: 0.9, depthWrite: false, blending: THREE.AdditiveBlending }));
        halo.scale.setScalar(2.2); gem.add(halo);
        // 3★ 이상은 보석 뒤로 빛살이 퍼짐 (성급이 높을수록 크게)
        let rays = null;
        if (rarity >= 3) { rays = new THREE.Sprite(new THREE.SpriteMaterial({ map: raysTex(), color: col, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending })); rays.scale.setScalar(1.5 + rarity * 0.28); rays.position.z = -0.2; gem.add(rays); gsap.to(rays.material, { opacity: 0.3 + rarity * 0.05, duration: 1.2, delay: 1.2 }); }
        home.add(gem);
        gachaState = { cap: gem, halo, rays, mon, rarity, resolve, opened: false, spin: 3 };
        burst(home, new THREE.Vector3(DOME.x, DOME.y + DOME.r + 0.4, DOME.z), col, 50, 3.5);
        gachaRun.tl2 = gsap.timeline()
          .to(gem.position, { y: DOME.y + DOME.r + 1.1, duration: 0.6, ease: 'power2.out' })
          .add(() => burst(home, gem.position.clone(), '#ffffff', 40, 3))
          .to(gem.position, { z: 1.9, duration: 0.9, ease: 'power1.inOut' })
          .to(gem.position, { y: 1.35, duration: 0.9, ease: 'power2.inOut' }, '<')
          .to(gem.scale, { x: 2.1, y: 2.1, z: 2.1, duration: 0.9, ease: 'back.out(1.6)' }, '<')
          .add(() => {
            gachaState.ready = true; gachaState.spin = 1.2;
            gachaState.wobble = gsap.to(gem.position, { y: 1.55, duration: 0.9, yoyo: true, repeat: -1, ease: 'sine.inOut' });
            flyCam(new THREE.Vector3(0, 2.9, 10.2), new THREE.Vector3(0, 1.9, 1.0), 0.6);
            if (rarity >= 4) burst(home, gem.position.clone(), col, 60, 4);
            if (onEvent) onEvent('capsuleReady');
          });
      });
    });
  }
  // ⏭ 건너뛰기: 연출을 멈추고 바로 결과로 (보석을 누르기 전까지만)
  let gachaRun = null;
  function gachaSkip() {
    const r = gachaRun, st = gachaState;
    if (!r || st?.opened) return false;
    gachaRun = null;
    r.tl?.kill(); r.tl2?.kill(); clearInterval(r.iv); st?.wobble?.kill();
    if (st?.cap?.parent) home.remove(st.cap); else removeOneCapsule();
    gachaState = { skipped: true };
    circle.material.opacity = 0.35; inner.material.opacity = 0.3; orbLight.intensity = 1.6; orbLight.color.set(0xfff0c0); glass.scale.setScalar(1);
    r.resolve();
    return true;
  }
  function openCapsule() {
    const s = gachaState; if (!s || !s.ready || s.opened) return;
    s.opened = true; s.wobble?.kill(); gachaRun = null;
    const { cap, mon, rarity } = s, col = GEM_BY_R[rarity] || '#ffffff';
    s.spin = 14;   // 빙글빙글 빨라지며
    gsap.timeline()
      .to(cap.scale, { x: 2.5, y: 2.5, z: 2.5, duration: 0.45, ease: 'power2.in' })
      .to(cap.position, { x: '+=0.06', duration: 0.04, yoyo: true, repeat: 7 }, '<')
      .add(() => {
        burst(home, cap.position.clone(), col, 90, 5.5);
        burst(home, cap.position.clone(), '#ffffff', 50, 4);
        if (rarity >= 5) burst(home, cap.position.clone(), '#ffe680', 70, 6.5);
        flash.color.set(col); flash.position.copy(cap.position).add(new THREE.Vector3(0, 0.3, 0.6));
        gsap.fromTo(flash, { intensity: 30 }, { intensity: 0, duration: 1.0 });
        shock(cap.position, col, rarity >= 4 ? 7 : 5);
        if (rarity >= 5) setTimeout(() => shock(cap.position, '#ffffff', 9), 140);
      })
      .to(cap.scale, { x: 0.01, y: 0.01, z: 0.01, duration: 0.18 })
      .add(() => {
        home.remove(cap);
        const g = buildMonster(mon); g.position.set(0, 0.15, 1.9); g.scale.setScalar(0.01);
        home.add(g); s.monG = g;
        gsap.to(g.scale, { x: 0.75, y: 0.75, z: 0.75, duration: 0.8, ease: 'elastic.out(1, 0.5)' });
        idleAct(g, 'jump');
        gsap.to(circle.material, { opacity: 0.35, duration: 1.2 }); gsap.to(inner.material, { opacity: 0.3, duration: 1.2 });
        gsap.to(orbLight, { intensity: 1.6, duration: 1.2, onComplete: () => orbLight.color.set(0xfff0c0) });
        setTimeout(() => s.resolve(), 1300);
      });
  }
  const flash = new THREE.PointLight(0xffffff, 0, 12); home.add(flash);
  // 퍼져 나가는 빛 고리 (보석이 깨질 때 · 대결에서 부딪칠 때)
  function shock(pos, color, size = 5, scene = home) {
    const m = new THREE.Sprite(new THREE.SpriteMaterial({ map: ringTex(), color, transparent: true, opacity: 0.8, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending }));   // depthTest 끔: 바닥 판에 잘려 네모나게 보였음
    m.position.copy(pos); m.scale.setScalar(0.4); m.renderOrder = 7; scene.add(m);
    gsap.to(m.scale, { x: size, y: size, z: size, duration: 0.7, ease: 'power2.out' });
    gsap.to(m.material, { opacity: 0, duration: 0.7, ease: 'power1.in', onComplete: () => { scene.remove(m); m.material.dispose(); } });
  }
  // 하트 몇 개가 흔들리며 떠오름 (몽몽이를 눌렀을 때)
  function hearts(scene, pos, k = 1) {
    for (let i = 0; i < 4; i++) {
      const h = new THREE.Sprite(new THREE.SpriteMaterial({ map: heartTex(), transparent: true, depthWrite: false, depthTest: false }));
      h.position.set(pos.x + rnd(-0.5, 0.5) * k, pos.y + rnd(0, 0.3), pos.z + 0.2); h.scale.setScalar(0.01); h.renderOrder = 9; scene.add(h);
      const s0 = rnd(0.34, 0.52) * k, d = i * 0.09;
      gsap.to(h.scale, { x: s0, y: s0, duration: 0.25, delay: d, ease: 'back.out(3)' });
      gsap.to(h.position, { y: h.position.y + rnd(1.1, 1.7) * k, x: h.position.x + rnd(-0.4, 0.4), duration: 1.25, delay: d, ease: 'power1.out' });
      gsap.to(h.material, { opacity: 0, duration: 0.45, delay: d + 0.8, onComplete: () => { scene.remove(h); h.material.dispose(); } });
    }
  }
  function gachaEnd() {
    const s = gachaState; gachaState = null;
    if (s?.monG) { const g = s.monG; gsap.to(g.scale, { x: 0.01, y: 0.01, z: 0.01, duration: 0.3, onComplete: () => { home.remove(g); disposeGroup(g); } }); }
    if (s?.cap?.parent) home.remove(s.cap);
    addCapsule(Math.floor(Math.random() * 8), true);
    flyCam(camHome.pos, camHome.look, 0.9);
    mode = 'home'; showResidents(true);
  }

  // ---------- 진화 연출 ----------
  let evoState = null;
  // 🌟 진화: 마법진이 깔리고 빛 기둥이 솟음 → 반짝이가 빙글빙글 모여들며 옛 모습·새 모습이 번갈아 → 하얗게 번쩍 → 빛살을 등지고 새 모습
  function evolve(fromM, toM) {
    return new Promise(res => {
      mode = 'evolve'; showResidents(false);
      flyCam(new THREE.Vector3(0, 2.9, 8.2), new THREE.Vector3(0, 1.3, 1.2), 0.8);
      const P = new THREE.Vector3(0, 0.1, 2.1);
      const g = buildMonster(fromM), g2 = buildMonster(toM);
      for (const x of [g, g2]) { x.position.copy(P); x.scale.setScalar(0.01); home.add(x); }
      g2.visible = false;
      const col = RARITY[toM.r]?.color || '#ffffff';
      // 무대 장치: 발밑 마법진 · 빛 기둥 · 뒤 빛살 · 모여드는 반짝이
      const fxG = new THREE.Group(); fxG.position.copy(P); home.add(fxG);
      const add = (map, opt = {}) => new THREE.SpriteMaterial({ map, color: opt.color || col, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending });
      const ringM = new THREE.Mesh(new THREE.PlaneGeometry(3.1, 3.1), new THREE.MeshBasicMaterial({ map: magicCircleTex(), color: col, transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending }));
      ringM.rotation.x = -Math.PI / 2; ringM.position.y = -0.06; fxG.add(ringM);
      const pillar = new THREE.Sprite(add(pillarTex())); pillar.center.set(0.5, 0); pillar.scale.set(2.4, 0.2, 1); pillar.position.y = -0.05; fxG.add(pillar);
      const rays = new THREE.Sprite(add(raysTex())); rays.scale.setScalar(4.4); rays.position.set(0, 1.25, -0.5); fxG.add(rays);
      const orbs = []; for (let i = 0; i < 14; i++) { const o = new THREE.Sprite(add(sparkTex(), { color: i % 3 ? col : '#ffffff' })); o.userData = { a: (i / 14) * Math.PI * 2, r: 2.4, y: 0.2 + (i % 5) * 0.45, sp: 2.2 + (i % 3) * 0.5 }; o.scale.setScalar(0.4); fxG.add(o); orbs.push(o); }
      evoState = { g, g2, fxG, orbs, rays, ringM, k: 0 };
      const tl = gsap.timeline({ delay: 0.6 });
      tl.to(g.scale, { x: 0.7, y: 0.7, z: 0.7, duration: 0.5, ease: 'back.out(2)' })
        .to(ringM.material, { opacity: 0.8, duration: 0.5 }, '<')
        .to(pillar.material, { opacity: 0.75, duration: 0.6 }, '+=0.1')
        .to(pillar.scale, { y: 7, duration: 0.7, ease: 'power2.out' }, '<')
        .add(() => orbs.forEach((o, i) => gsap.to(o.material, { opacity: 0.95, duration: 0.3, delay: i * 0.03 })), '<')
        .to(evoState, { k: 1, duration: 2.5, ease: 'power2.in' }, '<')                       // 반짝이가 점점 빨리, 점점 안쪽으로
        .to(g.rotation, { y: Math.PI * 6, duration: 2.6, ease: 'power2.in' }, '<');
      // 옛 모습과 새 모습이 점점 빠르게 번갈아 보이기
      let t = 1.4, gap = 0.32;
      while (gap > 0.04) { tl.call(() => { g.visible = !g.visible; g2.visible = !g2.visible; g2.rotation.y = g.rotation.y; g2.scale.copy(g.scale); }, null, t); t += gap; gap *= 0.82; }
      tl.call(() => {
        g.visible = false; g2.visible = true; g2.rotation.y = 0;
        const C = new THREE.Vector3(P.x, 1.3, P.z);
        burst(home, C, col, 90, 6); burst(home, C, '#ffffff', 60, 4);
        shock(C, col, 6); setTimeout(() => shock(C, '#ffffff', 8.5), 130);
        flash.color.set(0xffffff); flash.position.set(0, 1.4, 2.8); gsap.fromTo(flash, { intensity: 35 }, { intensity: 0, duration: 1.2 });
        for (const o of orbs) gsap.to(o.material, { opacity: 0, duration: 0.25 });
        gsap.to(pillar.material, { opacity: 0, duration: 0.7 }); gsap.to(pillar.scale, { x: 5, duration: 0.7 });
        gsap.to(rays.material, { opacity: 0.42, duration: 0.5 });
        gsap.fromTo(g2.scale, { x: 0.5, y: 0.5, z: 0.5 }, { x: 0.78, y: 0.78, z: 0.78, duration: 0.9, ease: 'elastic.out(1, 0.45)' });
        idleAct(g2, 'jump');
        setTimeout(res, 1300);
      }, null, t + 0.1);
    });
  }
  function evolveEnd() {
    const s = evoState; evoState = null;
    if (s) for (const x of [s.g, s.g2]) gsap.to(x.scale, { x: 0.01, y: 0.01, z: 0.01, duration: 0.3, onComplete: () => { home.remove(x); disposeGroup(x); } });
    if (s?.fxG) { home.remove(s.fxG); s.fxG.traverse(o => o.material?.dispose?.()); }
    flyCam(camHome.pos, camHome.look, 0.9);
    mode = 'home'; showResidents(true);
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
        // 쓰다듬기: 폴짝 뛰고(꾹 눌렸다 늘어남) 하트가 떠오르고 잠깐 멈춰 서서 이쪽을 봄
        gsap.killTweensOf(rs.g.position); gsap.killTweensOf(rs.g.scale);
        gsap.to(rs.g.position, { y: 0.9, duration: 0.2, yoyo: true, repeat: 1, ease: 'power2.out' });
        gsap.timeline().to(rs.g.scale, { x: RES_SCALE * 1.12, y: RES_SCALE * 0.82, duration: 0.08 }).to(rs.g.scale, { x: RES_SCALE * 0.9, y: RES_SCALE * 1.14, duration: 0.14 }).to(rs.g.scale, { x: RES_SCALE, y: RES_SCALE, duration: 0.3, ease: 'elastic.out(1, 0.4)' });
        hearts(home, rs.g.position.clone().setY((rs.g.userData.height || 1.6) * RES_SCALE * 0.8), RES_SCALE);
        rs.wait = Math.max(rs.wait, 1.6);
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
    const bg = mode === 'village' ? 'village' : mode === 'battle' ? 'arena' : 'home';
    if (canvas.dataset.bg !== bg) canvas.dataset.bg = bg;
    if (mode === 'village') {
      village.update(dt, clock.elapsedTime); updateBursts(dt);
      renderer.render(village.scene, camera);
      return;
    }
    if (mode === 'battle') {
      for (const k of ['L', 'R']) if (fighters[k]) animateMonster(fighters[k], dt);
      updateBursts(dt);
      const T = clock.elapsedTime;
      for (const p of pads) { p.ring.rotation.z += dt * 0.5 * p.dir; p.glow.material.opacity = 0.42 + Math.sin(T * 2.2) * 0.14; const s = 1 + Math.sin(T * 2.2) * 0.04; p.edge.scale.setScalar(s); }
      // 세로 화면(폰)은 두 몽몽이가 화면 밖으로 나가지 않게 카메라를 뒤로 뺀다 (예전에는 양 끝이 잘렸음)
      const bz = Math.max(10.5, (FX + 1.9) / (Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)) * camera.aspect));
      camera.position.set(Math.sin(T * 0.2) * 1.5 * (10.5 / bz) + (Math.random() - 0.5) * kick.shake, 3.6 + (bz - 10.5) * 0.22 - kick.zoom * 0.5 + (Math.random() - 0.5) * kick.shake, bz - kick.zoom * 1.5);
      camera.lookAt(0, 1.25, 0);
      renderer.render(arena, camera);
      return;
    }
    if (world) {
      acc += dt;
      while (acc >= 1 / 60) { world.step(); acc -= 1 / 60; }
      for (const c of caps) {
        const t = c.body.translation(), q = c.body.rotation();
        // 혹시 돔 밖으로 빠져나간 캡슐은 다시 넣기
        if (Math.hypot(t.x - DOME.x, t.y - DOME.y, t.z - DOME.z) > DOME.r - CAP_R * 0.4) { c.body.setTranslation({ x: DOME.x + rnd(-0.3, 0.3), y: DOME.y - 0.3, z: DOME.z + rnd(-0.3, 0.3) }, true); c.body.setLinvel({ x: 0, y: 0, z: 0 }, true); }
        c.mesh.position.set(t.x, t.y, t.z); c.mesh.quaternion.set(q.x, q.y, q.z, q.w);
      }
    }
    topStar.rotation.y += dt * 1.5;
    topStar.position.y = DOME.y + DOME.r + 0.52 + Math.sin(clock.elapsedTime * 2) * 0.06;
    updSpark(clock.elapsedTime);
    circle.rotation.z += dt * 0.15;
    inner.material.rotation += dt * 0.3;
    if (gachaState?.cap?.parent && gachaState.halo) { gachaState.cap.rotation.y += dt * gachaState.spin; gachaState.halo.material.opacity = 0.7 + Math.sin(clock.elapsedTime * 5) * 0.25; if (gachaState.rays) gachaState.rays.material.rotation -= dt * 0.5; }
    for (const c of clouds.children) { c.position.x += c.userData.v * dt; if (c.position.x > 35) c.position.x = -35; }
    updDecor(dt, clock.elapsedTime); updBulbs(dt, clock.elapsedTime);
    if (evoState?.g) animateMonster(evoState.g, dt); if (evoState?.g2) animateMonster(evoState.g2, dt);
    if (evoState?.orbs) { const E = evoState, T = clock.elapsedTime;
      for (const o of E.orbs) { const u = o.userData; u.a += dt * u.sp * (1 + E.k * 4); const r = u.r * (1 - E.k * 0.8); o.position.set(Math.cos(u.a) * r, u.y + E.k * (1.2 - u.y) * 0.8, Math.sin(u.a) * r); o.material.rotation = T * 2; }
      E.rays.material.rotation += dt * 0.4; E.ringM.rotation.z += dt * (0.6 + E.k * 3); }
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
    gachaPull, gachaEnd, gachaSkip, openCapsule, evolve, evolveEnd, night: isNight(),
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

// 둥근 빛 그림
const radCache2 = new Map();
function radialTex(color) {
  if (radCache2.has(color)) return radCache2.get(color);
  const c = document.createElement('canvas'); c.width = c.height = 128;
  const g = c.getContext('2d'), gr = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  const n = new THREE.Color(color), rgb = `${Math.round(n.r * 255)},${Math.round(n.g * 255)},${Math.round(n.b * 255)}`;
  gr.addColorStop(0, `rgba(${rgb},0.9)`); gr.addColorStop(0.35, `rgba(${rgb},0.35)`); gr.addColorStop(1, `rgba(${rgb},0)`);
  g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; radCache2.set(color, t); return t;
}
// 유리 구슬 테두리: 남색 외곽선 + 왼쪽 위 하얀 반사
function glassRimTex() {
  const c = document.createElement('canvas'); c.width = c.height = 512;
  const g = c.getContext('2d');
  g.strokeStyle = 'rgba(27,31,59,0.85)'; g.lineWidth = 9; g.beginPath(); g.arc(256, 256, 236, 0, Math.PI * 2); g.stroke();
  g.strokeStyle = 'rgba(255,255,255,0.9)'; g.lineWidth = 16; g.lineCap = 'round';
  g.beginPath(); g.arc(256, 256, 196, Math.PI * 1.08, Math.PI * 1.42); g.stroke();
  g.fillStyle = 'rgba(255,255,255,0.85)'; g.beginPath(); g.ellipse(176, 130, 18, 11, -0.6, 0, Math.PI * 2); g.fill();
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
// 마법진 그림: 동그라미 두 겹 + 별 + 작은 점
function magicCircleTex() {
  const c = document.createElement('canvas'); c.width = c.height = 512;
  const g = c.getContext('2d'); g.translate(256, 256);
  g.strokeStyle = 'rgba(255,226,140,0.95)'; g.lineWidth = 7;
  g.beginPath(); g.arc(0, 0, 236, 0, Math.PI * 2); g.stroke();
  g.lineWidth = 4; g.beginPath(); g.arc(0, 0, 200, 0, Math.PI * 2); g.stroke();
  g.beginPath(); for (let i = 0; i <= 5; i++) { const a = -Math.PI / 2 + i * (Math.PI * 4 / 5); g.lineTo(Math.cos(a) * 196, Math.sin(a) * 196); } g.stroke();
  g.fillStyle = 'rgba(255,240,200,0.95)';
  for (let i = 0; i < 24; i++) { const a = (i / 24) * Math.PI * 2; g.beginPath(); g.arc(Math.cos(a) * 218, Math.sin(a) * 218, i % 3 ? 4 : 8, 0, Math.PI * 2); g.fill(); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
