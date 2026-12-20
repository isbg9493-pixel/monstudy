// 몽몽이 3D — 2026-12-10 그림판 판: 그림판에서 자른 그림을 3D 공간에 '세운 판'(Sprite)으로 보여 준다
// 판은 늘 카메라를 보고, 숨쉬듯 통통·살랑거린다. 발밑에 둥근 그림자.
// 🧸 2026-12-10 새벽: 그림을 볼록하게 부풀린 입체(puppet.js puffShape) + 고무판 휘기(다리·머리·꼬리·날개가 따로 움직임)
//    모양이 만들어지기 전(그림 받는 중)이나 실패하면 예전처럼 세운 판(Sprite)을 보여 준다
//    돌아서기 = 몸을 반 바퀴 돌림(뒷면은 좌우가 뒤집힌 그림 → 반대쪽을 보는 모습)
// 움직임(2026-12-10 밤): 동물마다 걸음새가 다르다 — 걷기(뒤뚱 살짝) · 뒤뚱(펭귄·오리) · 깡총(토끼·개구리) · 기기(거북·도마뱀·물범) · 날기(새·박쥐·유령)
//   가는 쪽을 보고(그림을 종이처럼 뒤집어 돌아섬), 멈추면 두리번·폴짝 같은 쉬는 몸짓을 한다. → stepWalker()
// 단계: 2단계 = 속성색 빛 + 반짝이, 3단계 = 더 큰 빛 + 왕관, 레전드 = 금빛 후광 + 반짝이 + 왕관
// part()·toon() 은 섬·마을·꾸미기가 함께 쓰는 공용 도구라 그대로 둔다.
import * as THREE from 'three';
import { puffShape, puppetMaterial, GAIT_NO } from './puppet.js?v=20261220b';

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

/* ---------- 걸음새 ---------- */
const GAIT_RULES = [
  ['fly', /새|부엉이|올빼미|박쥐|독수리|앵무|제비|까마귀|백조|불사조|해파리|천마|용|나비|벌|잠자리|고래|유니콘/],
  ['crawl', /거북|물범|바다코끼리|도롱뇽|도마뱀|뱀|독사|전갈|두더지|나무늘보|달팽이|애벌레|악어|아르마딜로|문어|게|가재|지렁이|해마/],
  ['hop', /토끼|개구리|두꺼비|다람쥐|햄스터|햄찌|쥐|캥거루|산양|날다람쥐|주머니쥐/],
  ['waddle', /펭귄|오리|곰|판다|코알라|오소리|너구리|비버|고슴도치|양|수달/],
];
function gaitOf(m) {
  if (m.el === 'ghost') return 'fly';
  const n = m.name || '';
  for (const [g, re] of GAIT_RULES) if (re.test(n)) return g;
  return 'walk';
}
const GAIT_SPEED = { walk: 0.85, waddle: 0.6, hop: 1.05, crawl: 0.42, fly: 0.95 };

