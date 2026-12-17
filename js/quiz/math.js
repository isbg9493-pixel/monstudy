// 수학 문제 생성기 — 수는 움직이고(수직선), 곱셈은 넓이이고, 분수는 나눈 것
import { ri, pick, choices, nearNums, gcd, lcm, simplify, frac, dec, shuffle } from './util.js?v=20261217b';

const THINGS = ['🍎', '🐥', '⭐', '🍓', '🐟', '🎈', '🍪', '🐸', '🌸', '🚗'];
const THING_NAME = { '🍎': '사과', '🐥': '병아리', '⭐': '별', '🍓': '딸기', '🐟': '물고기', '🎈': '풍선', '🍪': '쿠키', '🐸': '개구리', '🌸': '꽃', '🚗': '자동차' };

const Q = (text, speak, ch, visual = null, explain = '') => ({ text, speak: speak || text, ...ch, visual, explain });

// ---------------- lv0 (4세) ----------------
function countSmall(max) {
  const e = pick(THINGS), n = ri(1, max);
  const nums = [];
  for (let i = 1; i <= Math.max(5, max); i++) nums.push(i);
  return Q(`${THING_NAME[e]}가 몇 개 있을까요?`, `${THING_NAME[e]}가 몇 개 있을까요?`,
    choices(n, nearNums(n, { min: 1 }).filter(x => x <= max + 2).concat(nums)), { type: 'count', emoji: e, n },
    `하나, 둘, 셋… 손가락으로 짚으며 세면 ${n}개예요.`);
}
function moreGroup() {
  const e = pick(THINGS); let a = ri(1, 5), b = ri(1, 5); while (a === b) b = ri(1, 5);
  const ch = { choices: ['왼쪽', '오른쪽'], answer: a > b ? 0 : 1 };
  return Q('어느 쪽이 더 많을까요?', `${THING_NAME[e]}가 더 많은 쪽을 골라요.`, ch,
    { type: 'compare', emoji: e, a, b }, `${Math.max(a, b)}개가 ${Math.min(a, b)}개보다 많아요.`);
}

// ---------------- lv1 (5세) ----------------
function nextNum() {
  const n = ri(1, 9);
  return Q(`${n} 다음 수는?`, `${n} 다음에 오는 수는 무엇일까요?`, choices(n + 1, [n - 1, n + 2, n, n + 3].filter(x => x > 0)),
    { type: 'line', from: n, steps: [1], max: 10 }, `수직선에서 ${n}에서 한 칸 앞으로 가면 ${n + 1}!`);
}
function biggerNum() {
  let a = ri(1, 10), b = ri(1, 10); while (a === b) b = ri(1, 10);
  return Q(`더 큰 수는?`, `${a}과 ${b} 중에 더 큰 수는?`, { choices: [String(a), String(b)], answer: a > b ? 0 : 1 },
    { type: 'line', from: 0, marks: [a, b], max: 10 }, `수직선에서 더 오른쪽에 있는 ${Math.max(a, b)}가 더 커요.`);
}

// ---------------- lv2 (6~7세) ----------------
function split10() {
  const total = ri(4, 10), a = ri(1, total - 1);
  return Q(`${total}은(는) ${a}와(과) 몇으로 가를 수 있을까요?`, `${total}은 ${a}와 몇으로 가를 수 있을까요?`,
    choices(total - a, nearNums(total - a, { min: 0 })), { type: 'tenframe', a, b: total - a, hideB: true },
    `${a}에서 ${total}까지 ${total - a}칸 더 있어요.`);
}
function join10() {
  const a = ri(1, 6), b = ri(1, 9 - a);
  return Q(`${a}와(과) ${b}를 모으면?`, `${a}와 ${b}를 모으면 얼마일까요?`, choices(a + b, nearNums(a + b, { min: 1 })),
    { type: 'tenframe', a, b }, `${a}개 다음에 ${b}개를 이어서 세면 ${a + b}개!`);
}
function make10() {
  const a = ri(1, 9);
  return Q(`${a}와(과) 몇을 모으면 10이 될까요?`, `${a}와 몇을 모으면 10이 될까요?`, choices(10 - a, nearNums(10 - a, { min: 0 })),
    { type: 'tenframe', a, b: 10 - a, hideB: true }, `10칸 틀에서 빈칸이 ${10 - a}개! 그래서 ${a}+${10 - a}=10`);
}

// ---------------- lv3 (1학년) ----------------
function carryAdd() {
  const a = ri(6, 9), b = ri(10 - a + 1, 9), toTen = 10 - a;
  return Q(`${a} + ${b} = ?`, `${a} 더하기 ${b}는?`, choices(a + b, nearNums(a + b, { min: 1 })),
    { type: 'line', from: a, steps: [toTen, b - toTen], max: 20 },
    `${a}에서 ${toTen}칸 가면 10, 남은 ${b - toTen}칸 더 가면 ${a + b}! (10 만들기)`);
}
function borrowSub() {
  const a = ri(11, 18), b = ri(a - 9, 9), toTen = a - 10;
  if (b <= toTen) return borrowSub();
  return Q(`${a} − ${b} = ?`, `${a} 빼기 ${b}는?`, choices(a - b, nearNums(a - b, { min: 0 })),
    { type: 'line', from: a, steps: [-toTen, -(b - toTen)], max: 20 },
    `${a}에서 ${toTen}칸 뒤로 가면 10, 다시 ${b - toTen}칸 뒤로 가면 ${a - b}.`);
}
function tensOnes() {
  const t = ri(1, 9), o = ri(0, 9), n = t * 10 + o;
  return Q(`10묶음 ${t}개와 낱개 ${o}개는?`, `10 묶음 ${t}개와 낱개 ${o}개는 얼마일까요?`,
    choices(n, [o * 10 + t, n + 10, n - 10, t + o, n + 1].filter(x => x > 0)), { type: 'blocks', tens: t, ones: o },
    `10이 ${t}개면 ${t * 10}, 낱개 ${o}개를 더하면 ${n}.`);
}
function add2d1d() {
  const a = ri(11, 89), b = ri(1, 9);
  return Q(`${a} + ${b} = ?`, `${a} 더하기 ${b}는?`, choices(a + b, nearNums(a + b)),
    { type: 'line', from: a, steps: [b], max: Math.ceil((a + b) / 10) * 10, min: Math.floor(a / 10) * 10 },
    `${a}에서 ${b}칸 앞으로!`);
}

