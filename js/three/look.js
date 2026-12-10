// 🎨 3D 공통 룩 (2026-12-10 밤) — 배경 그림과 어울리게: 같은 방향의 따뜻한 빛, 주변 반사(환경맵), 재질, 접지 그림자, 반짝이
// 후처리(빛 번짐 패스)는 쓰지 않는다 — 캔버스가 투명(그림 배경 위)이고 옛 아이패드에서 느려져서, 빛 번짐은 더하기 섞기 판(sprite)으로 흉내 낸다.
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';

/** 주변 반사용 환경맵 — 금속·유리·보석이 '무언가를 비추는' 것처럼 보이게. 한 번만 만든다(실패하면 null: 재질은 그대로 보이되 덜 반짝임) */
let envTex = null, envTried = false;
export function makeEnv(renderer) {
  if (envTried) return envTex;
  envTried = true;
  try {
    const pm = new THREE.PMREMGenerator(renderer);
    envTex = pm.fromScene(new RoomEnvironment(), 0.04).texture;
    pm.dispose();
  } catch (e) { console.warn('[look] 환경맵 없이 진행', e); envTex = null; }
  return envTex;
}

/** 장면 조명: 배경 그림처럼 왼쪽 위에서 오는 따뜻한 햇빛 + 풀빛이 도는 아랫빛 + 뒤에서 감싸는 푸른 테두리 빛 */
export function lightScene(scene, { night = false, shadow = 11, env = null } = {}) {
  const hemi = new THREE.HemisphereLight(0xf2f8ff, 0xa9cf8e, night ? 1.0 : 1.05);
  const sun = new THREE.DirectionalLight(night ? 0xffe9d0 : 0xfff0d6, night ? 1.75 : 2.05);
  sun.position.set(-6.5, 13, 8); sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03; sun.shadow.radius = 5;
  Object.assign(sun.shadow.camera, { left: -shadow, right: shadow, top: shadow, bottom: -shadow, near: 1, far: 45 });
  const rim = new THREE.DirectionalLight(0xbfdcff, 0.75); rim.position.set(7, 6, -9);
  scene.add(hemi, sun, rim);
  if (env) { scene.environment = env; scene.environmentIntensity = night ? 0.75 : 0.95; }
  return { hemi, sun, rim };
}