/* ---------- 몽몽이 한 마리 ---------- */
export function buildMonster(m) {
  const root = new THREE.Group();
  const holder = new THREE.Group(); holder.scale.setScalar(m.scale || 1); root.add(holder);
  const body = new THREE.Group(); holder.add(body);
  const st = m.stage == null ? 1 : m.stage, color = ELC[m.el] || '#ffffff';
  const gold = st === 0 || m.r === 6;   // 👑 레전드(각성·초월도)는 금빛
  // 발밑 그림자 (날거나 뛰면 작아짐)
  if (!shadowMat) shadowMat = new THREE.MeshBasicMaterial({ map: radial('#1b1f3b', 0.2, 0.55), transparent: true, depthWrite: false });
  const sh = new THREE.Mesh(SHADOW_GEO, shadowMat); sh.rotation.x = -Math.PI / 2; sh.position.y = 0.015; sh.scale.set(1.5, 1.1, 1); holder.add(sh);
  // 단계 빛 (그림 뒤)
  const fx = [];
  if (st !== 1) {
    const gl = new THREE.Sprite(new THREE.SpriteMaterial({ map: radial(gold ? '#ffe680' : color, 0.25, gold ? 0.95 : 0.7), transparent: true, depthWrite: false }));
    gl.center.set(0.5, 0.42); gl.scale.setScalar(st === 2 && !gold ? 1.9 : 2.4); gl.position.y = 0.02; gl.renderOrder = 1; body.add(gl);
    gl.userData.glow = true; fx.push(gl);
    const n = st === 2 && !gold ? 4 : gold && st === 3 ? 8 : 6;
    for (let i = 0; i < n; i++) {
      const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: radial(gold ? '#fff4b0' : '#ffffff', 0.15, 1), color: gold ? 0xffffff : new THREE.Color(color), transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
      sp.scale.setScalar(0.18); sp.userData = { orb: true, a: (i / n) * Math.PI * 2, r: 0.75, y0: 0.4 + (i % 3) * 0.35 }; sp.renderOrder = 3; body.add(sp); fx.push(sp);
    }
  }
  // 그림 판
  const tex = texOf(m.img || 'assets/mons/star4.webp');
  const mat = new THREE.SpriteMaterial({ map: tex, transparent: true, alphaTest: 0.08, depthWrite: true });
  const spr = new THREE.Sprite(mat); spr.center.set(0.5, 0.02); spr.renderOrder = 2;
  spr.scale.set(H, H, 1);
  const u = { mon: m, body, sprite: spr, shadow: sh, fx, t: Math.random() * 10, height: H * (m.scale || 1) + 0.2, headY: H * 0.7 * (m.scale || 1), headR: 0.5,
    gait: gaitOf(m), sw: H, sh: H, face: 1, faceT: 1, ph: Math.random() * 6, act: null, actT: 0 };
  u.speed = GAIT_SPEED[u.gait];
  whenReady(tex, () => { const a = tex.image.width / tex.image.height; u.sw = H * Math.min(1.25, a); u.sh = u.sw / a; spr.scale.set(u.sw * u.face, u.sh, 1); root.userData.height = u.sh * (m.scale || 1) + 0.2; if (u.crown) u.crown.position.y = u.sh + 0.12; });
  const turn = new THREE.Group(); body.add(turn); turn.add(spr);
  u.turn = turn; u.rotY = 0;
  // 부풀린 입체로 바꾸기 (그림이 오면)
  puffShape(m.img || 'assets/mons/star4.webp').then(({ geo, tex: t2, aspect }) => {
    if (u.dead) return;
    const pm = puppetMaterial(t2); pm.userData.u.uGait.value = GAIT_NO[u.gait] ?? 0; pm.userData.u.uAspect.value = aspect;
    // 테두리 빛: 1단계는 따뜻한 흰빛, 진화(2·3단계)는 속성색으로 더 진하게, 레전드는 금빛
    pm.userData.u.uRim.value.set(gold ? '#ffe27a' : st === 1 ? '#fff1d6' : color); pm.userData.u.uRimK.value = gold ? 0.7 : st === 1 ? 0.2 : st === 2 ? 0.5 : 0.65;
    const mesh = new THREE.Mesh(geo, pm); mesh.renderOrder = 2;
    const sw = H * Math.min(1.25, aspect), shh = sw / aspect;   // 판과 같은 크기 (세로 1 → shh)
    mesh.scale.setScalar(shh);
    turn.remove(spr); spr.material.dispose(); turn.add(mesh);
    u.sprite = null; u.puff = mesh; u.pu = pm.userData.u; u.sw = sw; u.sh = shh;
    root.userData.height = shh * (m.scale || 1) + 0.2; if (u.crown) u.crown.position.y = shh + 0.12;
  }).catch(() => { /* 그림판 판 그대로 */ });
  // 3단계·레전드 왕관
  if (st === 3 || gold) {
    const cr = new THREE.Sprite(new THREE.SpriteMaterial({ map: emojiTex('👑'), transparent: true, depthWrite: false }));
    cr.scale.setScalar(0.48); cr.position.set(0, H + 0.12, 0.01); cr.renderOrder = 4; body.add(cr); u.crown = cr;
  }
  root.userData = u;
  return root;
}

/** 바라보는 쪽: dirX > 0 이면 화면 오른쪽. 그림은 대부분 왼쪽(정면에서 살짝 왼쪽)을 보고 있어서 오른쪽으로 갈 때 뒤집는다 */
export function setFace(g, dirX) { const u = g.userData; if (u && Math.abs(dirX) > 1e-3) u.faceT = dirX > 0 ? -1 : 1; }
/** 쉬는 몸짓 한 번: 'look'(두리번) · 'jump'(폴짝) · 'spin'(빙그르) */
export function idleAct(g, kind) { const u = g.userData; if (!u || u.act) return; u.act = kind; u.actT = 0; }

