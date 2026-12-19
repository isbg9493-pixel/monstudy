// 🧸 몽몽이 '부풀린 그림' 3D (시험판, 2026-12-10)
// ② 두께: 그림 테두리(투명 부분)를 따라 가운데가 볼록한 인형 모양 입체를 코드로 만든다
//    앞면 = 그림, 뒷면 = 같은 그림(뒤에서 보면 좌우가 뒤집혀 '반대쪽을 보는' 모습)
// ① 고무판 휘기: 꼭짓점 셰이더에서 부분마다 따로 움직임 — 다리(아래)·머리(위)·꼬리(오른쪽 가)·날개(양 끝)·몸통 물결
import * as THREE from 'three';

const GRID = 64;           // 판을 몇 칸으로 나눌지 (가로·세로)
const THICK = 0.26;        // 가장 두꺼운 곳의 반 두께 (판 높이 1 기준)
const cache = new Map();   // 그림마다 한 번만 만든 모양

/** 그림 → {geo, tex, aspect} (Promise) */
export function puffShape(url) {
  if (cache.has(url)) return cache.get(url);
  const p = new Promise((res, rej) => {
    const img = new Image(); img.crossOrigin = 'anonymous';
    img.onload = () => {
      const aspect = img.width / img.height;
      const W = GRID, H = GRID;
      // 1) 투명도 지도 (작게)
      const c = document.createElement('canvas'); c.width = W; c.height = H;
      const g = c.getContext('2d'); g.drawImage(img, 0, 0, W, H);
      const a = g.getImageData(0, 0, W, H).data;
      const inside = new Uint8Array(W * H);
      for (let i = 0; i < W * H; i++) inside[i] = a[i * 4 + 3] > 40 ? 1 : 0;
      // 2) 안쪽 거리(가장자리까지 몇 칸) — 두 번 훑는 거리 변환
      const INF = 1e9, d = new Float32Array(W * H);
      for (let i = 0; i < W * H; i++) d[i] = inside[i] ? INF : 0;
      const at = (x, y) => (x < 0 || y < 0 || x >= W || y >= H ? 0 : d[y * W + x]);
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x; if (!d[i]) continue; d[i] = Math.min(d[i], at(x - 1, y) + 1, at(x, y - 1) + 1, at(x - 1, y - 1) + 1.414, at(x + 1, y - 1) + 1.414); }
      for (let y = H - 1; y >= 0; y--) for (let x = W - 1; x >= 0; x--) { const i = y * W + x; if (!d[i]) continue; d[i] = Math.min(d[i], at(x + 1, y) + 1, at(x, y + 1) + 1, at(x + 1, y + 1) + 1.414, at(x - 1, y + 1) + 1.414); }
      let maxD = 1; for (let i = 0; i < W * H; i++) maxD = Math.max(maxD, d[i]);
      // 꼭짓점(격자점)의 두께 = 둘레 네 칸 평균 → 둥근 단면(원 모양 부풀림)
      const VX = W + 1, VY = H + 1;
      const hgt = new Float32Array(VX * VY), inV = new Uint8Array(VX * VY);
      for (let y = 0; y < VY; y++) for (let x = 0; x < VX; x++) {
        let s = 0, n = 0, any = 0;
        for (const [dx, dy] of [[-1, -1], [0, -1], [-1, 0], [0, 0]]) { const cx = x + dx, cy = y + dy; if (cx < 0 || cy < 0 || cx >= W || cy >= H) continue; s += d[cy * W + cx]; n++; any |= inside[cy * W + cx]; }
        const t = Math.min(1, (s / Math.max(1, n)) / (maxD * 0.85));
        hgt[y * VX + x] = Math.sqrt(1 - (1 - t) * (1 - t)) * THICK;
        inV[y * VX + x] = any;
      }
      // 3) 앞면·뒷면 꼭짓점 (판: 가로 -aspect/2~aspect/2, 세로 0~1)
      const pos = [], uv = [], idx = [];
      const add = (side) => {
        const base = pos.length / 3;
        for (let y = 0; y < VY; y++) for (let x = 0; x < VX; x++) {
          const u = x / W, v = 1 - y / H;
          pos.push((u - 0.5) * aspect, v, side * hgt[y * VX + x]); uv.push(u, v);
        }
        for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
          if (!inside[y * W + x] && !(x > 0 && inside[y * W + x - 1]) && !(y > 0 && inside[(y - 1) * W + x])) continue;   // 그림 둘레 한 칸까지만
          const i0 = base + y * VX + x, i1 = i0 + 1, i2 = i0 + VX, i3 = i2 + 1;
          if (side > 0) idx.push(i0, i2, i1, i1, i2, i3); else idx.push(i0, i1, i2, i1, i3, i2);
        }
      };
      add(1); add(-1);
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      geo.setIndex(idx); geo.computeVertexNormals();
      const tex = new THREE.Texture(img); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4; tex.needsUpdate = true;
      res({ geo, tex, aspect });
    };
    img.onerror = rej; img.src = url;
  });
  cache.set(url, p); return p;
}