// ---------------- lv4 (2학년) ----------------
function timesTable() {
  const r = ri(2, 9), c = ri(2, 9);
  return Q(`${r} × ${c} = ?`, `${r} 곱하기 ${c}는?`, choices(r * c, [r * c + r, r * c - r, r * c + c, r * c - c, (r + 1) * c, r + c]),
    { type: 'array', r, c }, `${c}개씩 ${r}줄 → ${c}을 ${r}번 더하면 ${r * c}.`);
}
function missingFactor() {
  const r = ri(2, 9), c = ri(2, 9);
  return Q(`${r} × □ = ${r * c}`, `${r} 곱하기 몇은 ${r * c}일까요?`, choices(c, [c + 1, c - 1, c + 2, r].filter(x => x > 0)),
    { type: 'array', r, c, hideC: true }, `${r}줄로 ${r * c}개를 놓으면 한 줄에 ${c}개.`);
}
function add2d2d() {
  const a = ri(15, 69), b = ri(15, 99 - a);
  const at = Math.floor(a / 10) * 10, bt = Math.floor(b / 10) * 10;
  return Q(`${a} + ${b} = ?`, `${a} 더하기 ${b}는?`, choices(a + b, [a + b + 10, a + b - 10, a + b + 1, a + b - 1, at + bt + Math.abs(a % 10 - b % 10)]),
    { type: 'blocks', tens: Math.floor((a + b) / 10), ones: (a + b) % 10 },
    `십의 자리끼리 ${at}+${bt}=${at + bt}, 일의 자리끼리 ${a % 10}+${b % 10}=${a % 10 + b % 10} → 모두 ${a + b}`);
}
function sub2d2d() {
  const a = ri(31, 99), b = ri(11, a - 10);
  return Q(`${a} − ${b} = ?`, `${a} 빼기 ${b}는?`, choices(a - b, [a - b + 10, a - b - 10, a - b + 1, a - b - 1, a - b + 2]),
    { type: 'line', from: a, steps: [-Math.floor(b / 10) * 10, -(b % 10)].filter(Boolean), max: Math.ceil(a / 10) * 10, min: Math.floor((a - b) / 10) * 10 },
    `${a}에서 ${Math.floor(b / 10) * 10}만큼 뒤로, 다시 ${b % 10}만큼 뒤로 가면 ${a - b}.`);
}
function placeValue3() {
  const h = ri(1, 9), t = ri(0, 9), o = ri(0, 9), n = h * 100 + t * 10 + o;
  return Q(`100이 ${h}개, 10이 ${t}개, 1이 ${o}개인 수는?`, null,
    choices(n, [h * 100 + o * 10 + t, h * 10 + t + o, n + 100, n + 10, h * 100 + t + o]), { type: 'blocks', hundreds: h, tens: t, ones: o },
    `${h * 100} + ${t * 10} + ${o} = ${n}`);
}

// ---------------- lv5 (3학년) ----------------
function mul2x1() {
  const a = ri(12, 49), b = ri(3, 9), t = Math.floor(a / 10) * 10, o = a % 10;
  if (o === 0) return mul2x1();
  return Q(`${a} × ${b} = ?`, `${a} 곱하기 ${b}는?`, choices(a * b, [t * b + o, a * b + b, a * b - b, a * b + 10, t * b + o * b + 10]),
    { type: 'area', a: [t, o], b: [b] }, `넓이를 둘로 나눠요: ${t}×${b}=${t * b}, ${o}×${b}=${o * b} → 합 ${a * b}`);
}
function divide() {
  const d = ri(2, 9), q = ri(2, 9), n = d * q;
  return Q(`${n} ÷ ${d} = ?`, `${n} 나누기 ${d}는?`, choices(q, [q + 1, q - 1, q + 2, d, q * 2].filter(x => x > 0)),
    { type: 'array', r: d, c: q }, `${n}개를 ${d}줄로 똑같이 나누면 한 줄에 ${q}개. ${d}×${q}=${n}`);
}
function divRemain() {
  const d = ri(3, 9), q = ri(2, 9), r = ri(1, d - 1), n = d * q + r;
  const ans = `${q} … ${r}`;
  return Q(`${n} ÷ ${d}의 몫과 나머지는?`, `${n} 나누기 ${d}의 몫과 나머지는?`,
    choices(ans, [`${q + 1} … ${r}`, `${q} … ${r + 1}`, `${q - 1} … ${r + d}`, `${q} … ${d - r}`].filter(s => !s.includes('-'))),
    { type: 'groups', total: n, size: d }, `${d}개씩 묶으면 ${q}묶음, ${r}개가 남아요.`);
}
function fracBasic() {
  const n = ri(3, 8), s = ri(1, n - 1);
  return Q(`색칠한 부분은 전체의 얼마일까요?`, null, choices(frac(s, n), [frac(n - s, n), frac(n, s), frac(s, n + 1), frac(s + 1, n)].filter(x => !x.startsWith('0'))),
    { type: 'fraction', parts: n, shaded: s }, `전체를 똑같이 ${n}로 나눈 것 중 ${s} → ${s}/${n}`);
}
function add3d() {
  const a = ri(120, 599), b = ri(110, 399);
  return Q(`${a} + ${b} = ?`, `${a} 더하기 ${b}는?`, choices(a + b, [a + b + 100, a + b - 10, a + b + 10, a + b - 100, a + b + 1]),
    null, `백의 자리, 십의 자리, 일의 자리끼리 더하고 10이 넘으면 올려요.`);
}

