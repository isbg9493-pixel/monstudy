// 카드 대결 규칙 엔진 — 화면과 분리된 순수 함수 (온라인 두 기기가 같은 결과를 계산)
import { MON, MONS } from './mons.js?v=20261210d';
import { ELEMENTS, RULES } from './levels.js?v=20261210d';

export function cardAtk(id, lv = 1) {
  const m = MON[id]; if (!m) return 0;
  return m.atk + (Math.max(1, lv) - 1) * RULES.LV_ATK;
}
export function typeMult(a, b) {
  const ea = MON[a]?.el, eb = MON[b]?.el;
  if (!ea || !eb || ea === eb) return 1;
  // 20속성: 속성마다 강한 상대가 둘 (levels.js ELEMENTS.beats). 연습 카드는 상성 없음
  if (MON[a].practice || MON[b].practice) return 1;
  if ((ELEMENTS[ea].beats || []).includes(eb)) return 1.5;
  if ((ELEMENTS[eb].beats || []).includes(ea)) return 0.75;
  return 1;
}
// 카드 하나의 이번 라운드 힘
export function power(card, oppCard, ok) {
  return Math.round(cardAtk(card.id, card.lv) * typeMult(card.id, oppCard.id) * (ok ? 1.5 : 1) * 10) / 10;
}
// 한 라운드 판정: a,b = {card:{id,lv}, ok:boolean}
export function judgeRound(a, b) {
  const pa = power(a.card, b.card, a.ok), pb = power(b.card, a.card, b.ok);
  return { pa, pb, win: pa > pb ? 'A' : pb > pa ? 'B' : 'D' };
}
// 경기 전체: rounds = [{win,pa,pb}]
export function matchState(rounds) {
  const a = rounds.filter(r => r.win === 'A').length, b = rounds.filter(r => r.win === 'B').length;
  let over = a >= 2 || b >= 2 || rounds.length >= 3, winner = null;
  if (over) {
    if (a !== b) winner = a > b ? 'A' : 'B';
    else {
      const sa = rounds.reduce((s, r) => s + r.pa, 0), sb = rounds.reduce((s, r) => s + r.pb, 0);
      winner = sa > sb ? 'A' : sb > sa ? 'B' : 'D';
    }
  }
  return { a, b, over, winner };
}

// 컴퓨터 덱: 플레이어 덱 공격력 합 ±10% 안에서 고르기
export function aiDeck(playerDeck) {
  const target = playerDeck.reduce((s, c) => s + cardAtk(c.id, c.lv), 0);
  let best = null;
  // 컴퓨터는 레전드(6★)를 안 씀. 내 카드 평균보다 훨씬 센 카드는 처음부터 뺀다 —
  // 아무 카드나 뽑으면 약한 덱(처음 받은 1★ 카드들)은 400번을 뽑아도 비슷한 덱이 안 나와 30% 넘게 센 상대를 만났다(2026-12-10)
  const all = MONS.filter(m => m.r <= 5), cap = (target / 3) * 1.15;
  let pool = all.filter(m => m.atk <= cap);
  if (pool.length < 9) pool = [...all].sort((x, y) => x.atk - y.atk).slice(0, 12);
  for (let t = 0; t < 400; t++) {
    const ids = []; while (ids.length < 3) { const m = pool[Math.floor(Math.random() * pool.length)]; if (!ids.includes(m.id)) ids.push(m.id); }
    const deck = ids.map(id => ({ id, lv: 1 }));
    // 레벨로 미세 조정
    let sum = deck.reduce((s, c) => s + cardAtk(c.id, c.lv), 0);
    for (const c of deck) while (sum < target * 0.95 && c.lv < RULES.MAX_CARD_LV) { c.lv++; sum += RULES.LV_ATK; }
    const diff = Math.abs(sum - target);
    if (!best || diff < best.diff) best = { deck, diff };
    if (diff <= target * 0.1) break;
  }
  return best.deck;
}
export const aiPick = hand => hand[Math.floor(Math.random() * hand.length)];
export const aiAnswers = () => Math.random() < 0.7;
