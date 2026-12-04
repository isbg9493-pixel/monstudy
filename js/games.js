// 미니게임 3종 — 별사탕 받기 · 짝 맞추기 · 몽몽 잡기
// play(kind, area, ctx) → Promise<score 정보>. ctx: { mons:[몽몽이], thumb(m), sfx(name), young }
import { RULES } from './levels.js';

export const GAMES = [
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
  return Math.max(0, Math.min(RULES.GAME_MAX, n));
}

let stopCur = null;
export function stopGame() { stopCur?.(); stopCur = null; }

export function play(kind, area, ctx, hud) {
  stopGame();
  area.innerHTML = '';
  if (kind === 'catch') return playCatch(area, ctx, hud);
  if (kind === 'memory') return playMemory(area, ctx, hud);
  return playWhack(area, ctx, hud);
}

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

// ---------------- 1. 별사탕 받기 ----------------
function playCatch(area, ctx, hud) {
  return new Promise(resolve => {
    const cv = document.createElement('canvas'); cv.className = 'game-canvas'; area.appendChild(cv);
    const g = cv.getContext('2d');
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    let W = 0, H = 0;
    const fit = () => { W = area.clientWidth; H = area.clientHeight; cv.width = W * dpr; cv.height = H * dpr; cv.style.width = W + 'px'; cv.style.height = H + 'px'; g.setTransform(dpr, 0, 0, dpr, 0, 0); };
    fit();
    const img = new Image(); img.src = ctx.thumb(ctx.mons[0]) || '';
    const basket = { x: W / 2, w: Math.max(90, W * 0.16) };
    const items = []; let score = 0, last = performance.now(), spawn = 0, shake = 0, alive = true;
    const TYPES = [{ e: '🍬', v: 1, w: 50 }, { e: '🍭', v: 2, w: 20 }, { e: '⭐', v: 3, w: 10 }, { e: '🪨', v: -3, w: 20 }];
    const move = e => { const r = cv.getBoundingClientRect(); basket.x = Math.max(basket.w / 2, Math.min(W - basket.w / 2, e.clientX - r.left)); };
    cv.addEventListener('pointermove', move); cv.addEventListener('pointerdown', move);
    const T = timer(30, hud, () => end());
    const end = () => { if (!alive) return; alive = false; T.stop(); resolve({ score }); };
    stopCur = () => { alive = false; T.stop(); };
    const loop = now => {
      if (!alive) return;
      const dt = Math.min(0.05, (now - last) / 1000); last = now;
      const elapsed = 30 - T.left();
      spawn -= dt;
      if (spawn <= 0) {
        let r = Math.random() * 100, t = TYPES[0];
        for (const k of TYPES) { if ((r -= k.w) < 0) { t = k; break; } }
        items.push({ ...t, x: 30 + Math.random() * (W - 60), y: -30, vy: (ctx.young ? 120 : 170) + elapsed * 6 + Math.random() * 60, rot: Math.random() * 6 });
        spawn = Math.max(0.28, 0.75 - elapsed * 0.012);
      }
      g.clearRect(0, 0, W, H);
      const by = H - 70;
      for (let i = items.length - 1; i >= 0; i--) {
        const it = items[i]; it.y += it.vy * dt; it.rot += dt * 2;
        if (it.y > by - 20 && it.y < by + 30 && Math.abs(it.x - basket.x) < basket.w / 2 + 10) {
          score = Math.max(0, score + it.v); hud.score(score);
          ctx.sfx(it.v > 0 ? 'coin' : 'no'); if (it.v < 0) shake = 0.3;
          items.splice(i, 1); continue;
        }
        if (it.y > H + 40) { items.splice(i, 1); continue; }
        g.save(); g.translate(it.x, it.y); g.rotate(Math.sin(it.rot) * 0.3);
        g.font = '44px serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(it.e, 0, 0); g.restore();
      }
      shake = Math.max(0, shake - dt);
      const sx = shake ? (Math.random() - 0.5) * 12 : 0;
      // 바구니 + 몽몽이
      g.save(); g.translate(basket.x + sx, by);
      if (img.complete && img.naturalWidth) g.drawImage(img, -45, -95, 90, 90);
      g.fillStyle = '#c98a4b'; g.strokeStyle = '#1b1f3b'; g.lineWidth = 3;
      g.beginPath(); g.moveTo(-basket.w / 2, -10); g.lineTo(basket.w / 2, -10); g.lineTo(basket.w / 2 - 12, 34); g.lineTo(-basket.w / 2 + 12, 34); g.closePath(); g.fill(); g.stroke();
      g.restore();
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
    let open = [], pairs = 0, lock = false, alive = true;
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
            pairs++; hud.score(pairs); ctx.sfx('coin');
            setTimeout(() => { a.c.classList.add('done'); b.c.classList.add('done'); lock = false; if (pairs === pool.length) end(true); }, 350);
          } else {
            ctx.sfx('no');
            setTimeout(() => { a.c.classList.remove('flip'); b.c.classList.remove('flip'); lock = false; }, 750);
          }
        }
      };
      grid.appendChild(c);
    });
  });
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
      if (h.on === 'bomb') { score = Math.max(0, score - 2); ctx.sfx('no'); h.el.classList.add('boom'); }
      else { score += h.on === 'gold' ? 3 : 1; ctx.sfx(h.on === 'gold' ? 'win' : 'coin'); h.el.classList.add('hit'); }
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