// ---------------- lv6 (4학년) ----------------
function mul2x2() {
  const a = ri(12, 39), b = ri(11, 29);
  if (a % 10 === 0 || b % 10 === 0) return mul2x2();
  const at = Math.floor(a / 10) * 10, ao = a % 10, bt = Math.floor(b / 10) * 10, bo = b % 10;
  return Q(`${a} × ${b} = ?`, `${a} 곱하기 ${b}는?`, choices(a * b, [at * bt + ao * bo, a * b + 10, a * b - 10, a * b + a, a * b - b]),
    { type: 'area', a: [at, ao], b: [bt, bo] },
    `네 조각 넓이를 더해요: ${at * bt} + ${at * bo} + ${ao * bt} + ${ao * bo} = ${a * b}`);
}
function bigNum() {
  const m = ri(1, 9), c = ri(1, 9), n = m * 10000 + c * 1000;
  return Q(`${m}만 ${c}천을 숫자로 쓰면?`, null, choices(n, [m * 1000 + c * 100, m * 100000 + c * 10000, m * 10000 + c * 100, m * 10000 + c * 10000]),
    null, `만은 0이 4개(10000), 천은 0이 3개(1000) → ${n}`);
}
function fracAdd() {
  const d = ri(5, 12), a = ri(1, d - 2), b = ri(1, d - 1 - a);
  return Q(`${frac(a, d)} + ${frac(b, d)} = ?`, null,
    choices(frac(a + b, d), [frac(a + b, d + d), frac(a + b, d * 2), frac(a * b, d), frac(a + b + 1, d)]),
    { type: 'fraction', parts: d, shaded: a, extra: b }, `똑같이 ${d}조각으로 나눈 것끼리는 조각 수만 더해요: ${a}+${b}=${a + b} → ${a + b}/${d}`);
}
function divSplit() {
  const d = ri(2, 6), q1 = ri(1, 3) * 10, q2 = ri(1, 9), n = d * (q1 + q2);
  return Q(`${n} ÷ ${d} = ?`, null, choices(q1 + q2, [q1 + q2 + 1, q1 + q2 - 1, q1 + q2 + 10, q1 + q2 - 10, q1 / 10 + q2]),
    { type: 'area', a: [q1, q2], b: [d], divide: true }, `${n}을 ${d * q1}과 ${d * q2}로 나눠서: ${q1} + ${q2} = ${q1 + q2}`);
}

// ---------------- lv7 (5학년) ----------------
function gcdQ() {
  const g = ri(2, 9), x = ri(1, 5), y = ri(2, 6);
  if (gcd(x, y) !== 1 || x === y) return gcdQ();
  const a = g * x, b = g * y;
  return Q(`${a}와(과) ${b}의 최대공약수는?`, null, choices(g, [1, g * 2, a, b, Math.min(a, b) - 1].filter(v => v !== g)),
    null, `${a} = ${g}×${x}, ${b} = ${g}×${y} → 둘 다 나누어지는 가장 큰 수는 ${g}`);
}
function lcmQ() {
  const a = ri(2, 9), b = ri(2, 12); if (a === b) return lcmQ();
  const l = lcm(a, b);
  return Q(`${a}와(과) ${b}의 최소공배수는?`, null, choices(l, [a * b === l ? l * 2 : a * b, l + a, l + b, gcd(a, b)]),
    { type: 'line', from: 0, hops: [a, b], max: l, min: 0 }, `${a}씩 뛰기와 ${b}씩 뛰기가 처음 만나는 곳: ${l}`);
}
function reduce() {
  const g = ri(2, 6); let a = ri(1, 6), b = ri(a + 1, 9);
  [a, b] = simplify(a, b);
  return Q(`${frac(a * g, b * g)}을(를) 기약분수로 나타내면?`, null,
    choices(frac(a, b), [frac(a * g, b), frac(a, b * g), frac(a + 1, b), frac(a, b + 1), frac(b, a)]),
    { type: 'fraction', parts: b * g, shaded: a * g, regroup: g }, `분자와 분모를 ${g}로 나누면 ${a}/${b}. 크기는 그대로!`);
}
function fracTimesN() {
  const d = ri(3, 9), a = ri(1, d - 1), n = ri(2, 4);
  // 답은 기약분수·대분수로(분모 다른 분수 덧셈·분수÷분수와 같은 꼴). 전에는 '1/1'·'2/1' 같은 답이 나왔다(2026-12-17)
  const ans = mixed(a * n, d);
  return Q(`${frac(a, d)} × ${n} = ?`, null, choices(ans, [frac(a, d * n), mixed(a + n, d), mixed(a * n + 1, d), mixed(a * n, d + 1), mixed(a * n + d, d), mixed(a * n, d * n)]),
    { type: 'fraction', parts: d, shaded: a, times: n }, `${a}/${d}를 ${n}번 더하면 ${a * n}/${d}${ans !== frac(a * n, d) ? ` = ${ans}` : ''}`);
}
function average() {
  const avg = ri(5, 20), arr = [avg - ri(1, 4), avg + ri(1, 4)];
  arr.push(avg * 3 - arr[0] - arr[1]);
  const s = shuffle(arr);
  return Q(`${s.join(', ')}의 평균은?`, null, choices(avg, [avg + 1, avg - 1, avg * 3, avg + 2]),
    null, `모두 더하면 ${avg * 3}, 3으로 나누면 ${avg}. 높은 곳을 깎아 낮은 곳을 채운 높이예요.`);
}