// 걸음새 번호: 0 걷기 · 1 뒤뚱 · 2 깡총 · 3 기기 · 4 날기
export const GAIT_NO = { walk: 0, waddle: 1, hop: 2, crawl: 3, fly: 4 };

/** 고무판 휘기 재료: uTime(시간)·uMove(0~1 걷는 정도)·uGait */
export function puppetMaterial(tex) {
  // 2026-12-20 인형 느낌: 스스로 빛(emissive)을 조금 줄이고 → 왼쪽 위 빛으로 볼록한 명암 + 가장자리 테두리 빛(속성색)
  const mat = new THREE.MeshLambertMaterial({ map: tex, alphaTest: 0.45, side: THREE.FrontSide, emissive: 0xffffff, emissiveMap: tex, emissiveIntensity: 0.36 });
  const U = { uTime: { value: 0 }, uMove: { value: 0 }, uGait: { value: 0 }, uAspect: { value: 1 }, uRim: { value: new THREE.Color(0xfff1d6) }, uRimK: { value: 0.2 } };
  mat.userData.u = U;
  mat.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', `#include <common>
      uniform float uTime, uMove, uGait, uAspect;
      vec3 puppet(vec3 p, vec2 q) {          // q = (가로 -0.5~0.5, 세로 0~1)
        float t = uTime, m = uMove;
        float side = q.x < 0.0 ? -1.0 : 1.0;
        if (uGait < 0.5 || (uGait > 0.5 && uGait < 1.5)) {   // 걷기·뒤뚱: 아래 30% 다리가 좌우 번갈아 앞뒤로
          float sp = uGait < 0.5 ? 9.0 : 7.0;
          float leg = smoothstep(0.32, 0.0, q.y);
          float sw = sin(t * sp + (side > 0.0 ? 0.0 : 3.14159)) * m;
          p.x += sw * 0.09 * leg;
          p.y += max(0.0, sw) * 0.035 * leg;
          float head = smoothstep(0.55, 1.0, q.y);
          p.x += sin(t * sp * 0.5) * 0.03 * head * (0.4 + m);
          p.y += abs(sin(t * sp)) * 0.02 * m * (1.0 - leg);
        } else if (uGait < 2.5) {                             // 깡총: 몸 전체 늘였다 줄였다 + 귀(위쪽) 출렁
          float ear = smoothstep(0.7, 1.0, q.y);
          p.x += sin(t * 8.0) * 0.04 * ear * (0.3 + m);
        } else if (uGait < 3.5) {                             // 기기: 몸통에 물결
          p.y += sin(q.x * 9.0 - t * 6.0) * 0.035 * smoothstep(0.0, 0.5, q.y) * (0.3 + m);
          p.x += sin(t * 6.0 + q.y * 4.0) * 0.02 * m;
        } else {                                              // 날기: 양 끝(날개)을 위아래로 퍼덕
          float wing = smoothstep(0.16, 0.48, abs(q.x)) * smoothstep(0.2, 0.55, q.y);
          float fl = sin(t * (8.0 + m * 6.0));
          p.y += fl * 0.12 * wing;
          p.z += fl * 0.10 * wing * side;
        }
        // 꼬리(오른쪽 가장자리, 그림 대부분이 왼쪽을 봄): 살랑
        float tail = smoothstep(0.30, 0.48, q.x) * smoothstep(0.05, 0.25, q.y) * smoothstep(0.85, 0.5, q.y);
        p.y += sin(t * 5.0) * 0.035 * tail;
        p.z += sin(t * 5.0 + 1.0) * 0.06 * tail;
        // 숨쉬기
        p.y *= 1.0 + sin(t * 3.0) * 0.018 * (1.0 - m);
        return p;
      }`).replace('#include <begin_vertex>', `vec3 transformed = puppet(position, vec2(position.x / max(0.001, uAspect), position.y));`);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `#include <common>
      uniform vec3 uRim; uniform float uRimK;`).replace('#include <opaque_fragment>', `
      {
        vec3 Nv = normalize(normal), Vv = normalize(vViewPosition);
        float key = clamp(dot(Nv, normalize(vec3(-0.45, 0.65, 0.62))), 0.0, 1.0);   // 배경 그림과 같은 왼쪽 위 빛
        outgoingLight *= mix(0.8, 1.08, key);                                         // 볼록한 명암(가운데 밝고 가장자리 살짝 어둡게)
        float fr = pow(1.0 - clamp(abs(dot(Nv, Vv)), 0.0, 1.0), 3.0);
        outgoingLight += uRim * fr * uRimK;                                            // 테두리 빛
      }
      #include <opaque_fragment>`);
  };
  return mat;
}
