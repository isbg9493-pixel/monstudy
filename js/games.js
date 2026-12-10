// 미니게임 5종 — 별사탕 받기 · 짝 맞추기 · 몽몽 잡기 · 🪜 하늘 계단(끝없이 오르기) · 🫧 몽몽 합치기(같은 몽몽이를 합쳐 키우기)
// play(kind, area, ctx, hud) → Promise<결과>. ctx: { mons:[몽몽이], thumb(m), sfx(name), young }
//   hud: { time(글), score(숫자) } — 계단은 남은 힘(%), 합치기는 가장 큰 몽몽이 단계를 time 칸에 보여 준다
// 모든 놀이는 시작 전에 3·2·1 세기, 점수가 오를 때 '+n' 글자와 반짝이 효과
import { RULES } from './levels.js?v=20261211b';
import { MON } from './mons.js?v=20261211b';

export const GAMES = [
  { key: 'stairs', name: '하늘 계단', icon: '🪜', desc: '다음 계단이 있는 쪽(왼쪽·오른쪽)을 눌러 끝없이 올라가요! 힘 막대가 다 닳기 전에 빨리빨리', time: '∞', isNew: true },
  { key: 'merge', name: '몽몽 합치기', icon: '🫧', desc: '같은 몽몽이끼리 부딪치면 더 큰 몽몽이로! 상자 위 선을 넘지 않게 떨어뜨려요', time: '∞', isNew: true },
  { key: 'catch', name: '별사탕 받기', icon: '🧺', desc: '떨어지는 별사탕을 받아요! 돌은 피하기', time: 30 },
  { key: 'memory', name: '짝 맞추기', icon: '🃏', desc: '같은 몽몽이 카드 두 장을 찾아요', time: 60 },
  { key: 'whack', name: '몽몽 잡기', icon: '🔨', desc: '쏙 나온 몽몽이를 톡! 폭탄은 조심', time: 30 },
];

// 점수 → 별사탕 (한 판 최대 GAME_MAX)
export function rewardFor(kind, r) {
  let n = 0;
  if (kind === 'catch') n = Math.floor(r.score / 4);
  if (kind === 'memory') n = r.pairs + (r.cleared && r.timeLeft >= 20 ? 2 : 0);
  if (kind === 'whack') n = Math.floor(r.score / 3);
  if (kind === 'stairs') n = Math.floor(r.score / 12);
  if (kind === 'merge') n = Math.floor(r.score / 40);
  return Math.max(0, Math.min(RULES.GAME_MAX, n));
}
/** 최고 기록으로 비교할 숫자 (짝 맞추기는 남은 시간까지 반영) */
export function recordOf(kind, r) {
  if (kind === 'memory') return r.pairs * 100 + (r.cleared ? Math.round(r.timeLeft) : 0);
  return r.score || 0;
}

let stopCur = null;
export function stopGame() { stopCur?.(); stopCur = null; }

export async function play(kind, area, ctx, hud) {
  stopGame();
  area.innerHTML = '';
  area.dataset.game = kind;   // 놀이마다 배경 그림 (css .gp-area[data-game])
  const go = await countdown(area, ctx);
  if (!go) return { score: 0, pairs: 0, aborted: true };
  if (kind === 'catch') return playCatch(area, ctx, hud);
  if (kind === 'memory') return playMemory(area, ctx, hud);
  if (kind === 'stairs') return playStairs(area, ctx, hud);
  if (kind === 'merge') return playMerge(area, ctx, hud);
  return playWhack(area, ctx, hud);
}