// ---------------- lv8 (6학년) ----------------
function fracDivN() {
  const d = ri(2, 9), a = ri(1, d - 1), n = ri(2, 5);
  const [p, q] = simplify(a, d * n);
  return Q(`${frac(a, d)} ÷ ${n} = ?`, null, choices(frac(p, q), [mixed(a * n, d), frac(a, d + n), frac(n, a * d), frac(p, q + 1), frac(p, q * 2), frac(p + 1, q + 1)]),
    { type: 'fraction', parts: d, shaded: a, divide: n }, `${a}/${d}를 ${n}조각으로 나누면 ${a}/${d * n}${p !== a ? ` = ${p}/${q}` : ''}`);
}
function percent() {
  const [a, b] = pick([[1, 2], [1, 4], [3, 4], [1, 5], [2, 5], [3, 5], [4, 5], [1, 10], [7, 10], [3, 20], [9, 25], [13, 50]]);
  const p = (a / b) * 100;
  return Q(`비율 ${frac(a, b)}을(를) 백분율로 나타내면?`, null, choices(p + '%', [(a * 10) + '%', (p / 10) + '%', (100 - p) + '%', (p + 5) + '%']),
    { type: 'percent', p }, `기준을 100으로 바꾸면: ${a}/${b} = ${p}/100 = ${p}%`);
}
function decMul() {
  const a = ri(1, 9), b = ri(1, 9);
  const ans = dec((a / 10) * (b / 10));
  return Q(`0.${a} × 0.${b} = ?`, null, choices(ans, [dec(a * b / 10), dec(a * b), dec((a + b) / 10), dec(a * b / 1000)]),
    { type: 'percent', p: a * b, grid: [a, b] }, `10×10 칸에서 가로 ${a}줄, 세로 ${b}줄이 겹친 ${a * b}칸 = ${ans}`);
}
function ratioShare() {
  const x = ri(1, 4), y = ri(x + 1, 6), k = ri(2, 6), total = (x + y) * k;
  if (gcd(x, y) !== 1) return ratioShare();
  const ans = `${x * k}과 ${y * k}`;
  return Q(`${total}을(를) ${x} : ${y}로 나누면?`, null,
    choices(ans, [`${y * k}과 ${x * k}`, `${x * 2}과 ${total - x * 2}`, `${total / 2}과 ${total / 2}`, `${x * k + 1}과 ${y * k - 1}`]),
    { type: 'bar', parts: [x, y], total }, `전체를 ${x + y}칸으로 나누면 한 칸에 ${k}. ${x}칸=${x * k}, ${y}칸=${y * k}`);
}
function ratioSimple() {
  const x = ri(1, 5), y = ri(1, 7), g = ri(2, 6);
  if (gcd(x, y) !== 1 || x === y) return ratioSimple();
  return Q(`${x * g} : ${y * g}를 가장 간단한 자연수의 비로 나타내면?`, null,
    choices(`${x} : ${y}`, [`${y} : ${x}`, `${x * 2} : ${y * 2}`, `${x + 1} : ${y}`, `${x} : ${y + 1}`]), null,
    `두 수를 ${g}로 나누면 ${x} : ${y}`);
}

// ================= 생각하는 문제 (2026-12-10) — 문장제·□ 구하기·두 단계·도형 =================
const NAMES = ['민지', '하준', '서아', '도윤', '지우', '시우', '하린', '준호'];
const mixed = (n, d) => { const [a, b] = simplify(n, d); if (b === 1) return String(a); const w = Math.floor(a / b); return w ? `${w} ${a - w * b}/${b}` : `${a}/${b}`; };
const won = n => n.toLocaleString('ko-KR');
// 낱말 뒤 조사: 받침 있으면 a, 없으면 b
const jo = (w, a, b) => { const c = w.charCodeAt(w.length - 1); return w + ((c - 0xac00) % 28 ? a : b); };

// lv3 (1학년)
function wordAdd1() {
  const a = ri(5, 9), b = ri(4, 9), nm = pick(NAMES), th = pick(['구슬', '사탕', '딱지', '스티커']);
  if (Math.random() < 0.5) return Q(`${jo(nm, '이는', '는')} ${th} ${a}개를 가지고 있었는데 ${b}개를 더 받았어요. 모두 몇 개일까요?`, null,
    choices(a + b, nearNums(a + b, { min: 1 })), { type: 'line', from: a, steps: [b], max: 20 }, `${a}에서 ${b}칸 앞으로: ${a} + ${b} = ${a + b}`);
  const t = a + b;
  return Q(`${jo(nm, '이는', '는')} ${th} ${t}개 중에서 ${b}개를 동생에게 주었어요. 남은 것은 몇 개일까요?`, null,
    choices(a, nearNums(a, { min: 0 })), { type: 'line', from: t, steps: [-b], max: 20 }, `${t}에서 ${b}칸 뒤로: ${t} − ${b} = ${a}`);
}
function missingAdd() {
  const a = ri(3, 9), x = ri(3, 9), s = a + x;
  return Math.random() < 0.5
    ? Q(`${a} + □ = ${s}  □는?`, `${a} 더하기 네모는 ${s}. 네모는?`, choices(x, nearNums(x, { min: 1 })), { type: 'line', from: a, steps: [x], max: 20 }, `${a}에서 ${s}까지 몇 칸? ${s} − ${a} = ${x}`)
    : Q(`${s} − □ = ${a}  □는?`, `${s} 빼기 네모는 ${a}. 네모는?`, choices(x, nearNums(x, { min: 1 })), { type: 'line', from: s, steps: [-x], max: 20 }, `${s}에서 ${a}까지 뒤로 몇 칸? ${s} − ${a} = ${x}`);
}
function compareSum() {
  const a = ri(3, 9), b = ri(3, 9), c = ri(3, 9), d = a + b - c + pick([-1, 0, 1]);
  if (d < 1 || d > 12) return compareSum();
  const l = a + b, r = c + d, ans = l > r ? '>' : l < r ? '<' : '=';
  return { text: `${a} + ${b}  ○  ${c} + ${d}`, sub: '○에 알맞은 것은?', choices: ['>', '<', '='], answer: ['>', '<', '='].indexOf(ans), visual: null, explain: `${a} + ${b} = ${l}, ${c} + ${d} = ${r} → ${ans}` };
}