/**
 * 한 프레임 움직임. move = 지금 가는 빠르기(0 이면 서 있음)
 * body 의 위치·크기·기울기만 바꾸므로 g.position(땅 위 자리)은 부르는 쪽이 정한다.
 */
export function animateMonster(g, dt, move = 0) {
  const u = g.userData; if (!u?.body) return;
  u.t += dt;
  const B = u.body, S = u.sprite;
  // 돌아서기: 입체는 몸을 반 바퀴 돌리고(앞 = 왼쪽을 봄, 뒤 = 오른쪽을 봄), 판은 종이처럼 뒤집는다
  u.face += (u.faceT - u.face) * Math.min(1, dt * 9);
  if (Math.abs(u.face) < 0.06) u.face = 0.06 * Math.sign(u.faceT);
  const wantY = u.faceT > 0 ? 0 : Math.PI;
  u.rotY += (wantY - u.rotY) * Math.min(1, dt * 7);
  let y = 0, sx = 1, sy = 1, rot = 0;
  const moving = move > 0.01;
  switch (u.gait) {
    case 'fly': {
      y = 0.5 + Math.sin(u.t * 2.3) * 0.14;
      const flap = Math.sin(u.t * (moving ? 13 : 7));
      sy = 1 + flap * 0.035; sx = 1 - flap * 0.02;
      rot = moving ? u.faceT * -0.1 : Math.sin(u.t * 1.2) * 0.05;
      break;
    }
    case 'hop': {
      if (moving) {
        u.ph += dt * 4.4 * (move / u.speed);
        const p = (u.ph / (Math.PI * 2)) % 1;
        if (p < 0.68) { const q = p / 0.68; y = Math.sin(q * Math.PI) * 0.48; sy = 1.08; sx = 0.94; }
        else { const q = (p - 0.68) / 0.32; const k = Math.sin(q * Math.PI); sy = 1 - k * 0.2; sx = 1 + k * 0.14; }
        rot = u.faceT * -0.06;
      } else { const s = Math.sin(u.t * 3) * 0.03; sy = 1 + s; sx = 1 - s * 0.6; }
      break;
    }
    case 'crawl': {
      if (moving) {
        u.ph += dt * 6.5 * (move / u.speed);
        const k = Math.sin(u.ph);
        sx = 1 + k * 0.11; sy = 1 - k * 0.09; rot = Math.sin(u.ph * 0.5) * 0.035;
      } else { const s = Math.sin(u.t * 2) * 0.025; sy = 1 + s; sx = 1 - s * 0.5; }
      break;
    }
    case 'waddle': {
      if (moving) {
        u.ph += dt * 7.5 * (move / u.speed);
        rot = Math.sin(u.ph) * 0.17; y = Math.abs(Math.sin(u.ph)) * 0.06;
        const k = Math.abs(Math.cos(u.ph)); sy = 1 - k * 0.04; sx = 1 + k * 0.03;
      } else { const s = Math.sin(u.t * 3) * 0.03; sy = 1 + s; sx = 1 - s * 0.6; rot = Math.sin(u.t * 1.4) * 0.03; }
      break;
    }
    default: { // walk
      if (moving) {
        u.ph += dt * 9 * (move / u.speed);
        y = Math.abs(Math.sin(u.ph)) * 0.11; rot = Math.sin(u.ph) * 0.075 + u.faceT * -0.04;
        const k = 1 - Math.abs(Math.sin(u.ph)); sy = 1 - k * 0.06; sx = 1 + k * 0.04;
      } else { const s = Math.sin(u.t * 3) * 0.032; sy = 1 + s; sx = 1 - s * 0.6; rot = Math.sin(u.t * 1.4) * 0.03; }
    }
  }
  // 쉬는 몸짓
  if (u.act) {
    u.actT += dt;
    if (u.act === 'jump') { const q = u.actT / 0.55; if (q >= 1) u.act = null; else { y += Math.sin(q * Math.PI) * 0.55; sy *= q < 0.15 || q > 0.85 ? 0.88 : 1.07; } }
    else if (u.act === 'look') { if (u.actT > 1.6) u.act = null; else if (u.actT > 0.5 && u.actT - dt <= 0.5) u.faceT *= -1; else if (u.actT > 1.1 && u.actT - dt <= 1.1) u.faceT *= -1; }
    else if (u.act === 'spin') { const q = u.actT / 0.8; if (q >= 1) { u.act = null; u.spinY = 0; } else { u.face = Math.cos(q * Math.PI * 2) * u.faceT; u.spinY = q * Math.PI * 2; y += Math.sin(q * Math.PI) * 0.25; } }
  }
  B.position.y = y;
  B.scale.set(sx, sy, 1);
  if (u.puff) {   // 입체: 기울기는 몸 전체(발밑 기준), 돌기는 turn, 부분 움직임은 셰이더
    B.rotation.z = rot; B.rotation.x = u.lean || 0; u.turn.rotation.y = u.rotY + (u.spinY || 0) + Math.sin(u.t * 0.7) * 0.1;
    u.pu.uTime.value = u.t; u.pu.uMove.value += ((moving ? 1 : 0) - u.pu.uMove.value) * Math.min(1, dt * 5);
  } else if (S) { S.scale.x = u.sw * u.face; S.material.rotation = rot; }
  if (u.crown) { u.crown.position.x = Math.sin(rot) * u.sh * 0.9; }
  const shk = Math.max(0.45, 1 - y * 0.7); u.shadow.scale.set(1.5 * shk, 1.1 * shk, 1); u.shadow.material.opacity = 1;
  for (const e of u.fx || []) {
    const d = e.userData;
    if (d.glow) { e.material.opacity = 0.75 + Math.sin(u.t * 2.2) * 0.2; continue; }
    if (d.orb) { const a = d.a + u.t * 1.1; e.position.set(Math.cos(a) * d.r, d.y0 + Math.sin(u.t * 2 + d.a) * 0.15, Math.sin(a) * d.r * 0.6); e.material.opacity = 0.6 + Math.sin(u.t * 5 + d.a * 3) * 0.4; }
  }
}