/* ---------- 공용: 3·2·1, 떠오르는 글자, 반짝이 ---------- */
function countdown(area, ctx) {
  return new Promise(res => {
    const el = document.createElement('div'); el.className = 'gm-count'; area.appendChild(el);
    let n = 3, alive = true;
    stopCur = () => { alive = false; el.remove(); res(false); };
    const step = () => {
      if (!alive) return;
      if (n === 0) { el.textContent = '시작!'; el.classList.remove('beat'); void el.offsetWidth; el.classList.add('beat'); ctx.sfx('ok'); setTimeout(() => { el.remove(); if (alive) res(true); }, 450); return; }
      el.textContent = n; el.classList.remove('beat'); void el.offsetWidth; el.classList.add('beat'); ctx.sfx('tap'); n--;
      setTimeout(step, 600);
    };
    step();
  });
}
/** 캔버스 위 효과(떠오르는 글자·반짝이) 묶음 */
function fxLayer() {
  const list = [];
  return {
    text(x, y, t, color = '#fff') { list.push({ k: 't', x, y, t, color, life: 0.9, max: 0.9 }); },
    burst(x, y, color, n = 10, sp = 220) {
      for (let i = 0; i < n; i++) { const a = Math.random() * Math.PI * 2, v = sp * (0.4 + Math.random() * 0.6); list.push({ k: 'p', x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 80, color, r: 3 + Math.random() * 4, life: 0.6 + Math.random() * 0.3, max: 0.9 }); }
    },
    draw(g, dt) {
      for (let i = list.length - 1; i >= 0; i--) {
        const p = list[i]; p.life -= dt; if (p.life <= 0) { list.splice(i, 1); continue; }
        const a = Math.min(1, p.life / p.max * 1.6);
        g.save(); g.globalAlpha = a;
        if (p.k === 't') {
          p.y -= 60 * dt;
          g.font = '700 26px Jua, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
          g.lineWidth = 5; g.strokeStyle = '#1b1f3b'; g.strokeText(p.t, p.x, p.y); g.fillStyle = p.color; g.fillText(p.t, p.x, p.y);
        } else {
          p.vy += 500 * dt; p.x += p.vx * dt; p.y += p.vy * dt;
          g.fillStyle = p.color; g.beginPath(); g.arc(p.x, p.y, p.r * a, 0, Math.PI * 2); g.fill();
        }
        g.restore();
      }
    },
  };
}
/** 영역에 꽉 차는 캔버스 (화면 크기가 바뀌면 다시 맞춤) */
function makeCanvas(area) {
  const cv = document.createElement('canvas'); cv.className = 'game-canvas'; area.appendChild(cv);
  const g = cv.getContext('2d');
  const s = { cv, g, W: 0, H: 0 };
  s.fit = () => {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    s.W = area.clientWidth; s.H = area.clientHeight;
    cv.width = s.W * dpr; cv.height = s.H * dpr; cv.style.width = s.W + 'px'; cv.style.height = s.H + 'px';
    g.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  s.fit();
  const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => s.fit()) : null;
  ro?.observe(area);
  s.dispose = () => ro?.disconnect();
  return s;
}
const loadImg = src => { const i = new Image(); if (src) i.src = src; return i; };
// 🖼️ 배경 그림(2026-12-10 밤): 단색 그러데이션 대신 섬·교실 그림을 깔고 옅은 막을 씌워 놀이 물체가 잘 보이게. 못 불러오면 예전 그러데이션
const BG = {};
const bgImg = name => BG[name] || (BG[name] = loadImg(`assets/bg/${name}-s.webp`));
/** 그림을 화면에 꽉 차게(cover) 그리고 veil 색 막을 씌움. 그림이 아직 없으면 false */
function paintBg(g, img, W, H, veil, anchorY = 0.5) {
  if (!(img && img.complete && img.naturalWidth)) return false;
  const sc = Math.max(W / img.naturalWidth, H / img.naturalHeight), w = img.naturalWidth * sc, h = img.naturalHeight * sc;
  g.drawImage(img, (W - w) / 2, (H - h) * anchorY, w, h);
  if (veil) { g.fillStyle = veil; g.fillRect(0, 0, W, H); }
  return true;
}
function roundRect(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
/** 몽몽이 얼굴을 동그랗게 (테두리 색 = 속성) */
function drawFace(g, img, x, y, r, ring = '#ffffff', rot = 0) {
  g.save(); g.translate(x, y); g.rotate(rot);
  g.beginPath(); g.arc(0, 0, r, 0, Math.PI * 2); g.fillStyle = ring; g.fill();
  g.save(); g.beginPath(); g.arc(0, 0, r * 0.9, 0, Math.PI * 2); g.clip();
  if (img && img.complete && img.naturalWidth) g.drawImage(img, -r * 0.9, -r * 0.9, r * 1.8, r * 1.8); else { g.fillStyle = '#dfe6ff'; g.fill(); }
  g.restore();
  g.lineWidth = Math.max(2, r * 0.08); g.strokeStyle = '#1b1f3b'; g.beginPath(); g.arc(0, 0, r, 0, Math.PI * 2); g.stroke();
  g.restore();
}
const EL_RING = { fire: '#ff9a5a', water: '#6fd0ff', leaf: '#9be26f', star: '#c9a7ff' };

function timer(sec, hud, onEnd) {
  const t0 = performance.now();
  let alive = true;
  const tick = () => {
    if (!alive) return;
    const left = Math.max(0, sec - (performance.now() - t0) / 1000);
    hud.time(Math.ceil(left));
    if (left <= 0) { alive = false; onEnd(0); return; }
    requestAnimationFrame(tick);
  };
  tick();
  return { stop: () => (alive = false), left: () => Math.max(0, sec - (performance.now() - t0) / 1000) };
}

// ---------------- 🪜 하늘 계단 ----------------
// 계단은 한 칸씩 왼쪽 또는 오른쪽으로 이어진다. 다음 계단이 있는 쪽을 누르면 한 칸 오르고 힘이 조금 찬다.
// 틀린 쪽을 누르면 떨어지고, 힘 막대가 0이 되어도 끝. 높이 올라갈수록 힘이 빨리 닳는다.
function playStairs(area, ctx, hud) {
  return new Promise(resolve => {
    const C = makeCanvas(area), g = C.g, fx = fxLayer();
    const me = ctx.mons[0], face = loadImg(ctx.thumb(me)), ring = EL_RING[me?.el] || '#fff';
    const stairs = [{ x: 0 }];
    let lastDir = Math.random() < 0.5 ? -1 : 1;
    const grow = () => {
      while (stairs.length < pos + 40) {
        const n = stairs.length;
        // 처음 몇 칸은 같은 쪽으로 쉽게, 그다음은 3~4칸마다 방향이 바뀐다(어린 학년은 덜 바뀜)
        if (n > 3 && Math.random() < (ctx.young ? 0.28 : 0.38)) lastDir = -lastDir;
        const st = { x: stairs[n - 1].x + lastDir };
        if (n > 5 && Math.random() < 0.12) st.candy = true;
        stairs.push(st);
      }
    };
    let pos = 0, score = 0, energy = 1, alive = true, over = false, overT = 0, cam = 0, camX = 0, hop = 0, face_dir = 1, last = performance.now(), best = 0;
    grow();
    const drain = () => (ctx.young ? 0.09 : 0.13) + Math.min(0.32, pos * 0.0022);
    const step = dir => {
      if (!alive || over) return;
      const next = stairs[pos + 1];
      face_dir = dir;
      if (next.x - stairs[pos].x !== dir) { fall(); return; }
      pos++; score++; energy = Math.min(1, energy + 0.11); hop = 1;
      ctx.sfx('step');
      const sx = C.W / 2, sy = C.H * 0.66;
      fx.burst(sx, sy + 18, '#ffffff', 4, 90);
      if (next.candy) { next.candy = false; score += 3; energy = Math.min(1, energy + 0.15); ctx.sfx('coin'); fx.text(sx, sy - 60, '+3 🍬', '#ffd451'); fx.burst(sx, sy - 20, '#ffd451', 12); }
      if (pos % 50 === 0) { ctx.sfx('win'); fx.text(sx, sy - 100, pos + '칸 돌파!', '#6fe0b8'); fx.burst(sx, sy - 60, '#6fe0b8', 24, 320); }
      hud.score(score); grow();
    };
    const fall = () => { over = true; overT = 0; ctx.sfx('fall'); };
    const finish = () => { if (!alive) return; alive = false; cleanup(); resolve({ score, steps: pos }); };
    const onDown = e => { e.preventDefault(); const r = C.cv.getBoundingClientRect(); step(e.clientX - r.left < C.W / 2 ? -1 : 1); };
    const onKey = e => { if (e.key === 'ArrowLeft' || e.key === 'a') step(-1); if (e.key === 'ArrowRight' || e.key === 'd') step(1); };
    C.cv.addEventListener('pointerdown', onDown); window.addEventListener('keydown', onKey);
    if (typeof window !== 'undefined' && window.__test) window.__stairsNext = () => stairs[pos + 1].x - stairs[pos].x;   // 시험용(자동 오르기)
    const cleanup = () => { C.cv.removeEventListener('pointerdown', onDown); window.removeEventListener('keydown', onKey); C.dispose(); };
    stopCur = () => { alive = false; cleanup(); };
    // 배경: 높이에 따라 하늘 → 노을 → 밤하늘
    const SKY = [[0, '#8fd3f5', '#e9fbff'], [70, '#b9a8f0', '#ffe0ec'], [130, '#ff9f7a', '#ffe3b8'], [250, '#3b3f8f', '#8a7ad6'], [400, '#0f1236', '#2a2f6b']];
    const lerpC = (a, b, t) => { const p = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)); const A = p(a), B = p(b); return `rgb(${A.map((v, i) => Math.round(v + (B[i] - v) * t)).join(',')})`; };
    const skyAt = h => { let i = 0; while (i < SKY.length - 1 && h > SKY[i + 1][0]) i++; if (i === SKY.length - 1) return [SKY[i][1], SKY[i][2]]; const t = (h - SKY[i][0]) / (SKY[i + 1][0] - SKY[i][0]); return [lerpC(SKY[i][1], SKY[i + 1][1], t), lerpC(SKY[i][2], SKY[i + 1][2], t)]; };
    const stars = Array.from({ length: 50 }, () => ({ x: Math.random(), y: Math.random(), s: Math.random() * 1.8 + 0.6 }));
    const clouds = Array.from({ length: 6 }, (_, i) => ({ x: Math.random(), y: i / 6, s: 0.6 + Math.random() * 0.7 }));
    const loop = now => {
      if (!alive) return;
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      const { W, H } = C;
      if (!over) { energy -= drain() * dt; if (energy <= 0) { energy = 0; fall(); } }
      hud.time(Math.max(0, Math.round(energy * 100)) + '%');
      cam += (pos - cam) * Math.min(1, dt * 14); camX += (stairs[pos].x - camX) * Math.min(1, dt * 14); hop = Math.max(0, hop - dt * 6);
      const SW = Math.max(52, Math.min(86, W * 0.13)), SH = SW * 0.62, baseY = H * 0.66;
      // 하늘
      const [top, bot] = skyAt(cam);
      const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, top); gr.addColorStop(1, bot); g.fillStyle = gr; g.fillRect(0, 0, W, H);
      const night = Math.min(1, Math.max(0, (cam - 200) / 150));
      if (night > 0) { g.fillStyle = `rgba(255,255,230,${night})`; for (const s of stars) { const y = ((s.y * H + cam * 3) % H); g.fillRect(s.x * W, y, s.s, s.s); } }
      g.fillStyle = `rgba(255,255,255,${0.75 * (1 - night)})`;
      for (const c of clouds) { const y = ((c.y * H + cam * 9) % (H + 80)) - 40; const x = ((c.x * W + now * 0.01 * c.s) % (W + 160)) - 80; g.beginPath(); g.ellipse(x, y, 46 * c.s, 16 * c.s, 0, 0, Math.PI * 2); g.ellipse(x + 26 * c.s, y - 10 * c.s, 28 * c.s, 16 * c.s, 0, 0, Math.PI * 2); g.fill(); }
      // 계단 (아래에서 위로)
      const from = Math.max(0, Math.floor(cam) - 10), to = Math.min(stairs.length - 1, Math.floor(cam) + 14);
      for (let i = to; i >= from; i--) {
        const st = stairs[i];
        const x = W / 2 + (st.x - camX) * SW, y = baseY - (i - cam) * SH + 20;
        if (y < -40 || y > H + 40) continue;
        const band = Math.floor(i / 50) % 4, cols = [['#ffd451', '#e0a92e'], ['#6fe0b8', '#3fb08a'], ['#ff8aa8', '#d95f80'], ['#b48cff', '#8a62d6']][band];
        g.fillStyle = 'rgba(27,31,59,.16)'; g.beginPath(); g.ellipse(x + 5, y + SH * 0.98, SW * 0.5, SH * 0.2, 0, 0, Math.PI * 2); g.fill();   // 아래 그림자
        g.fillStyle = cols[1]; roundRect(g, x - SW / 2, y, SW, SH * 0.9, 8); g.fill();
        g.fillStyle = cols[0]; roundRect(g, x - SW / 2, y - 6, SW, SH * 0.55, 8); g.fill();
        g.fillStyle = 'rgba(255,255,255,.5)'; roundRect(g, x - SW / 2 + 7, y - 2, SW - 14, 5, 3); g.fill();                                 // 윗면 빛
        g.lineWidth = 3; g.strokeStyle = '#1b1f3b'; roundRect(g, x - SW / 2, y - 6, SW, SH * 0.9 + 6, 8); g.stroke();
        if (i % 10 === 0 && i > 0) { g.fillStyle = '#1b1f3b'; g.font = '16px Jua, sans-serif'; g.textAlign = 'center'; g.fillText(i, x, y + SH * 0.62); }
        if (st.candy) { g.font = '30px serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('🍬', x, y - 26 + Math.sin(now / 200 + i) * 4); }
      }
      // 몽몽이
      let py = baseY - 12 - Math.sin(hop * Math.PI) * 18, px = W / 2, rot = 0;
      if (over) { overT += dt; py += overT * overT * 900; rot = overT * 8 * face_dir; px += face_dir * overT * 60; if (overT > 1.1) finish(); }
      if (!over) { g.fillStyle = 'rgba(27,31,59,.22)'; g.beginPath(); g.ellipse(px, baseY + 14, SW * 0.34 * (1 - Math.sin(hop * Math.PI) * 0.3), 6, 0, 0, Math.PI * 2); g.fill(); }   // 발밑 그림자 (뛰면 작아짐)
      g.save(); g.translate(px, py); g.scale(face_dir, 1); drawFace(g, face, 0, 0, Math.max(26, SW * 0.48), ring, rot); g.restore();
      // 힘 막대
      const bw = Math.min(320, W * 0.6), bx = (W - bw) / 2, by = 14;
      g.fillStyle = 'rgba(27,31,59,.35)'; roundRect(g, bx, by, bw, 16, 8); g.fill();
      g.fillStyle = energy > 0.35 ? '#6fe0b8' : energy > 0.15 ? '#ffd451' : '#ff6b6b'; roundRect(g, bx, by, Math.max(8, bw * energy), 16, 8); g.fill();
      g.lineWidth = 3; g.strokeStyle = '#1b1f3b'; roundRect(g, bx, by, bw, 16, 8); g.stroke();
      // 처음 안내
      if (pos < 3 && !over) { g.font = '22px Jua, sans-serif'; g.textAlign = 'center'; g.fillStyle = '#1b1f3b'; g.globalAlpha = 0.75; g.fillText('◀ 왼쪽 누르기      오른쪽 누르기 ▶', W / 2, H - 26); g.globalAlpha = 1; }
      fx.draw(g, dt);
      requestAnimationFrame(loop);
    };
    hud.score(0);
    requestAnimationFrame(loop);
  });
}

