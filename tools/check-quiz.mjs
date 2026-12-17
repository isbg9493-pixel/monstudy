// 문제 생성기 자동 점검: node tools/check-quiz.mjs
// 단계×과목마다 수천 문제를 만들어 형식 오류와 수학 정답 오류를 찾는다
// 2026-12-17 더한 검사:
//   · 수학 — 'a ○ b = ?' 꼴이면 분수·대분수·소수도 직접 계산해 정답과 견줌(전에는 자연수 식만) · 값이 정답과 같은 오답(1/3 과 2/6) · 'n/1' 꼴 답
//   · 모든 과목 — 숫자 뒤 조사('9은'·'9과'·'와(과)' 가 그대로 남음)
//   · 영어 — 빈칸 글자 문제에서 다른 보기도 낱말이 되는 경우(ho_se: house·horse)
//   · 문제은행 — 문항마다 단원 태그 · 같은 문제 글 · 오답 3개 · 5~6학년 구간 100문항 이상 · 정답만 유난히 긴 문항 비율
import { makeQuestion, setQuizUser } from '../js/quiz/index.js';
import { renderVisual } from '../js/quiz/visual.js';

// 본 문제 기억(localStorage)을 흉내 — 학생별 기억 검사에 씀
const _ls = new Map();
globalThis.localStorage ??= { getItem: k => (_ls.has(k) ? _ls.get(k) : null), setItem: (k, v) => _ls.set(k, String(v)), removeItem: k => _ls.delete(k) };
let bad = 0, total = 0;
// 수 글 → [분자, 분모] ('3/4' · '1 2/5' · '0.75' · '12')
const rat = t => {
  t = String(t).trim(); let m;
  if ((m = t.match(/^(\d+) (\d+)\/(\d+)$/))) return [+m[1] * +m[3] + +m[2], +m[3]];
  if ((m = t.match(/^(\d+)\/(\d+)$/))) return [+m[1], +m[2]];
  if ((m = t.match(/^(\d+)\.(\d+)$/))) return [+(m[1] + m[2]), 10 ** m[2].length];
  return /^\d+$/.test(t) ? [+t, 1] : null;
};
const same = (a, b) => a && b && a[1] && b[1] && a[0] * b[1] === b[0] * a[1];
const evalRat = t => {
  const m = t.match(/^(\d+(?: \d+\/\d+|\/\d+|\.\d+)?) ([+−×÷]) (\d+(?: \d+\/\d+|\/\d+|\.\d+)?) = \?$/);
  if (!m) return null;
  const a = rat(m[1]), b = rat(m[3]); if (!a || !b) return null;
  return { '+': [a[0] * b[1] + b[0] * a[1], a[1] * b[1]], '−': [a[0] * b[1] - b[0] * a[1], a[1] * b[1]], '×': [a[0] * b[0], a[1] * b[1]], '÷': [a[0] * b[1], a[1] * b[0]] }[m[2]];
};
const blanks = {};   // 영어 빈칸 글자: 모양 → 나온 정답들
let ratChecked = 0;
const evalMath = t => {
  // "a + b = ?" 꼴만 직접 계산해서 검증
  const m = t.match(/^(\d+) ([+−×÷]) (\d+) = \?$/);
  if (!m) return null;
  const a = +m[1], b = +m[3];
  return { '+': a + b, '−': a - b, '×': a * b, '÷': a / b }[m[2]];
};
for (const subj of ['math', 'eng', 'kor', 'sci', 'hist', 'soc', 'gen']) {
  for (let lv = 0; lv <= 8; lv++) {
    for (let i = 0; i < 1500; i++) {
      total++;
      const q = makeQuestion(subj, lv);
      const errs = [];
      if (q.key === 'fallback') errs.push('fallback');
      if (new Set(q.choices).size !== q.choices.length) errs.push('dup choices');
      if (q.choices.length < 2) errs.push('few choices');
      if (q.choices.some(c => c === 'undefined' || c === 'NaN' || /Infinity/.test(c))) errs.push('bad choice');
      if (q.answer < 0 || q.answer >= q.choices.length) errs.push('answer idx');
      if (subj === 'math' && !(lv <= 1 && q.choices.length === 2) && q.choices.length < 3) errs.push('math few choices');
      const v = evalMath(q.text);
      if (v !== null && String(v) !== q.choices[q.answer]) errs.push(`wrong answer ${v}`);
      if (subj === 'math') {
        const right = rat(q.choices[q.answer]), want = evalRat(q.text);
        if (want) { ratChecked++; if (!right || !same(want, right)) errs.push(`wrong answer (계산 ${want[0]}/${want[1]})`); }
        if (right && q.choices.some((c, k) => k !== q.answer && same(rat(c), right))) errs.push('값이 정답과 같은 오답');
        if (/^\d+\/1$/.test(q.choices[q.answer])) errs.push('n/1 꼴 정답');
      }
      for (const t of [q.text, q.explain, ...q.choices]) if (typeof t === 'string' && (/\d(은\(는\)|이\(가\)|을\(를\)|와\(과\))/.test(t) || /(^|[^\d./])\d*[2459](은|을|과|으로)(?![가-힣])/.test(t) || /(^|[^\d./])\d*[013678](는|를|와)(?![가-힣])/.test(t) || /(^|[^\d./])\d*[036]로(?![가-힣])/.test(t) || /(^|[^\d./])\d*[178]으로(?![가-힣])/.test(t))) { errs.push('숫자 뒤 조사: ' + t.slice(0, 40)); break; }
      if (subj === 'eng' && /빈칸에 들어갈 글자/.test(q.text)) { const k = q.text.split(' ')[0]; (blanks[k] ??= { ans: new Set(), qs: [] }).ans.add(q.choices[q.answer]); if (blanks[k].qs.length < 400) blanks[k].qs.push(q); }
      if (q.visual && !renderVisual(q.visual)) errs.push('visual fail');
      if (errs.length) { bad++; if (bad < 25) console.log(subj, lv, errs.join(','), JSON.stringify(q).slice(0, 200)); }
    }
  }
}
// 영어 빈칸: 같은 모양(ho_se)에 정답이 둘(u·r)이면, 한 문제에 둘이 같이 보기로 나오면 안 된다
for (const [k, o] of Object.entries(blanks)) if (o.ans.size > 1) for (const q of o.qs) if (q.choices.some((c, i) => i !== q.answer && o.ans.has(c))) { bad++; console.log('eng 빈칸에 답이 둘', k, q.choices.join(',')); break; }
// 본 문제 기억: 학생별로 따로 · 문제은행 과목만 '전에 본 문제(again)' 표시 · 한 바퀴 돌기 전에는 안 겹침
{
  setQuizUser('check.1');
  const keys = new Set(); let early = 0, late = 0, mathAgain = 0;
  for (let i = 0; i < 400; i++) { const q = makeQuestion('sci', 7); if (i < 100 && (q.again || keys.has(q.key))) early++; if (i >= 300 && q.again) late++; keys.add(q.key); }
  for (let i = 0; i < 300; i++) if (makeQuestion('math', 7).again) mathAgain++;
  setQuizUser('check.2');
  const fresh = [...Array(50)].filter(() => makeQuestion('sci', 7).again).length;
  setQuizUser('check.1');
  const back = [...Array(20)].filter(() => makeQuestion('sci', 7).again).length;
  setQuizUser(null);
  const errs = [];
  if (early) errs.push('처음 100문제 안에 같은 문제가 나옴 ' + early);
  if (late < 90) errs.push('다 돈 뒤에는 again 이어야 함 ' + late + '/100');
  if (mathAgain) errs.push('수학은 again 을 붙이지 않음 ' + mathAgain);
  if (fresh) errs.push('다른 학생은 처음 보는 문제여야 함 ' + fresh);
  if (back < 18) errs.push('돌아온 학생은 기억이 남아 있어야 함 ' + back + '/20');
  console.log(`본 문제 기억: 과학 5학년 서로 다른 문제 ${keys.size}개 · 다른 학생 again ${fresh} · 돌아온 학생 again ${back}/20`);
  if (errs.length) { bad += errs.length; errs.forEach(e => console.log('  ✗', e)); }
}
// 문제은행
{
  const { KNOW_BANK } = await import('../js/quiz/knowledge.js');
  const { KIND } = await import('../js/quiz/kinds.js');
  const { kindOf } = await import('../js/quiz/knowledge.js');
  for (const [subj, bands] of Object.entries(KNOW_BANK)) {
    const all = bands.flat(), seen = new Set(), errs = [];
    for (const it of all) {
      if (!it.tag || !(KIND[subj] || {})[kindOf(subj, it.tag)]) errs.push('단원 태그 없음·이름표 없음: ' + it[0]);
      if (seen.has(it[0])) errs.push('같은 문제 글: ' + it[0]); seen.add(it[0]);
      if (!Array.isArray(it[2]) || it[2].length < 3 || new Set(it[2]).size !== it[2].length || it[2].includes(it[1])) errs.push('오답 3개·겹침: ' + it[0]);
    }
    if (bands[3].length < 100) errs.push('5~6학년 구간이 100문항이 안 됨: ' + bands[3].length);
    // 정답만 유난히 긴 문항(가장 긴 오답의 1.35배 넘고 3글자 넘게 김) — 이름이 답인 문항 때문에 0 은 아니지만 15%를 넘기지 않는다
    const long = all.filter(it => { const mx = Math.max(...it[2].map(w => w.length)); return it[1].length >= mx * 1.35 && it[1].length - mx >= 3; }).length;
    if (long / all.length > 0.15) errs.push('정답만 유난히 긴 문항이 많음: ' + long + '/' + all.length);
    console.log(`은행 ${subj}: ${bands.map(b => b.length).join('/')} · 정답만 긴 문항 ${long}`);
    if (errs.length) { bad += errs.length; errs.slice(0, 8).forEach(e => console.log('  ✗', e)); }
  }
}
console.log(`checked ${total}, bad ${bad} (수학 식 직접 계산 ${ratChecked})`);
process.exit(bad ? 1 : 0);
