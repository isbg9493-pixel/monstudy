// 문제 생성 공용 도구
export const ri = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
export const pick = arr => arr[Math.floor(Math.random() * arr.length)];
export const shuffle = arr => {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
};
export const gcd = (a, b) => (b ? gcd(b, a % b) : Math.abs(a));
export const lcm = (a, b) => (a / gcd(a, b)) * b;

// 보기 글 → 수 값 ('3/4' · '1 2/5' · '0.75' · '12'), 수가 아니면 null
export function numVal(s) {
  s = String(s).trim(); let m;
  if ((m = s.match(/^(\d+) (\d+)\/(\d+)$/))) return +m[1] + m[2] / m[3];
  if ((m = s.match(/^(\d+)\/(\d+)$/))) return +m[2] ? m[1] / m[2] : null;
  return /^\d+(\.\d+)?$/.test(s) ? +s : null;
}
// 정답 + 오답 후보 → 중복 없는 보기 n개 (정답 위치 무작위)
// 2026-12-17: 글은 달라도 값이 정답과 같은 오답(1/3 과 2/6)은 뺀다 — 맞게 계산하고도 틀렸다고 나왔다
export function choices(correct, wrongs, n = 4) {
  const c = String(correct), cv = numVal(c);
  const pool = [];
  for (const w of wrongs) {
    const s = String(w), v = cv === null ? null : numVal(s);
    if (v !== null && Math.abs(v - cv) < 1e-9) continue;
    if (s !== c && !pool.includes(s) && s !== '' && s !== 'NaN' && !s.startsWith('-')) pool.push(s);
  }
  const list = shuffle([c, ...shuffle(pool).slice(0, n - 1)]);
  return { choices: list, answer: list.indexOf(c) };
}

// 숫자 정답 주변 오답
export function nearNums(n, opts = {}) {
  const { min = 0, step = 1 } = opts;
  const cand = [n + step, n - step, n + 2 * step, n - 2 * step, n + 10 * step, n - 10 * step, n + 3 * step];
  const s = String(n);
  if (s.length === 2 && s[0] !== s[1] && s[1] !== '0') cand.unshift(+(s[1] + s[0])); // 자리 바꿈 실수
  return cand.filter(x => x >= min && x !== n);
}

// 분수 문자열
export const frac = (a, b) => `${a}/${b}`;
export function simplify(a, b) { const g = gcd(a, b); return [a / g, b / g]; }

// 소수 계산 반올림 (부동소수 오차 제거)
export const dec = x => String(Math.round(x * 10000) / 10000);

// 숫자 뒤 조사 바로잡기: "7가" → "7이", "2과" → "2와", 분수 a/b는 분자(마지막에 읽는 수) 기준
const JOSA = { '은': ['은', '는'], '는': ['은', '는'], '이': ['이', '가'], '가': ['이', '가'], '을': ['을', '를'], '를': ['을', '를'], '과': ['과', '와'], '와': ['과', '와'] };
const HAS_B = d => '013678'.includes(d); // 영 일 삼 육 칠 팔 (십·백·천도 0으로 끝남). 구(9)는 받침이 없다 — 2026-12-17 전에는 '29은'·'9과'로 나왔음
export function fixJosa(str) {
  if (typeof str !== 'string') return str;
  return str.replace(/(\d+)(\/\d+)?(은\(는\)|이\(가\)|을\(를\)|와\(과\)|으로|은|는|이|가|을|를|과|와|로)(?![가-힣])/g, (m, a, b, j) => {
    const last = a[a.length - 1];
    // '로/으로': 받침이 없거나 ㄹ 받침(일·칠·팔)이면 '로', 그 밖의 받침(영·삼·육)이면 '으로' — '3로 나눈'·'1 : 3로' 가 나왔음(2026-12-17)
    if (j === '로' || j === '으로') return a + (b || '') + ('036'.includes(last) ? '으로' : '로');
    const pair = JOSA[j[0]];
    return a + (b || '') + pair[HAS_B(last) ? 0 : 1];
  });
}