// ---------- 그림(캔버스) ----------
const canvasTex = (w, h, draw, srgb = true) => {
  const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h);
  const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; return t;
};
let _wood = null;
/** 나뭇결: 따뜻한 갈색 바탕에 흐르는 결 줄 */
export function woodTex() {
  if (_wood) return _wood;
  _wood = canvasTex(256, 256, (g, w, h) => {
    g.fillStyle = '#b9824f'; g.fillRect(0, 0, w, h);
    for (let i = 0; i < 46; i++) {
      const y = Math.random() * h, a = 0.06 + Math.random() * 0.12;
      g.strokeStyle = Math.random() < 0.5 ? `rgba(120,74,38,${a})` : `rgba(232,186,132,${a})`; g.lineWidth = 1 + Math.random() * 4;
      g.beginPath(); g.moveTo(0, y); for (let x = 0; x <= w; x += 32) g.lineTo(x, y + Math.sin(x * 0.03 + i) * 5); g.stroke();
    }
  });
  _wood.wrapS = _wood.wrapT = THREE.RepeatWrapping; _wood.repeat.set(3, 1);
  return _wood;
}
let _blob = null;
/** 부드러운 접지 그림자(둥글게 번진 어둠) */
export function blobTex() {
  return _blob || (_blob = canvasTex(128, 128, (g) => {
    const gr = g.createRadialGradient(64, 64, 6, 64, 64, 64);
    gr.addColorStop(0, 'rgba(20,26,56,0.9)'); gr.addColorStop(0.62, 'rgba(20,26,56,0.62)'); gr.addColorStop(0.85, 'rgba(20,26,56,0.2)'); gr.addColorStop(1, 'rgba(20,26,56,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 128, 128);
  }));
}
/** 바닥에 까는 접지 그림자 판 */
export function blobShadow(w, d, opacity = 0.5) {
  const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshBasicMaterial({ map: blobTex(), transparent: true, opacity, depthWrite: false }));
  m.rotation.x = -Math.PI / 2; m.renderOrder = -1;
  return m;
}
let _star = null;
/** 네 갈래 반짝이 별 */
export function sparkTex() {
  return _star || (_star = canvasTex(128, 128, (g) => {
    g.translate(64, 64);
    const gr = g.createRadialGradient(0, 0, 0, 0, 0, 30); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.beginPath(); g.arc(0, 0, 30, 0, Math.PI * 2); g.fill();
    g.fillStyle = 'rgba(255,255,255,0.95)';
    for (let k = 0; k < 2; k++) { g.rotate(Math.PI / 2 * k); g.beginPath(); g.moveTo(-62, 0); g.quadraticCurveTo(0, -5, 62, 0); g.quadraticCurveTo(0, 5, -62, 0); g.fill(); }
  }));
}
let _rays = null;
/** 뒤에서 퍼지는 빛살 (성급 높은 보석 뒤) */
export function raysTex() {
  return _rays || (_rays = canvasTex(512, 512, (g) => {
    g.translate(256, 256);
    for (let i = 0; i < 18; i++) {
      const a = (i / 18) * Math.PI * 2, wd = (i % 2 ? 0.05 : 0.09), len = i % 2 ? 190 : 250;
      const gr = g.createLinearGradient(0, 0, Math.cos(a) * len, Math.sin(a) * len); gr.addColorStop(0, 'rgba(255,255,255,0.85)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
      g.fillStyle = gr; g.beginPath(); g.moveTo(0, 0); g.lineTo(Math.cos(a - wd) * len, Math.sin(a - wd) * len); g.lineTo(Math.cos(a + wd) * len, Math.sin(a + wd) * len); g.closePath(); g.fill();
    }
    const c = g.createRadialGradient(0, 0, 0, 0, 0, 120); c.addColorStop(0, 'rgba(255,255,255,0.9)'); c.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = c; g.beginPath(); g.arc(0, 0, 120, 0, Math.PI * 2); g.fill();
  }));
}
let _pillar = null;
/** 빛 기둥: 아래가 밝고 위·양옆으로 사라짐 (진화) */
export function pillarTex() {
  return _pillar || (_pillar = canvasTex(128, 256, (g, w, h) => {
    const v = g.createLinearGradient(0, h, 0, 0); v.addColorStop(0, 'rgba(255,255,255,0.95)'); v.addColorStop(0.6, 'rgba(255,255,255,0.4)'); v.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = v; g.fillRect(0, 0, w, h);
    g.globalCompositeOperation = 'destination-in';
    const x = g.createLinearGradient(0, 0, w, 0); x.addColorStop(0, 'rgba(0,0,0,0)'); x.addColorStop(0.5, 'rgba(0,0,0,1)'); x.addColorStop(1, 'rgba(0,0,0,0)');
    g.fillStyle = x; g.fillRect(0, 0, w, h);
  }));
}
let _heart = null;
/** 하트 (몽몽이를 쓰다듬으면 떠오름) */
export function heartTex() {
  return _heart || (_heart = canvasTex(96, 96, (g) => {
    g.translate(48, 50); g.fillStyle = '#ff6b9a'; g.strokeStyle = '#ffffff'; g.lineWidth = 6; g.lineJoin = 'round';
    g.beginPath(); g.moveTo(0, 30); g.bezierCurveTo(-44, 0, -30, -38, 0, -14); g.bezierCurveTo(30, -38, 44, 0, 0, 30); g.closePath(); g.stroke(); g.fill();
    g.fillStyle = 'rgba(255,255,255,0.75)'; g.beginPath(); g.ellipse(-14, -12, 6, 4, -0.6, 0, Math.PI * 2); g.fill();
  }));
}
let _ring = null;
/** 퍼져 나가는 고리(보석이 깨질 때) */
export function ringTex() {
  return _ring || (_ring = canvasTex(256, 256, (g) => {
    const gr = g.createRadialGradient(128, 128, 84, 128, 128, 126);
    gr.addColorStop(0, 'rgba(255,255,255,0)'); gr.addColorStop(0.55, 'rgba(255,255,255,0.95)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
  }));
}

// ---------- 재질 ----------
const cache = new Map();
const once = (k, f) => { if (!cache.has(k)) cache.set(k, f()); return cache.get(k); };
/** 금: 주변을 비추는 따뜻한 금속 */
export const gold = (c = '#f5b62e') => once('gold' + c, () => new THREE.MeshStandardMaterial({ color: c, metalness: 0.9, roughness: 0.26, emissive: new THREE.Color(c).multiplyScalar(0.06), envMapIntensity: 1.1 }));
/** 나무: 결이 있고 살짝 윤이 남 */
export const wood = (c = '#8f6240') => once('wood' + c, () => new THREE.MeshStandardMaterial({ color: c, map: woodTex(), metalness: 0, roughness: 0.7, envMapIntensity: 0.25 }));   // 색을 어둡게 곱함 — 톤 매핑이 없어서 밝은 색은 하얗게 날아감
/** 도자기: 매끈하게 코팅된 크림색 */
export const porcelain = (c = '#cdb893') => once('porc' + c, () => new THREE.MeshPhysicalMaterial({ color: c, metalness: 0, roughness: 0.4, clearcoat: 0.8, clearcoatRoughness: 0.15, envMapIntensity: 0.4 }));
/** 진주·사탕 구슬: 반질반질 */
export const pearl = (c = '#ff8aa8') => once('pearl' + c, () => new THREE.MeshPhysicalMaterial({ color: c, metalness: 0.05, roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.05, emissive: new THREE.Color(c).multiplyScalar(0.05), envMapIntensity: 0.7 }));
/** 보석: 각진 면마다 주변을 비추고 속에서 은은히 빛남. round = 동그란 구슬 */
export const gem = (c, round = false) => once('gem' + c + round, () => {
  const col = new THREE.Color(c);
  // 바탕색을 조금 어둡게 곱해 두고(빛을 받으면 제 색이 됨) 반사·속빛으로 반짝임을 낸다 — 밝게 두면 하얗게 날아가 파스텔이 됨
  return new THREE.MeshPhysicalMaterial({ color: col.clone().multiplyScalar(0.5), metalness: 0.0, roughness: round ? 0.12 : 0.06, clearcoat: 1, clearcoatRoughness: 0.04, flatShading: !round,
    emissive: col.clone().multiplyScalar(round ? 0.14 : 0.18), envMapIntensity: round ? 0.8 : 1.0, specularIntensity: 1, ior: 1.9 });
});
/** 유리 몸통: 거의 투명 + 주변 반사만 살짝 */
export const glassBody = () => once('glassBody', () => new THREE.MeshPhysicalMaterial({ color: 0xe8f7ff, metalness: 0, roughness: 0.02, transparent: true, opacity: 0.16, clearcoat: 1, clearcoatRoughness: 0,
  envMapIntensity: 1.6, depthWrite: false, side: THREE.FrontSide }));
/** 유리 가장자리: 보는 각도가 비스듬할수록 하얗게 (프레넬) — 구슬 둘레가 또렷하고 가운데는 맑게 */
export const glassEdge = () => once('glassEdge', () => new THREE.ShaderMaterial({
  transparent: true, depthWrite: false, side: THREE.FrontSide,
  uniforms: { tint: { value: new THREE.Color(0xdff3ff) }, power: { value: 2.6 }, gain: { value: 0.95 } },
  vertexShader: 'varying vec3 vN; varying vec3 vV; void main(){ vec4 mv = modelViewMatrix * vec4(position,1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }',
  fragmentShader: 'uniform vec3 tint; uniform float power; uniform float gain; varying vec3 vN; varying vec3 vV; void main(){ float f = pow(1.0 - clamp(dot(normalize(vN), normalize(vV)), 0.0, 1.0), power); gl_FragColor = vec4(mix(tint, vec3(1.0), f), f * gain); }',
}));

/** 반짝이 무리: 정해진 자리들에서 번갈아 깜빡이는 별 판. update(t) 를 돌려준다 */
export function sparkles(parent, spots, { size = 0.5, color = 0xffffff } = {}) {
  const list = spots.map(([x, y, z], i) => {
    const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: sparkTex(), color, transparent: true, opacity: 0, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending }));
    s.position.set(x, y, z); s.userData = { ph: i * 1.7 + Math.random() * 3, sp: 0.7 + Math.random() * 0.8, size: size * (0.7 + Math.random() * 0.6) }; s.renderOrder = 8;
    parent.add(s); return s;
  });
  return (t) => {
    for (const s of list) {
      const k = Math.max(0, Math.sin(t * s.userData.sp + s.userData.ph)); const v = k * k * k;   // 가끔만 번쩍
      s.material.opacity = v; s.scale.setScalar(s.userData.size * (0.4 + v)); s.material.rotation = t * 0.4 + s.userData.ph;
    }
  };
}
