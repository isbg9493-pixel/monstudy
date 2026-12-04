// 문제 생성기 자동 점검: node tools/check-quiz.mjs
// 단계×과목마다 수천 문제를 만들어 형식 오류와 수학 정답 오류를 찾는다
import { makeQuestion } from '../js/quiz/index.js';
import { renderVisual } from '../js/quiz/visual.js';

let bad = 0, total = 0;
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
      if (q.visual && !renderVisual(q.visual)) errs.push('visual fail');
      if (errs.length) { bad++; if (bad < 25) console.log(subj, lv, errs.join(','), JSON.stringify(q).slice(0, 200)); }
    }
  }
}
console.log(`checked ${total}, bad ${bad}`);
process.exit(bad ? 1 : 0);
