// 과목별 문제 뽑기 통합 — 최근 문제 반복 방지, 잘못 만들어진 문제 걸러내기
// 최근에 낸 문제 열쇠를 이 기기에 기억(과목마다 최근 300개) → 다음 날 다시 들어와도 같은 문제가 바로 또 나오지 않게
import { mathQuestion } from './math.js?v=20261217b';
import { engQuestion } from './english.js?v=20261217b';
import { korQuestion } from './korean.js?v=20261217b';
import { knowQuestion, KNOW_SUBJECTS } from './knowledge.js?v=20261217b';
import { pick, fixJosa } from './util.js?v=20261217b';

const GEN = { math: mathQuestion, eng: engQuestion, kor: korQuestion };
for (const k of KNOW_SUBJECTS) GEN[k] = lv => knowQuestion(k, lv);
const BANKED = new Set(KNOW_SUBJECTS);   // 문항 수가 정해진 과목(과학·역사·사회·상식) — 다 돌면 같은 문제가 다시 나온다

const MEM_BASE = 'mq_recent', KEEP = 300;
let MEM_KEY = MEM_BASE, mem = {};
const loadMem = () => { try { mem = JSON.parse(localStorage.getItem(MEM_KEY) || '{}') || {}; } catch { mem = {}; } };
loadMem();
let saveT = 0;
/** 본 문제 기억을 학생별로 (2026-12-17): id = '반.번호'. 전에는 기기 하나에 한 묶음이라 아이패드를 같이 쓰면 남이 본 문제가 내 기억에 섞였다. null 이면 기기 공용 */
export function setQuizUser(id) {
  const k = id ? MEM_BASE + '.' + id : MEM_BASE;
  if (k === MEM_KEY) return;
  clearTimeout(saveT); try { localStorage.setItem(MEM_KEY, JSON.stringify(mem)); } catch { /* 저장 공간 없음 */ }
  MEM_KEY = k; loadMem();
}
function remember(subj, key) {
  const list = mem[subj] || (mem[subj] = []);
  const i = list.indexOf(key);
  if (i >= 0) list.splice(i, 1);
  list.push(key);
  if (list.length > KEEP) list.splice(0, list.length - KEEP);
  clearTimeout(saveT);
  saveT = setTimeout(() => { try { localStorage.setItem(MEM_KEY, JSON.stringify(mem)); } catch { /* 저장 공간 없음 → 이번 접속만 기억 */ } }, 400);
}

/** want(선택) = 유형 이름 모음: 그 유형의 문제를 먼저 찾는다(🎯 약한 유형 더 만나기). 이 단계에서 그 유형이 안 나오면 보통 문제 */
export function makeQuestion(subj, lv, want) {
  if (subj === 'any') subj = pick(['math', 'math', 'eng', 'kor', ...KNOW_SUBJECTS]);
  const gen = GEN[subj] || mathQuestion;
  const seen = new Set(mem[subj] || []);
  let q = null, best = null;
  if (want && want.size) {
    for (let tries = 0; tries < 60; tries++) {
      const c = gen(lv);
      if (!c || !want.has(c.kind) || !Array.isArray(c.choices) || c.choices.length < 2 || c.answer < 0) continue;
      const key = subj + '|' + lv + '|' + c.text + '|' + (c.say || c.big || '') + '|' + (c.passage ? c.passage.slice(0, 12) : '') + '|' + c.choices[c.answer];
      const w = { ...c, subj, key, weak: true, text: fixJosa(c.text), speak: fixJosa(c.speak), explain: fixJosa(c.explain), choices: c.choices.map(fixJosa) };
      if (seen.has(key)) { if (!best || (mem[subj] || []).indexOf(key) < (mem[subj] || []).indexOf(best.key)) best = w; continue; }   // 다 본 문제면 가장 오래전에 본 것
      best = w; break;
    }
    if (best) { best.again = BANKED.has(subj) && seen.has(best.key); remember(subj, best.key); return best; }
  }
  for (let tries = 0; tries < 30; tries++) {
    const c = gen(lv);
    if (!c || !Array.isArray(c.choices) || c.choices.length < 2 || c.answer < 0) continue;
    const key = subj + '|' + lv + '|' + c.text + '|' + (c.say || c.big || '') + '|' + (c.passage ? c.passage.slice(0, 12) : '') + '|' + c.choices[c.answer];
    q = { ...c, subj, key, text: fixJosa(c.text), speak: fixJosa(c.speak), explain: fixJosa(c.explain), choices: c.choices.map(fixJosa) };
    if (!seen.has(key)) { best = q; break; }
    // 모두 본 문제라면 가장 오래전에 본 것을 고름
    if (!best || (mem[subj] || []).indexOf(key) < (mem[subj] || []).indexOf(best.key)) best = q;
  }
  q = best || q;
  if (!q) q = { subj, key: 'fallback', text: '1 + 1 = ?', choices: ['2', '3', '1', '4'], answer: 0, explain: '1 + 1 = 2' };
  q.again = BANKED.has(subj) && seen.has(q.key);   // 🔁 문제은행 과목에서 전에 본 문제 — 별사탕은 2개마다(app.js, RULES.AGAIN_EVERY)
  remember(subj, q.key);
  return q;
}