/**
 * 돌아다니는 몽몽이 한 프레임 — 섬·마을이 함께 씀
 * w = { g, tgt:{x,z}, wait } · spot() = 새 목적지 · y0 = 땅 높이 · k = 빠르기 배율
 */
export function stepWalker(w, dt, spot, y0 = 0, k = 1) {
  const g = w.g, u = g.userData;
  if (w.wait > 0) {
    w.wait -= dt;
    // 쉬는 동안 가끔 두리번·폴짝·빙그르
    if (!u.act && Math.random() < dt * 0.35) idleAct(g, ['look', 'look', 'jump', 'spin'][Math.floor(Math.random() * 4)]);
    animateMonster(g, dt, 0); g.position.y = y0; return;
  }
  const dx = w.tgt.x - g.position.x, dz = w.tgt.z - g.position.z, d = Math.hypot(dx, dz);
  if (d < 0.15) { w.tgt = spot(); w.wait = 1.2 + Math.random() * 3.2; animateMonster(g, dt, 0); return; }
  if (u.act === 'look' || u.act === 'spin') { animateMonster(g, dt, 0); return; } // 몸짓 끝나고 출발
  const v = u.speed * k, st = Math.min(d, v * dt);
  g.position.x += (dx / d) * st; g.position.z += (dz / d) * st; g.position.y = y0;
  if (Math.abs(dx) > 0.05) setFace(g, dx);
  animateMonster(g, dt, u.speed);
}

export function disposeGroup(g) {
  if (g.userData) g.userData.dead = true;   // 아직 오지 않은 입체 모양은 붙이지 않음
  g.traverse(o => { if ((o.isSprite || o.isMesh) && o.material && o.material !== shadowMat && !o.material.map?.userData?.shared && o.material.dispose) { if (o.isMesh && !o.material.userData?.u) return; o.material.dispose(); } });   // 모양(geometry)은 그림마다 함께 쓰므로 두고, 몸마다 만든 재료만 정리
}

// 카드 그림: 이제 그림판 그림 그대로 (app.js 는 m.img 를 바로 씀 — 예전 이름 호환용)
export function monsterThumb(m) { return m.img || ''; }
