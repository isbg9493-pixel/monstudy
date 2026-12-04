// 수학 문제 생성기 — 수는 움직이고(수직선), 곱셈은 넓이이고, 분수는 나눈 것
import { ri, pick, choices, nearNums, gcd, lcm, simplify, frac, dec, shuffle } from './util.js';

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
  let [p, q] = simplify(a * n, d);
  const ans = frac(p, q);
  return Q(`${frac(a, d)} × ${n} = ?`, null, choices(ans, [frac(a * n, d * n), frac(a, d * n), frac(a + n, d), frac(p + 1, q)]),
    { type: 'fraction', parts: d, shaded: a, times: n }, `${a}/${d}를 ${n}번 더하면 ${a * n}/${d}${a * n !== p ? ` = ${ans}` : ''}`);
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
  return Q(`${frac(a, d)} ÷ ${n} = ?`, null, choices(frac(p, q), [frac(a * n, d), frac(a, d + n), frac(n, a * d), frac(p, q + 1)]),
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

export const MATH = [
  [countSmall.bind(null, 5), moreGroup],
  [countSmall.bind(null, 10), nextNum, biggerNum],
  [split10, join10, make10],
  [carryAdd, borrowSub, tensOnes, add2d1d],
  [timesTable, missingFactor, add2d2d, sub2d2d, placeValue3],
  [mul2x1, divide, divRemain, fracBasic, add3d],
  [mul2x2, bigNum, fracAdd, divSplit],
  [gcdQ, lcmQ, reduce, fracTimesN, average],
  [fracDivN, percent, decMul, ratioShare, ratioSimple],
];

export function mathQuestion(lv) {
  const gens = MATH[Math.max(0, Math.min(8, lv))];
  // 아래 단계 복습도 20% 섞기 (lv3 이상)
  const useLower = lv >= 3 && Math.random() < 0.2;
  const g = useLower ? pick(MATH[lv - 1]) : pick(gens);
  return g();
}