// lv4 (2학년)
function wordMul() {
  const a = ri(3, 9), b = ri(3, 9), th = pick([['상자', '쿠키'], ['봉지', '귤'], ['모둠', '학생'], ['접시', '떡']]);
  return Q(`한 ${th[0]}에 ${jo(th[1], '이', '가')} ${a}${th[1] === '학생' ? '명' : '개'}씩 ${b}${th[0]}에 있어요. ${jo(th[1], '은', '는')} 모두 몇 ${th[1] === '학생' ? '명' : '개'}일까요?`, null,
    choices(a * b, [a + b, a * b + a, a * b - b, a * (b + 1)]), { type: 'array', r: b, c: a }, `${a}개씩 ${b}묶음 → ${a} × ${b} = ${a * b}`);
}
function missingSub2d() {
  const a = ri(41, 95), x = ri(13, a - 11);
  if ((a % 10) >= (x % 10)) return missingSub2d(); // 받아내림이 있는 것만
  const r = a - x;
  return Q(`${a} − □ = ${r}  □는?`, `${a} 빼기 네모는 ${r}. 네모는?`, choices(x, [x + 10, x - 10, a + r, x + 2, x - 2]),
    { type: 'line', from: r, steps: [x], min: Math.floor(r / 10) * 10, max: Math.ceil(a / 10) * 10 }, `${r}에서 ${a}까지 거리 = ${a} − ${r} = ${x}`);
}
function twoStep2() {
  const a = ri(25, 45), off = ri(8, 19), on = ri(6, 15);
  const ans = a - off + on;
  return Q(`버스에 ${a}명이 타고 있었어요. 정류장에서 ${off}명이 내리고 ${on}명이 탔어요. 지금 버스에 탄 사람은 몇 명일까요?`, null,
    choices(ans, [a - off - on, a + off + on, a + off - on, ans + 10, ans - 1]), { type: 'line', from: a, steps: [-off, on], min: Math.floor((a - off) / 10) * 10, max: Math.ceil((a + on) / 10) * 10 },
    `${a} − ${off} = ${a - off}, ${a - off} + ${on} = ${ans}`);
}
function timeCalc() {
  const h = ri(1, 10), m = pick([10, 20, 25, 30, 35, 40, 45, 50]), add = pick([20, 25, 30, 35, 40, 45, 50]);
  const t = h * 60 + m + add, H = Math.floor(t / 60), M = t % 60;
  const fmt = (x, y) => y ? `${x}시 ${y}분` : `${x}시`;
  return Q(`지금은 ${fmt(h, m)}이에요. ${add}분 뒤는 몇 시 몇 분일까요?`, null,
    choices(fmt(H, M), [fmt(h, (m + add) % 100), fmt(H + 1, M), fmt(H, (M + 10) % 60), fmt(h, M)]), null,
    `${m}분 + ${add}분 = ${m + add}분 = 1시간 ${m + add - 60 >= 0 ? m + add - 60 : m + add}분${m + add >= 60 ? '' : '(60분이 안 넘음)'} → ${fmt(H, M)}`);
}

