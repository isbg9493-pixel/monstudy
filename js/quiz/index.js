// 과목별 문제 뽑기 통합 — 최근 문제 반복 방지, 잘못 만들어진 문제 걸러내기
import { mathQuestion } from './math.js';
import { engQuestion } from './english.js';
import { korQuestion } from './korean.js';
import { knowQuestion, KNOW_SUBJECTS } from './knowledge.js';
import { pick, fixJosa } from './util.js';

const GEN = { math: mathQuestion, eng: engQuestion, kor: korQuestion };
for (const k of KNOW_SUBJECTS) GEN[k] = lv => knowQuestion(k, lv);
const recent = [];

export function makeQuestion(subj, lv) {
  if (subj === 'any') subj = pick(['math', 'math', 'eng', 'kor', ...KNOW_SUBJECTS]);
  const gen = GEN[subj] || mathQuestion;
  let q = null;
  for (let tries = 0; tries < 12; tries++) {
    const c = gen(lv);
    if (!c || !Array.isArray(c.choices) || c.choices.length < 2 || c.answer < 0) continue;
    const key = subj + '|' + c.text + '|' + (c.say || c.big || '') + '|' + c.choices[c.answer];
    q = { ...c, subj, key, text: fixJosa(c.text), speak: fixJosa(c.speak), explain: fixJosa(c.explain), choices: c.choices.map(fixJosa) };
    if (!recent.includes(key)) break;
  }
  if (!q) q = { subj, key: 'fallback', text: '1 + 1 = ?', choices: ['2', '3', '1', '4'], answer: 0, explain: '1 + 1 = 2' };
  recent.push(q.key); if (recent.length > 30) recent.shift();
  return q;
}
