// 시각 힌트 렌더러 — 문제마다 '보이는 수학'을 SVG로 그린다
const INK = '#1b1f3b', A = '#ffd451', B = '#6fe0b8', C = '#ff8aa8', BG = '#fff6e3';
const svg = (w, h, body) => `<svg viewBox="0 0 ${w} ${h}" class="vis" role="img" xmlns="http://www.w3.org/2000/svg">${body}</svg>`;
const text = (x, y, t, s = 14, fill = INK, anchor = 'middle', weight = 700) =>
  `<text x="${x}" y="${y}" font-size="${s}" fill="${fill}" text-anchor="${anchor}" font-weight="${weight}" font-family="Jua, sans-serif">${t}</text>`;
const rect = (x, y, w, h, fill, r = 4, sw = 2) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${fill}" stroke="${INK}" stroke-width="${sw}"/>`;

function emojiGrid(emoji, n, x0, y0, perRow = 5, size = 30) {
  let s = '';
  for (let i = 0; i < n; i++) s += `<text x="${x0 + (i % perRow) * size + size / 2}" y="${y0 + Math.floor(i / perRow) * size + size * 0.8}" font-size="${size * 0.8}" text-anchor="middle">${emoji}</text>`;
  return s;
}

const R = {
  count: v => svg(5 * 44 + 10, Math.ceil(v.n / 5) * 44 + 10, emojiGrid(v.emoji, v.n, 5, 5, 5, 44)),
  compare: v => svg(330, Math.max(Math.ceil(v.a / 3), Math.ceil(v.b / 3)) * 40 + 50,
    rect(4, 4, 155, Math.max(Math.ceil(v.a / 3), Math.ceil(v.b / 3)) * 40 + 16, BG, 14) + emojiGrid(v.emoji, v.a, 22, 10, 3, 40) +
    rect(171, 4, 155, Math.max(Math.ceil(v.a / 3), Math.ceil(v.b / 3)) * 40 + 16, BG, 14) + emojiGrid(v.emoji, v.b, 189, 10, 3, 40) +
    text(81, Math.max(Math.ceil(v.a / 3), Math.ceil(v.b / 3)) * 40 + 44, '왼쪽') + text(248, Math.max(Math.ceil(v.a / 3), Math.ceil(v.b / 3)) * 40 + 44, '오른쪽')),
  tenframe(v) {
    let s = '';
    for (let i = 0; i < 10; i++) {
      const x = 8 + (i % 5) * 56, y = 8 + Math.floor(i / 5) * 56;
      s += rect(x, y, 52, 52, '#fff', 6);
      if (i < v.a) s += `<circle cx="${x + 26}" cy="${y + 26}" r="18" fill="${A}" stroke="${INK}" stroke-width="2"/>`;
      else if (i < v.a + v.b) s += v.hideB
        ? `<circle cx="${x + 26}" cy="${y + 26}" r="18" fill="none" stroke="${INK}" stroke-width="2" stroke-dasharray="4 4"/>`
        : `<circle cx="${x + 26}" cy="${y + 26}" r="18" fill="${B}" stroke="${INK}" stroke-width="2"/>`;
    }
    return svg(296, 124, s);
  },
  line(v) {
    const min = v.min ?? 0, max = Math.max(v.max ?? 10, min + 1), W = 340, x0 = 16, x1 = W - 16;
    const X = n => x0 + ((n - min) / (max - min)) * (x1 - x0);
    const span = max - min, every = span <= 20 ? 1 : span <= 50 ? 5 : 10;
    let s = `<line x1="${x0}" y1="90" x2="${x1}" y2="90" stroke="${INK}" stroke-width="3"/>`;
    for (let n = min; n <= max; n++) {
      if ((n - min) % every && n !== max) continue;
      const big = n % 10 === 0 || every === 1 && span <= 10;
      s += `<line x1="${X(n)}" y1="${big ? 82 : 85}" x2="${X(n)}" y2="${big ? 98 : 95}" stroke="${INK}" stroke-width="2"/>`;
      if (big || span <= 20) s += text(X(n), 116, n, span > 15 ? 11 : 14);
    }
    const jumps = [];
    if (v.steps) { let at = v.from; for (const st of v.steps) { jumps.push([at, at + st]); at += st; } }
    if (v.hops) for (const [i, h] of v.hops.entries()) for (let k = 0; k + h <= max; k += h) jumps.push([k, k + h, i]);
    const cols = [C, '#4db3ff', '#5fcf6a'];
    jumps.forEach(([a, b, layer], i) => {
      const xa = X(a), xb = X(b), mid = (xa + xb) / 2, hgt = Math.min(60, 18 + Math.abs(xb - xa) * 0.35) + (layer ? 8 : 0);
      const col = cols[(layer ?? i) % 3];
      s += `<path d="M${xa},86 Q${mid},${86 - hgt * 1.6} ${xb},86" fill="none" stroke="${col}" stroke-width="3.5" stroke-linecap="round"/>`;
      s += `<circle cx="${xb}" cy="86" r="4" fill="${col}" stroke="${INK}" stroke-width="1.5"/>`;
      if (!v.hops) s += text(mid, 86 - hgt * 0.85, (b - a > 0 ? '+' : '') + (b - a), 13, col);
    });
    if (v.from !== undefined && v.steps) s += `<circle cx="${X(v.from)}" cy="90" r="6" fill="${A}" stroke="${INK}" stroke-width="2"/>`;
    if (v.marks) for (const m of v.marks) s += `<circle cx="${X(m)}" cy="90" r="7" fill="${A}" stroke="${INK}" stroke-width="2"/>`;
    return svg(W, 126, s);
  },
  blocks(v) {
    let s = '', x = 6;
    for (let h = 0; h < (v.hundreds || 0); h++) { s += rect(x, 6, 60, 60, A, 3) + `<path d="M${x + 6} 6v60M${x + 12} 6v60M${x + 18} 6v60M${x + 24} 6v60M${x + 30} 6v60M${x + 36} 6v60M${x + 42} 6v60M${x + 48} 6v60M${x + 54} 6v60M${x} 12h60M${x} 18h60M${x} 24h60M${x} 30h60M${x} 36h60M${x} 42h60M${x} 48h60M${x} 54h60M${x} 60h60" stroke="${INK}" stroke-width=".5" opacity=".5"/>`; x += 66; }
    for (let t = 0; t < v.tens; t++) { s += rect(x, 6, 12, 60, B, 3); for (let k = 1; k < 10; k++) s += `<line x1="${x}" x2="${x + 12}" y1="${6 + k * 6}" y2="${6 + k * 6}" stroke="${INK}" stroke-width=".6"/>`; x += 16; }
    x += 6;
    for (let o = 0; o < v.ones; o++) { s += rect(x + (o % 3) * 14, 6 + Math.floor(o / 3) * 14, 12, 12, C, 2); }
    if (v.ones) x += 46;
    return svg(Math.max(x + 4, 120), 74, s);
  },
  array(v) {
    const sz = Math.min(30, Math.floor(300 / Math.max(v.c, v.r))), W = v.c * sz + 50, H = v.r * sz + 30;
    let s = '';
    for (let i = 0; i < v.r; i++) for (let j = 0; j < v.c; j++) s += `<circle cx="${40 + j * sz + sz / 2}" cy="${20 + i * sz + sz / 2}" r="${sz * 0.36}" fill="${v.hideC ? '#fff' : A}" stroke="${INK}" stroke-width="1.6"/>`;
    s += text(16, 20 + (v.r * sz) / 2 + 5, v.r, 15, C) + text(40 + (v.c * sz) / 2, 14, v.hideC ? '?' : v.c, 14, '#4db3ff');
    return svg(W, H, s);
  },
  area(v) { // 곱셈은 넓이: 가로를 a조각, 세로를 b조각으로 나눈다
    const aSum = v.a.reduce((p, q) => p + q, 0), bSum = v.b.reduce((p, q) => p + q, 0);
    const W = 300, H = Math.max(90, Math.min(200, (bSum / aSum) * W)), sx = W / aSum, sy = H / bSum;
    const minW = 46, minH = 34, ws = v.a.map(q => Math.max(minW, q * sx)), hs = v.b.map(q => Math.max(minH, q * sy));
    const tw = ws.reduce((p, q) => p + q, 0), th = hs.reduce((p, q) => p + q, 0);
    const cols = [A, B, C, '#cfe3ff'];
    let s = '', y = 30;
    hs.forEach((h, bi) => {
      let x = 40;
      ws.forEach((w, ai) => {
        const prod = v.a[ai] * v.b[bi];
        s += rect(x, y, w, h, cols[(ai + bi * 2) % 4], 2);
        s += text(x + w / 2, y + h / 2 + 5, v.divide ? `${v.b[bi]}×${v.a[ai]}` : prod, w < 60 ? 12 : 15);
        if (bi === 0) s += text(x + w / 2, 22, v.divide ? '?' : v.a[ai], 13, '#d2453c');
        x += w;
      });
      s += text(24, y + h / 2 + 5, v.b[bi], 13, '#2b7fd1');
      y += h;
    });
    return svg(tw + 50, th + 40, s);
  },
  groups(v) {
    const n = Math.ceil(v.total / v.size); let s = '';
    for (let g = 0; g < n; g++) {
      const cnt = Math.min(v.size, v.total - g * v.size), full = cnt === v.size;
      const x = 6 + (g % 5) * 66, y = 6 + Math.floor(g / 5) * 66;
      s += `<rect x="${x}" y="${y}" width="60" height="60" rx="14" fill="${full ? BG : '#ffe1e8'}" stroke="${INK}" stroke-width="2" ${full ? '' : 'stroke-dasharray="5 4"'}/>`;
      for (let i = 0; i < cnt; i++) s += `<circle cx="${x + 12 + (i % 3) * 18}" cy="${y + 12 + Math.floor(i / 3) * 18}" r="7" fill="${full ? A : C}" stroke="${INK}" stroke-width="1.4"/>`;
    }
    return svg(6 + Math.min(n, 5) * 66, 6 + Math.ceil(n / 5) * 66, s);
  },
  fraction(v) {
    const W = 300, h = 46; let s = '';
    const bar = (y, parts, shadedA, shadedB = 0, label = '') => {
      let r = '';
      for (let i = 0; i < parts; i++) {
        const fill = i < shadedA ? A : i < shadedA + shadedB ? B : '#fff';
        r += `<rect x="${10 + (i * W) / parts}" y="${y}" width="${W / parts}" height="${h}" fill="${fill}" stroke="${INK}" stroke-width="2"/>`;
      }
      if (label) r += text(W / 2 + 10, y + h + 18, label, 13);
      return r;
    };
    let y = 8;
    const reps = v.times || 1;
    for (let k = 0; k < Math.min(reps, 4); k++) { s += bar(y, v.parts, v.shaded, k === 0 ? v.extra || 0 : 0); y += h + 10; }
    if (v.regroup) { // 같은 크기 다른 이름: 굵은 선으로 묶음 표시
      const big = v.parts / v.regroup;
      for (let i = 1; i < big; i++) s += `<line x1="${10 + (i * W) / big}" y1="4" x2="${10 + (i * W) / big}" y2="${8 + h + 4}" stroke="#d2453c" stroke-width="4"/>`;
    }
    if (v.divide) { // 색칠한 부분을 다시 n조각
      const sw = (v.shaded * W) / v.parts;
      for (let i = 1; i < v.divide; i++) s += `<line x1="${10 + (i * sw) / v.divide}" y1="8" x2="${10 + (i * sw) / v.divide}" y2="${8 + h}" stroke="#d2453c" stroke-width="3" stroke-dasharray="4 3"/>`;
      s += `<rect x="10" y="8" width="${sw / v.divide}" height="${h}" fill="${C}" opacity=".75" stroke="${INK}" stroke-width="2"/>`;
    }
    return svg(W + 20, y + 4, s);
  },
  percent(v) {
    let s = '';
    const g = v.grid;
    for (let i = 0; i < 100; i++) {
      const r = Math.floor(i / 10), c = i % 10;
      const on = g ? r < g[1] && c < g[0] : i < v.p;
      const half = g && !on && (r < g[1] || c < g[0]);
      s += `<rect x="${6 + c * 22}" y="${6 + r * 22}" width="22" height="22" fill="${on ? C : half ? '#fff0c2' : '#fff'}" stroke="${INK}" stroke-width="1"/>`;
    }
    return svg(232, 232, s);
  },
  bar(v) {
    const sum = v.parts.reduce((a, b) => a + b, 0), W = 300; let x = 10, s = '';
    const cols = [A, B];
    v.parts.forEach((p, i) => {
      for (let k = 0; k < p; k++) { s += rect(x, 10, W / sum, 44, cols[i], 0); x += W / sum; }
    });
    s += text(W / 2 + 10, 76, `전체 ${v.total}`, 14);
    return svg(W + 20, 86, s);
  },
};

export function renderVisual(v) {
  if (!v || !R[v.type]) return '';
  try { return R[v.type](v); } catch (e) { console.warn('[visual]', v, e); return ''; }
}

// 분수 문자열 → 세로 분수 HTML ("3/5", "1과 1/5", "6/5 + ...")
export function fracHTML(s) {
  return String(s).replace(/(\d+)\/(\d+)/g, '<span class="fr"><i>$1</i><i>$2</i></span>');
}