// lv5 (3학년)
function divWord() {
  const d = ri(3, 9), q = ri(4, 9), r = ri(1, d - 1), n = d * q + r;
  if (Math.random() < 0.5) return Q(`학생 ${n}명이 한 대에 ${d}명씩 보트를 타요. 모두 타려면 보트는 적어도 몇 대 필요할까요?`, null,
    choices(q + 1, [q, q + 2, r, q - 1]), { type: 'groups', total: n, size: d }, `${n} ÷ ${d} = ${q} … ${r}. 남은 ${r}명도 타야 하니 ${q} + 1 = ${q + 1}대`);
  return Q(`리본 ${n}cm로 ${d}cm짜리 꽃을 만들어요. 꽃은 몇 개까지 만들 수 있을까요?`, null,
    choices(q, [q + 1, q - 1, r, d]), { type: 'groups', total: n, size: d }, `${n} ÷ ${d} = ${q} … ${r}. 남은 ${r}cm로는 못 만들어요 → ${q}개`);
}
function fracOf() {
  const d = pick([3, 4, 5, 6, 8]), a = ri(1, d - 1), k = ri(2, 6), n = d * k;
  return Q(`${n}의 ${frac(a, d)}은(는) 얼마일까요?`, null, choices(a * k, [k, n - a * k, a * d, a * k + k, a * k + 1, a * k - 1, n]),
    { type: 'bar', parts: [a, d - a], total: n }, `${n}을 ${d}묶음으로 나누면 한 묶음에 ${k}. ${a}묶음은 ${a * k}`);
}
function perimeter() {
  const a = ri(3, 15), b = ri(2, 12);
  if (a === b) return Q(`한 변이 ${a}cm인 정사각형의 네 변 길이의 합은?`, null, choices(`${a * 4}cm`, [`${a * 2}cm`, `${a * a}cm`, `${a * 4 + 2}cm`, `${a * 3}cm`]), null, `${a} × 4 = ${a * 4}`);
  return Q(`가로 ${a}cm, 세로 ${b}cm인 직사각형의 네 변 길이의 합은?`, null,
    choices(`${(a + b) * 2}cm`, [`${a + b}cm`, `${a * b}cm`, `${a * 2 + b}cm`, `${(a + b) * 2 + 2}cm`]), null, `(${a} + ${b}) × 2 = ${(a + b) * 2}`);
}
function mulWord3() {
  const price = pick([350, 450, 600, 750, 800, 1200]), n = ri(3, 7), pay = Math.ceil(price * n / 1000) * 1000 + pick([0, 1000, 2000]);
  const ans = pay - price * n;
  if (ans <= 0) return mulWord3();
  return Q(`${won(price)}원짜리 공책 ${n}권을 사고 ${won(pay)}원을 냈어요. 거스름돈은 얼마일까요?`, null,
    choices(`${won(ans)}원`, [`${won(pay - price)}원`, `${won(price * n)}원`, `${won(ans + 100)}원`, `${won(ans + 1000)}원`]), null,
    `${price} × ${n} = ${price * n}, ${pay} − ${price * n} = ${ans}`);
}

// lv6 (4학년)
function decAdd() {
  const a = ri(11, 89) / 10, b = ri(101, 499) / 100, sub = Math.random() < 0.4;
  const [x, y] = sub ? [Math.max(a, b), Math.min(a, b)] : [a, b];
  const ans = dec(sub ? x - y : x + y);
  return Q(`${x} ${sub ? '−' : '+'} ${y} = ?`, null,
    choices(ans, [dec(sub ? x - y + 0.1 : x + y + 0.1), dec(sub ? x - y - 0.01 : x + y + 1), dec(sub ? Math.abs(x * 10 - y) / 10 : x * 10 / 10 + y * 10 / 100 + 0.9), dec(sub ? x - y + 1 : x + y - 0.1)]), null,
    `소수점을 맞춰 같은 자리끼리 계산해요 → ${ans}`);
}
function fracMixedSub() {
  const d = ri(4, 9), w = ri(2, 4), a = ri(1, d - 2), b = ri(a + 1, d - 1);
  const total = w * d + a - b, ans = mixed(total, d);
  return Q(`${w} ${a}/${d} − ${b}/${d} = ?`, null,
    choices(ans, [mixed(w * d + b - a, d), mixed((w - 1) * d + b - a, d), mixed(total + 1, d), mixed(total - d, d), `${w - 1} ${a}/${d}`]), null,
    `${a}/${d}에서 ${b}/${d}를 뺄 수 없으니 1을 ${d}/${d}로 바꿔요: ${w - 1} ${d + a}/${d} − ${b}/${d} = ${ans}`);
}
function angleTri() {
  const a = ri(30, 85), b = ri(25, 175 - a - 20), c = 180 - a - b;
  if (c <= 10) return angleTri();
  return Q(`삼각형의 두 각이 ${a}°, ${b}°예요. 나머지 한 각은?`, null, choices(`${c}°`, [`${360 - a - b}°`, `${a + b}°`, `${c + 10}°`, `${90 - Math.min(a, b)}°`].filter(x => !x.startsWith('-'))), null,
    `삼각형 세 각의 합은 180° → 180 − ${a} − ${b} = ${c}`);
}
function roundNum() {
  const n = ri(1200, 98990), place = pick([['백', 100], ['천', 1000]]), r = Math.round(n / place[1]) * place[1];
  const up = Math.ceil(n / place[1]) * place[1], down = Math.floor(n / place[1]) * place[1];
  if (n % place[1] === 0) return roundNum();
  return Q(`${won(n)}을(를) 반올림하여 ${place[0]}의 자리까지 나타내면?`, null,
    choices(won(r), [won(r === up ? down : up), won(Math.round(n / (place[1] / 10)) * place[1] / 10), won(r + place[1] * 10), won(r + place[1]), won(r - place[1])]), null,
    `바로 아래 자리 숫자가 5 이상이면 올리고, 4 이하면 버려요 → ${won(r)}`);
}
function mul3x2() {
  const a = ri(112, 489), b = ri(12, 38);
  if (b % 10 === 0) return mul3x2();
  const bt = Math.floor(b / 10) * 10, bo = b % 10;
  return Q(`${a} × ${b} = ?`, null, choices(a * b, [a * bt + bo, a * b + a, a * b - 100, a * bo + a * bt / 10, a * b + 1000]),
    null, `${a} × ${bt} = ${a * bt}, ${a} × ${bo} = ${a * bo} → 합 ${a * b}`);
}