// ---------------- 🫧 몽몽 합치기 ----------------
// 몽몽이 공을 위에서 떨어뜨린다. 같은 단계 둘이 닿으면 합쳐져 한 단계 큰 몽몽이가 된다(마지막 단계 둘은 펑! 큰 점수).
// 공이 상자 위 선 위에 2초 넘게 머물면 끝. 간단한 원 물리(중력·벽·서로 밀기)를 직접 계산한다.
// 11단계 (작은 동물 → 큰 동물): 쥐 → 다람쥐 → 토끼 → 고양이 → 여우 → 펭귄 → 곰 → 호랑이 → 코뿔소 → 코끼리 → 고래
// 2026-12-10: 그림판을 바꾼 뒤에도 옛 카드 번호(w2·l2…)가 남아 있어 공이 모두 빈 동그라미로 나왔다 → 지금 번호로. check-core 가 번호가 있는지 본다
export const LADDER = ['elec0', 'star6', 'leaf1', 'wind2', 'fire0', 'water8', 'sweet1', 'fire8', 'earth4', 'earth5', 'water6'];
const TIER_RING = ['#ff8aa8', '#ffb37a', '#ffd451', '#b6f05a', '#6fe0b8', '#5ec4ff', '#7f8cff', '#b48cff', '#ff6be0', '#ff4f4f', '#ffd23f'];   // 단계마다 다른 테두리 색
const RADIUS = [0.5, 0.62, 0.78, 0.92, 1.1, 1.3, 1.5, 1.72, 1.98, 2.25, 2.6];
const POINTS = [0, 1, 3, 6, 10, 15, 21, 28, 36, 45, 55];
function playMerge(area, ctx, hud) {
  return new Promise(resolve => {
    const C = makeCanvas(area), g = C.g, fx = fxLayer();
    const tierMon = LADDER.map(id => MON[id]);
    const imgs = tierMon.map(m => loadImg(m ? ctx.thumb(m) : ''));
    const balls = [];
    let score = 0, alive = true, over = false, overT = 0, danger = 0, top = 0, last = performance.now(), cool = 0;
    let dropX = 0.5, cur = pick(), nxt = pick(), uid = 1;
    function pick() { const r = Math.random(); return r < 0.34 ? 0 : r < 0.62 ? 1 : r < 0.84 ? 2 : r < 0.96 ? 3 : 4; }
    const box = () => {
      const { W, H } = C;
      const bw = Math.min(W - 24, (H - 30) * 0.78), bh = H - 30, bx = (W - bw) / 2, by = 18;
      const unit = bw / 13;   // 가장 큰 몽몽이(2.6) 지름이 상자 폭의 40%쯤
      return { bx, by, bw, bh, unit, line: by + bh * 0.16 };
    };
    const rOf = t => RADIUS[t] * box().unit;
    const drop = () => {
      if (!alive || over || cool > 0) return;
      const B = box(), r = rOf(cur);
      const x = Math.max(B.bx + r + 2, Math.min(B.bx + B.bw - r - 2, B.bx + dropX * B.bw));
      balls.push({ id: uid++, t: cur, x, y: B.line - r - 6, vx: 0, vy: 0, rot: 0, age: 0 });
      ctx.sfx('tap');
      cur = nxt; nxt = pick(); cool = 0.45;
    };
    const setX = e => { const r = C.cv.getBoundingClientRect(), B = box(); dropX = Math.max(0, Math.min(1, (e.clientX - r.left - B.bx) / B.bw)); };
    const onMove = e => setX(e);
    const onUp = e => { setX(e); drop(); };
    const onKey = e => { if (e.key === 'ArrowLeft') dropX = Math.max(0, dropX - 0.05); if (e.key === 'ArrowRight') dropX = Math.min(1, dropX + 0.05); if (e.key === ' ' || e.key === 'ArrowDown') drop(); };
    C.cv.addEventListener('pointermove', onMove); C.cv.addEventListener('pointerdown', onMove); C.cv.addEventListener('pointerup', onUp); window.addEventListener('keydown', onKey);
    const cleanup = () => { C.cv.removeEventListener('pointermove', onMove); C.cv.removeEventListener('pointerdown', onMove); C.cv.removeEventListener('pointerup', onUp); window.removeEventListener('keydown', onKey); C.dispose(); };
    const finish = () => { if (!alive) return; alive = false; cleanup(); resolve({ score, top }); };
    stopCur = () => { alive = false; cleanup(); };

    function physics(dt) {
      const B = box(), Gv = B.unit * 38;
      for (const b of balls) { b.vy += Gv * dt; b.x += b.vx * dt; b.y += b.vy * dt; b.age += dt; b.vx *= 0.995; }
      for (let it = 0; it < 4; it++) {
        for (let i = 0; i < balls.length; i++) {
          const a = balls[i], ra = rOf(a.t);
          // 벽·바닥
          if (a.x - ra < B.bx) { a.x = B.bx + ra; a.vx = Math.abs(a.vx) * 0.25; }
          if (a.x + ra > B.bx + B.bw) { a.x = B.bx + B.bw - ra; a.vx = -Math.abs(a.vx) * 0.25; }
          if (a.y + ra > B.by + B.bh) { a.y = B.by + B.bh - ra; if (a.vy > 0) a.vy *= -0.15; a.vx *= 0.92; }
          for (let j = i + 1; j < balls.length; j++) {
            const b = balls[j], rb = rOf(b.t);
            const dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 0.001, min = ra + rb;
            if (d >= min) continue;
            if (a.t === b.t && !a.dead && !b.dead) { merge(a, b); continue; }
            const nx = dx / d, ny = dy / d, ov = min - d;
            const ma = ra * ra, mb = rb * rb, sum = ma + mb;
            a.x -= nx * ov * (mb / sum); a.y -= ny * ov * (mb / sum);
            b.x += nx * ov * (ma / sum); b.y += ny * ov * (ma / sum);
            const rv = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny;
            if (rv < 0) { const j2 = (-(1 + 0.1) * rv) / (1 / ma + 1 / mb); a.vx -= (j2 / ma) * nx; a.vy -= (j2 / ma) * ny; b.vx += (j2 / mb) * nx; b.vy += (j2 / mb) * ny; }
          }
        }
        for (let i = balls.length - 1; i >= 0; i--) if (balls[i].dead) balls.splice(i, 1);
      }
      for (const b of balls) b.rot += (b.vx / Math.max(4, rOf(b.t))) * dt;
    }
    function merge(a, b) {
      a.dead = b.dead = true;
      const x = (a.x + b.x) / 2, y = (a.y + b.y) / 2, t = a.t;
      const col = TIER_RING[Math.min(10, t + 1)];
      if (t >= LADDER.length - 1) {   // 가장 큰 몽몽이 둘 → 펑! 큰 점수
        score += 100; ctx.sfx('win'); fx.text(x, y - 20, '+100 대폭발!', '#ffd451'); fx.burst(x, y, '#ffd451', 40, 420);
      } else {
        const nb = { id: uid++, t: t + 1, x, y, vx: (a.vx + b.vx) / 2, vy: (a.vy + b.vy) / 2 - 60, rot: 0, age: 1, born: 0.25 };
        balls.push(nb);
        score += POINTS[t + 1];
        if (t + 1 > top) { top = t + 1; if (top >= 6) { ctx.sfx('win'); fx.text(x, y - 40, '새 몽몽이!', '#6fe0b8'); } }
        ctx.sfx('merge'); fx.text(x, y - 10, '+' + POINTS[t + 1], '#ffffff'); fx.burst(x, y, col, 14, 260);
      }
      hud.score(score);
    }
    const loop = now => {
      if (!alive) return;
      const dt = Math.min(0.033, (now - last) / 1000); last = now;
      const { W, H } = C, B = box();
      cool = Math.max(0, cool - dt);
      if (!over) {
        physics(dt);
        // 선 위에 오래 머문 공이 있으면 위험 → 2초 넘으면 끝
        const high = balls.some(b => b.age > 1.2 && b.y - rOf(b.t) < B.line && Math.abs(b.vy) < B.unit * 6);
        danger = high ? danger + dt : Math.max(0, danger - dt * 2);
        if (danger > 2) { over = true; ctx.sfx('fall'); }
      } else { overT += dt; if (overT > 1.4) finish(); }
      hud.time('Lv ' + (top + 1));
      // 배경
      if (!paintBg(g, bgImg('classroom'), W, H, 'rgba(255,238,212,.58)')) { const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#ffe9c7'); gr.addColorStop(1, '#ffd0a8'); g.fillStyle = gr; g.fillRect(0, 0, W, H); }
      // 유리 상자: 나무 받침 + 맑은 유리(왼쪽에 하얀 빛 줄)
      g.fillStyle = 'rgba(27,31,59,.18)'; g.beginPath(); g.ellipse(B.bx + B.bw / 2 + 6, B.by + B.bh + 10, B.bw * 0.56, 12, 0, 0, Math.PI * 2); g.fill();
      g.fillStyle = '#b9824f'; roundRect(g, B.bx - 12, B.by + B.bh - 4, B.bw + 24, 16, 8); g.fill(); g.lineWidth = 3; g.strokeStyle = '#1b1f3b'; roundRect(g, B.bx - 12, B.by + B.bh - 4, B.bw + 24, 16, 8); g.stroke();
      g.fillStyle = 'rgba(255,255,255,.72)'; roundRect(g, B.bx, B.by, B.bw, B.bh, 18); g.fill();
      g.fillStyle = 'rgba(255,255,255,.75)'; roundRect(g, B.bx + 10, B.by + 14, 9, B.bh * 0.5, 5); g.fill(); roundRect(g, B.bx + 24, B.by + 14, 4, B.bh * 0.22, 2); g.fill();
      g.lineWidth = 4; g.strokeStyle = '#1b1f3b'; g.beginPath(); g.moveTo(B.bx, B.by); g.lineTo(B.bx, B.by + B.bh - 18); g.arcTo(B.bx, B.by + B.bh, B.bx + 18, B.by + B.bh, 18); g.lineTo(B.bx + B.bw - 18, B.by + B.bh); g.arcTo(B.bx + B.bw, B.by + B.bh, B.bx + B.bw, B.by + B.bh - 18, 18); g.lineTo(B.bx + B.bw, B.by); g.stroke();
      // 위험선
      g.save(); g.setLineDash([10, 8]); g.lineWidth = 3; g.strokeStyle = danger > 0 ? (Math.floor(now / 150) % 2 ? '#ff4f4f' : '#ffb3b3') : 'rgba(27,31,59,.35)';
      g.beginPath(); g.moveTo(B.bx + 6, B.line); g.lineTo(B.bx + B.bw - 6, B.line); g.stroke(); g.restore();
      // 떨어뜨릴 몽몽이 + 안내선
      if (!over) {
        const r = rOf(cur), x = Math.max(B.bx + r + 2, Math.min(B.bx + B.bw - r - 2, B.bx + dropX * B.bw)), y = B.line - r - 6;
        g.save(); g.globalAlpha = 0.35; g.strokeStyle = '#1b1f3b'; g.lineWidth = 2; g.setLineDash([4, 6]); g.beginPath(); g.moveTo(x, y + r); g.lineTo(x, B.by + B.bh); g.stroke(); g.restore();
        g.save(); g.globalAlpha = cool > 0 ? 0.5 : 1; drawFace(g, imgs[cur], x, y, r, TIER_RING[cur]); g.restore();
      }
      // 공들
      for (const b of balls) {
        let r = rOf(b.t);
        if (b.born) { b.born = Math.max(0, b.born - dt); r *= 1 + Math.sin((b.born / 0.25) * Math.PI) * 0.18; }
        drawFace(g, imgs[b.t], b.x, b.y, r, TIER_RING[b.t], b.rot);
      }
      // 다음 차례 + 단계 사다리
      const nr = Math.min(26, B.unit * 1.1);
      g.font = '16px Jua, sans-serif'; g.fillStyle = '#1b1f3b'; g.textAlign = 'right'; g.textBaseline = 'middle';
      if (B.bx > 90) { g.fillText('다음', B.bx - nr * 2 - 14, 40); drawFace(g, imgs[nxt], B.bx - nr - 10, 40, nr, TIER_RING[nxt]); }
      else { g.fillText('다음', B.bx + B.bw - nr * 2 - 18, B.by + 26); drawFace(g, imgs[nxt], B.bx + B.bw - nr - 12, B.by + 26, nr * 0.8, TIER_RING[nxt]); }
      if (B.bx > 70) {
        const sr = Math.min(18, (H - 120) / 26);
        for (let t = 0; t < LADDER.length; t++) { const y = 100 + t * sr * 2.3; g.globalAlpha = t <= top ? 1 : 0.3; drawFace(g, imgs[t], B.bx + B.bw + 14 + sr, y, sr, TIER_RING[t]); }
        g.globalAlpha = 1;
      }
      if (over) { g.fillStyle = 'rgba(27,31,59,.35)'; g.fillRect(0, 0, W, H); g.font = '40px Jua, sans-serif'; g.textAlign = 'center'; g.fillStyle = '#fff'; g.lineWidth = 6; g.strokeStyle = '#1b1f3b'; g.strokeText('가득 찼어요!', W / 2, H / 2); g.fillText('가득 찼어요!', W / 2, H / 2); }
      fx.draw(g, dt);
      requestAnimationFrame(loop);
    };
    hud.score(0);
    requestAnimationFrame(loop);
  });
}

// ---------------- 1. 별사탕 받기 ----------------
function playCatch(area, ctx, hud) {
  return new Promise(resolve => {
    const C = makeCanvas(area), g = C.g, fx = fxLayer();
    const img = loadImg(ctx.thumb(ctx.mons[0]));
    const basket = { x: C.W / 2, w: Math.max(90, C.W * 0.16) };
    const items = []; let score = 0, last = performance.now(), spawn = 0, shake = 0, alive = true, combo = 0;
    const TYPES = [{ e: '🍬', v: 1, w: 50 }, { e: '🍭', v: 2, w: 20 }, { e: '⭐', v: 3, w: 10 }, { e: '🪨', v: -3, w: 20 }];
    const move = e => { const r = C.cv.getBoundingClientRect(); basket.x = Math.max(basket.w / 2, Math.min(C.W - basket.w / 2, e.clientX - r.left)); };
    C.cv.addEventListener('pointermove', move); C.cv.addEventListener('pointerdown', move);
    const T = timer(30, hud, () => end());
    const end = () => { if (!alive) return; alive = false; T.stop(); C.dispose(); resolve({ score }); };
    stopCur = () => { alive = false; T.stop(); C.dispose(); };
    const loop = now => {
      if (!alive) return;
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      const { W, H } = C;
      const elapsed = 30 - T.left();
      spawn -= dt;
      if (spawn <= 0) {
        let r = Math.random() * 100, t = TYPES[0];
        for (const k of TYPES) { if ((r -= k.w) < 0) { t = k; break; } }
        items.push({ ...t, x: 30 + Math.random() * (W - 60), y: -30, vy: (ctx.young ? 120 : 170) + elapsed * 6 + Math.random() * 60, rot: Math.random() * 6 });
        spawn = Math.max(0.28, 0.75 - elapsed * 0.012);
      }
      // 하늘·풀밭 배경
      const painted = paintBg(g, bgImg('village'), W, H, 'rgba(255,255,255,.2)', 0.35);
      if (painted) { const gg = g.createLinearGradient(0, H - 96, 0, H); gg.addColorStop(0, 'rgba(143,211,106,0)'); gg.addColorStop(0.35, 'rgba(150,214,110,.92)'); gg.addColorStop(1, '#7fc45a'); g.fillStyle = gg; g.fillRect(0, H - 96, W, 96); }   // 바구니가 설 풀밭 띠
      else { const gr = g.createLinearGradient(0, 0, 0, H); gr.addColorStop(0, '#9fdcff'); gr.addColorStop(0.72, '#e9fbff'); gr.addColorStop(0.72, '#b8ef9a'); gr.addColorStop(1, '#8fd36a'); g.fillStyle = gr; g.fillRect(0, 0, W, H); }
      g.fillStyle = 'rgba(255,255,255,.8)';
      for (let i = 0; i < (painted ? 0 : 4); i++) { const x = ((i * 260 + now * 0.02) % (W + 200)) - 100, y = 40 + i * 50; g.beginPath(); g.ellipse(x, y, 50, 16, 0, 0, Math.PI * 2); g.ellipse(x + 28, y - 10, 30, 16, 0, 0, Math.PI * 2); g.fill(); }
      const by = H - 70;
      for (let i = items.length - 1; i >= 0; i--) {
        const it = items[i]; it.y += it.vy * dt; it.rot += dt * 2;
        if (it.y > by - 20 && it.y < by + 30 && Math.abs(it.x - basket.x) < basket.w / 2 + 10) {
          if (it.v > 0) { combo++; const bonus = combo >= 5 && combo % 5 === 0 ? 2 : 0; score += it.v + bonus; fx.text(it.x, by - 50, '+' + (it.v + bonus) + (bonus ? ' 콤보!' : ''), bonus ? '#6fe0b8' : '#ffd451'); fx.burst(it.x, by - 20, '#ffd451', 6, 160); }
          else { combo = 0; score = Math.max(0, score + it.v); shake = 0.3; fx.text(it.x, by - 50, String(it.v), '#ff6b6b'); }
          hud.score(score);
          ctx.sfx(it.v > 0 ? 'coin' : 'no');
          items.splice(i, 1); continue;
        }
        if (it.y > H + 40) { if (it.v > 0) combo = 0; items.splice(i, 1); continue; }
        g.save(); g.translate(it.x, it.y); g.rotate(Math.sin(it.rot) * 0.3);
        g.font = '44px serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.shadowColor = 'rgba(27,31,59,.35)'; g.shadowBlur = 6; g.shadowOffsetY = 3; g.fillText(it.e, 0, 0); g.restore();
      }
      shake = Math.max(0, shake - dt);
      const sx = shake ? (Math.random() - 0.5) * 12 : 0;
      // 바구니 + 몽몽이
      g.fillStyle = 'rgba(27,31,59,.2)'; g.beginPath(); g.ellipse(basket.x + sx, by + 34, basket.w * 0.5, 9, 0, 0, Math.PI * 2); g.fill();
      g.save(); g.translate(basket.x + sx, by);
      drawFace(g, img, 0, -52, 40, EL_RING[ctx.mons[0]?.el] || '#fff');
      g.fillStyle = '#c98a4b'; g.strokeStyle = '#1b1f3b'; g.lineWidth = 3;
      g.beginPath(); g.moveTo(-basket.w / 2, -10); g.lineTo(basket.w / 2, -10); g.lineTo(basket.w / 2 - 12, 34); g.lineTo(-basket.w / 2 + 12, 34); g.closePath(); g.fill(); g.stroke();
      g.strokeStyle = '#8a5a2b'; g.lineWidth = 2; for (let k = -2; k <= 2; k++) { g.beginPath(); g.moveTo(k * basket.w / 6, -8); g.lineTo(k * basket.w / 7, 32); g.stroke(); }
      g.restore();
      if (combo >= 3) { g.font = '22px Jua, sans-serif'; g.textAlign = 'left'; g.fillStyle = '#1b1f3b'; g.fillText('🔥 콤보 ' + combo, 14, 30); }
      fx.draw(g, dt);
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  });
}

// ---------------- 2. 짝 맞추기 ----------------
function playMemory(area, ctx, hud) {
  return new Promise(resolve => {
    const pool = [...ctx.mons].sort(() => Math.random() - 0.5).slice(0, 6);
    const deck = [...pool, ...pool].sort(() => Math.random() - 0.5);
    const grid = document.createElement('div'); grid.className = 'mem-grid'; area.appendChild(grid);
    let open = [], pairs = 0, lock = false, alive = true, streak = 0;
    const T = timer(60, hud, () => end(false));
    const end = cleared => { if (!alive) return; alive = false; const tl = T.left(); T.stop(); resolve({ pairs, cleared, timeLeft: tl }); };
    stopCur = () => { alive = false; T.stop(); };
    deck.forEach(m => {
      const c = document.createElement('button'); c.className = 'mem-card';
      c.innerHTML = `<div class="mem-in"><div class="mem-back">?</div><div class="mem-front"><img src="${ctx.thumb(m)}" alt=""></div></div>`;
      c.onclick = () => {
        if (!alive || lock || c.classList.contains('flip')) return;
        c.classList.add('flip'); ctx.sfx('tap'); open.push({ c, m });
        if (open.length === 2) {
          lock = true;
          const [a, b] = open; open = [];
          if (a.m.id === b.m.id) {
            pairs++; streak++; hud.score(pairs); ctx.sfx(streak >= 2 ? 'merge' : 'coin');
            floatText(b.c, streak >= 2 ? `연속 ${streak}!` : '짝!');
            setTimeout(() => { a.c.classList.add('done'); b.c.classList.add('done'); lock = false; if (pairs === pool.length) end(true); }, 350);
          } else {
            streak = 0; ctx.sfx('no');
            a.c.classList.add('miss'); b.c.classList.add('miss');
            setTimeout(() => { a.c.classList.remove('flip', 'miss'); b.c.classList.remove('flip', 'miss'); lock = false; }, 750);
          }
        }
      };
      grid.appendChild(c);
    });
  });
}
/** 요소 위에 '+n' 글자를 띄웠다가 지운다 (DOM 놀이용) */
function floatText(el, t) {
  const s = document.createElement('span'); s.className = 'gm-float'; s.textContent = t;
  el.appendChild(s); setTimeout(() => s.remove(), 800);
}

// ---------------- 3. 몽몽 잡기 ----------------
function playWhack(area, ctx, hud) {
  return new Promise(resolve => {
    const grid = document.createElement('div'); grid.className = 'whack-grid'; area.appendChild(grid);
    const holes = [];
    for (let i = 0; i < 9; i++) {
      const h = document.createElement('button'); h.className = 'hole'; h.innerHTML = '<div class="pop"></div>';
      h.onpointerdown = () => hit(i);
      grid.appendChild(h); holes.push({ el: h, pop: h.firstChild, on: null, t: 0 });
    }
    let score = 0, alive = true, last = performance.now(), next = 0.4;
    const T = timer(30, hud, () => end());
    const end = () => { if (!alive) return; alive = false; T.stop(); resolve({ score }); };
    stopCur = () => { alive = false; T.stop(); };
    function hit(i) {
      const h = holes[i]; if (!alive || !h.on) return;
      if (h.on === 'bomb') { score = Math.max(0, score - 2); ctx.sfx('no'); h.el.classList.add('boom'); floatText(h.el, '-2'); }
      else { const v = h.on === 'gold' ? 3 : 1; score += v; ctx.sfx(h.on === 'gold' ? 'win' : 'coin'); h.el.classList.add('hit'); floatText(h.el, '+' + v); }
      hud.score(score);
      h.on = null; h.pop.classList.remove('up');
      setTimeout(() => h.el.classList.remove('hit', 'boom'), 250);
    }
    const loop = now => {
      if (!alive) return;
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      const elapsed = 30 - T.left();
      next -= dt;
      for (const h of holes) if (h.on && (h.t -= dt) <= 0) { h.on = null; h.pop.classList.remove('up'); }
      if (next <= 0) {
        const free = holes.filter(h => !h.on);
        if (free.length) {
          const h = free[Math.floor(Math.random() * free.length)];
          const r = Math.random();
          h.on = r < 0.18 ? 'bomb' : r < 0.26 ? 'gold' : 'mon';
          h.t = (ctx.young ? 1.5 : 1.15) - elapsed * 0.012;
          const m = ctx.mons[Math.floor(Math.random() * ctx.mons.length)];
          h.pop.innerHTML = h.on === 'bomb' ? '<span>💣</span>' : `<img src="${ctx.thumb(m)}" alt="">${h.on === 'gold' ? '<b>✨</b>' : ''}`;
          h.pop.classList.toggle('gold', h.on === 'gold');
          h.pop.classList.add('up');
        }
        next = Math.max(0.35, 0.85 - elapsed * 0.015);
      }
      requestAnimationFrame(loop);
    };
    requestAnimationFrame(loop);
  });
}