// lv7 (5학년)
function mixedOps() {
  const forms = [
    () => { const a = ri(20, 60), b = ri(2, 9), c = ri(2, 6), d = ri(1, 15); return [`${a} − ${b} × ${c} + ${d}`, a - b * c + d, (a - b) * c + d]; },
    () => { const b = ri(2, 9), c = ri(2, 9), a = ri(2, 9), d = ri(2, 5) * c; return [`${a} × (${b} + ${c}) − ${d}`, a * (b + c) - d, a * b + c - d]; },
    () => { const c = ri(2, 6), q = ri(3, 9), a = c * q, b = ri(1, 9), d = ri(2, 5); return [`${a} ÷ ${c} + ${b} × ${d}`, q + b * d, (q + b) * d]; },
    () => { const a = ri(30, 80), b = ri(2, 6), c = ri(2, 5), d = ri(2, 4); return [`${a} − (${b} + ${c}) × ${d}`, a - (b + c) * d, a - b + c * d]; },
  ];
  const [t, ans, trap] = pick(forms)();
  if (ans < 0) return mixedOps();
  return Q(`${t} = ?`, null, choices(ans, [trap, ans + 2, ans - 1, ans + 10]), null, `괄호 → 곱셈·나눗셈 → 덧셈·뺄셈 순서로 계산하면 ${ans}`);
}
function fracAddDiff() {
  const [b, d] = pick([[2, 3], [3, 4], [2, 5], [4, 6], [3, 5], [4, 5], [6, 8], [2, 7], [3, 8], [5, 6]]);
  const a = ri(1, b - 1), c = ri(1, d - 1), L = lcm(b, d), n = a * (L / b) + c * (L / d);
  if (gcd(a, b) !== 1 || gcd(c, d) !== 1) return fracAddDiff();
  const sub = Math.random() < 0.4 && a * (L / b) > c * (L / d);
  const num = sub ? a * (L / b) - c * (L / d) : n;
  const ans = mixed(num, L);
  return Q(`${frac(a, b)} ${sub ? '−' : '+'} ${frac(c, d)} = ?`, null,
    choices(ans, [frac(sub ? Math.abs(a - c) || 1 : a + c, sub ? Math.abs(b - d) || 1 : b + d), mixed(num + 1, L), frac(sub ? a * d - c : a * d + c, b * d), mixed(num, L * 2)]), null,
    `분모를 ${L}로 같게 해요: ${a * (L / b)}/${L} ${sub ? '−' : '+'} ${c * (L / d)}/${L} = ${num}/${L}${ans !== frac(num, L) ? ` = ${ans}` : ''}`);
}
function areaShape() {
  const k = pick(['tri', 'para', 'trap']);
  if (k === 'tri') { const b = ri(3, 12) * 2, h = ri(3, 12); return Q(`밑변 ${b}cm, 높이 ${h}cm인 삼각형의 넓이는?`, null, choices(`${b * h / 2}cm²`, [`${b * h}cm²`, `${b + h}cm²`, `${(b + h) * 2}cm²`, `${b * h / 2 + h}cm²`]), null, `평행사변형의 절반: ${b} × ${h} ÷ 2 = ${b * h / 2}`); }
  if (k === 'para') { const b = ri(4, 15), h = ri(3, 12), s = h + ri(1, 4); return Q(`밑변 ${b}cm, 높이 ${h}cm, 옆변 ${s}cm인 평행사변형의 넓이는?`, null, choices(`${b * h}cm²`, [`${b * s}cm²`, `${b * h / 2}cm²`, `${(b + s) * 2}cm²`, `${b + h}cm²`]), null, `잘라 옮기면 직사각형: 밑변 × 높이 = ${b * h} (옆변은 쓰지 않아요)`); }
  const a = ri(3, 10), b = a + ri(2, 8), h = ri(2, 6) * 2;
  return Q(`윗변 ${a}cm, 아랫변 ${b}cm, 높이 ${h}cm인 사다리꼴의 넓이는?`, null, choices(`${(a + b) * h / 2}cm²`, [`${(a + b) * h}cm²`, `${a * b}cm²`, `${a * h}cm²`, `${b * h / 2}cm²`]), null, `똑같은 사다리꼴 두 개면 평행사변형: (${a} + ${b}) × ${h} ÷ 2 = ${(a + b) * h / 2}`);
}
function avgMissing() {
  const avg = ri(12, 30), x = avg + ri(-6, 6), y = avg + ri(-6, 6), z = avg + ri(-6, 6), w = avg * 4 - x - y - z;
  if (w <= 0) return avgMissing();
  return Q(`네 수 ${x}, ${y}, ${z}, □의 평균이 ${avg}일 때 □는?`, null, choices(w, [avg, w + 4, w - 4, Math.round((x + y + z) / 3), w + 1, w - 1, avg * 4 - x - y]), null,
    `합계 = 평균 × 개수 = ${avg * 4}, □ = ${avg * 4} − ${x + y + z} = ${w}`);
}
function decTimes() {
  const a = pick([1.25, 2.5, 0.75, 3.2, 1.6, 0.45, 2.4, 0.8]), n = ri(2, 9);
  const ans = dec(a * n);
  return Q(`${a} × ${n} = ?`, null, choices(ans, [dec(a * n * 10), dec(a * n / 10), dec(a + n), dec(a * n + 1)]), null, `${a}를 ${n}번 더한 것과 같아요 → ${ans}`);
}

// lv8 (6학년)
function fracDivFrac() {
  const b = ri(2, 9), d = ri(2, 9), a = ri(1, b - 1), c = ri(1, d - 1);
  if (gcd(a, b) !== 1 || gcd(c, d) !== 1) return fracDivFrac();
  const num = a * d, den = b * c, ans = mixed(num, den);
  return Q(`${frac(a, b)} ÷ ${frac(c, d)} = ?`, null, choices(ans, [mixed(a * c, b * d), mixed(den, num), mixed(a * d + 1, b * c), mixed(a + d, b + c)]), null,
    `나누는 분수를 뒤집어 곱해요: ${a}/${b} × ${d}/${c} = ${num}/${den}${ans !== frac(num, den) ? ` = ${ans}` : ''}`);
}
function decDiv() {
  const d = pick([0.2, 0.4, 0.5, 0.6, 0.8, 1.2, 1.5, 2.5]), q = ri(3, 12), n = dec(d * q);
  return Q(`${n} ÷ ${d} = ?`, null, choices(q, [q * 10, dec(q / 10), q + 1, q - 1]), null, `나누는 수와 나뉘는 수에 똑같이 10을 곱해도 몫은 같아요: ${dec(n * 10)} ÷ ${dec(d * 10)} = ${q}`);
}
function discount() {
  const price = pick([8000, 12000, 15000, 20000, 24000, 36000, 40000, 50000]), p = pick([10, 20, 25, 30, 40]);
  const ans = price * (100 - p) / 100;
  return Q(`${won(price)}원짜리 물건을 ${p}% 할인하면 얼마에 살 수 있을까요?`, null,
    choices(`${won(ans)}원`, [`${won(price * p / 100)}원`, `${won(price - p * 100)}원`, `${won(ans + 1000)}원`, `${won(price - p)}원`]), { type: 'percent', p: 100 - p },
    `${p}% 할인 = ${100 - p}%만 냄: ${price} × ${(100 - p) / 100} = ${ans}`);
}
function proportion() {
  const a = ri(2, 7), b = ri(3, 9), k = ri(2, 6);
  if (gcd(a, b) !== 1 || a === b) return proportion();
  if (Math.random() < 0.5) return Q(`${a} : ${b} = ${a * k} : □  □는?`, null, choices(b * k, [b + k, a * k, b * k + 1, b * (k + 1)]), null, `전항이 ${k}배가 되었으니 후항도 ${k}배: ${b} × ${k} = ${b * k}`);
  const hrs = ri(2, 5), km = ri(40, 90), want = hrs + ri(1, 3);
  return Q(`자동차가 ${hrs}시간 동안 ${km * hrs}km를 달렸어요. 같은 빠르기로 ${want}시간 동안 달리면 몇 km를 갈까요?`, null,
    choices(`${km * want}km`, [`${km * hrs + want}km`, `${km * (want + 1)}km`, `${km * hrs * want}km`, `${km}km`]), null, `1시간에 ${km * hrs} ÷ ${hrs} = ${km}km → ${km} × ${want} = ${km * want}`);
}
function volumeBox() {
  const a = ri(2, 9), b = ri(2, 9), c = ri(2, 9);
  if (Math.random() < 0.5) return Q(`가로 ${a}cm, 세로 ${b}cm, 높이 ${c}cm인 직육면체의 부피는?`, null,
    choices(`${a * b * c}cm³`, [`${a + b + c}cm³`, `${(a * b + b * c + a * c) * 2}cm³`, `${a * b * c + a}cm³`, `${a * b}cm³`]), null, `가로 × 세로 × 높이 = ${a * b * c}`);
  return Q(`한 모서리가 ${a}cm인 정육면체의 겉넓이는?`, null, choices(`${a * a * 6}cm²`, [`${a * a * a}cm²`, `${a * a * 4}cm²`, `${a * 12}cm²`, `${a * a}cm²`]), null, `한 면 ${a * a} × 6면 = ${a * a * 6}`);
}
function circle() {
  const r = ri(2, 10);
  if (Math.random() < 0.5) return Q(`반지름이 ${r}cm인 원의 넓이는? (원주율 3.14)`, null,
    choices(`${dec(r * r * 3.14)}cm²`, [`${dec(r * 2 * 3.14)}cm²`, `${dec(r * 3.14)}cm²`, `${dec(r * r * 3.14 * 2)}cm²`, `${r * r}cm²`]), null, `반지름 × 반지름 × 원주율 = ${r} × ${r} × 3.14 = ${dec(r * r * 3.14)}`);
  return Q(`지름이 ${r * 2}cm인 원의 원주는? (원주율 3.14)`, null,
    choices(`${dec(r * 2 * 3.14)}cm`, [`${dec(r * 3.14)}cm`, `${dec(r * r * 3.14)}cm`, `${dec(r * 4 * 3.14)}cm`, `${r * 2 * 3}cm`]), null, `지름 × 원주율 = ${r * 2} × 3.14 = ${dec(r * 2 * 3.14)}`);
}

export const MATH = [
  [countSmall.bind(null, 5), moreGroup],
  [countSmall.bind(null, 10), nextNum, biggerNum],
  [split10, join10, make10],
  [carryAdd, borrowSub, tensOnes, add2d1d, wordAdd1, wordAdd1, missingAdd, compareSum],
  [timesTable, missingFactor, add2d2d, sub2d2d, placeValue3, wordMul, missingSub2d, twoStep2, timeCalc],
  [mul2x1, divide, divRemain, fracBasic, add3d, divWord, divWord, fracOf, perimeter, mulWord3],
  [mul2x2, bigNum, fracAdd, divSplit, decAdd, fracMixedSub, angleTri, roundNum, mul3x2],
  [gcdQ, lcmQ, reduce, fracTimesN, average, mixedOps, mixedOps, fracAddDiff, fracAddDiff, areaShape, avgMissing, decTimes],
  [fracDivN, percent, decMul, ratioShare, ratioSimple, fracDivFrac, fracDivFrac, decDiv, discount, proportion, volumeBox, circle],
];

export function mathQuestion(lv) {
  const gens = MATH[Math.max(0, Math.min(8, lv))];
  // 아래 단계 복습도 15% 섞기 (lv3 이상)
  const useLower = lv >= 3 && Math.random() < 0.15;
  const g = useLower ? pick(MATH[lv - 1]) : pick(gens);
  const q = g();
  if (q) q.kind = g.name.replace('bound ', '');   // 유형 이름
  return q;
}
