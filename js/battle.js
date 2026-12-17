// 카드 대결 규칙 엔진 — 화면과 분리된 순수 함수 (온라인 두 기기가 같은 결과를 계산)
import { MON, MONS } from './mons.js?v=20261217b';
import { ELEMENTS, RULES } from './levels.js?v=20261217b';

export function cardAtk(id, lv = 1) {
  const m = MON[id]; if (!m) return 0;
  return m.atk + (Math.max(1, lv) - 1) * RULES.LV_ATK;
}
export function typeMult(a, b) {
  const ea = MON[a]?.el, eb = MON[b]?.el;
  if (!ea || !eb || ea === eb) return 1;
  // 20속성: 속성마다 강한 상대가 둘 (levels.js ELEMENTS.beats). 연습 카드는 상성 없음
  if (MON[a].practice || MON[b].practice) return 1;
  if ((ELEMENTS[ea].beats || []).includes(eb)) return RULES.TYPE_ADV;
  if ((ELEMENTS[eb].beats || []).includes(ea)) return RULES.TYPE_DIS;
  return 1;
}
// 🎲 기세 주사위 (2026-12-17): 씨앗·라운드·자리('host'|'guest')로 정해지는 눈 — 온라인 두 기기가 같은 값을 계산한다(Math.random 을 쓰지 않음)
export function dice(seed, round, side) {
  const str = `${seed}|${round}|${side}`;
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
  h ^= h >>> 15; h = Math.imul(h, 2246822507); h ^= h >>> 13; h = Math.imul(h, 3266489909); h ^= h >>> 16;
  return RULES.DICE[(h >>> 0) % RULES.DICE.length];
}
// 카드 하나의 이번 라운드 힘 (roll = 기세 주사위 눈, 없으면 1)
export function power(card, oppCard, ok, roll = 1) {
  return Math.round(cardAtk(card.id, card.lv) * typeMult(card.id, oppCard.id) * (ok ? RULES.ANS_MULT : 1) * (roll || 1) * 10) / 10;
}
// 한 라운드 판정: a,b = {card:{id,lv}, ok:boolean, roll?:주사위 눈}
export function judgeRound(a, b) {
  const pa = power(a.card, b.card, a.ok, a.roll), pb = power(b.card, a.card, b.ok, b.roll);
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

// 컴퓨터 덱 (2026-12-17): 내 카드 한 장 한 장에 맞춘 상대 — 공격력이 그 카드의 ±10%(RULES.AI_BAND)인 카드·레벨을 고른다
// 전에는 덱 합계만 맞춰서, 센 카드 1장 + 약한 카드 2장 덱은 고르게 센 상대를 만나 두 판을 내줬다(레전드를 처음 뽑은 아이가 더 많이 짐)
// 컴퓨터는 레전드(6★)를 안 쓴다. 맞는 카드가 없으면(연습몽) 공격력이 가장 가까운 카드
export function aiDeck(playerDeck) {
  const all = MONS.filter(m => m.r <= 5), used = new Set();
  return playerDeck.map(pc => {
    const t = cardAtk(pc.id, pc.lv), fits = [];
    let near = null;
    for (const m of all) {
      if (used.has(m.id)) continue;
      for (let lv = 1; lv <= RULES.MAX_CARD_LV; lv++) {
        const d = Math.abs(m.atk + (lv - 1) * RULES.LV_ATK - t);
        if (d <= t * RULES.AI_BAND) fits.push({ id: m.id, lv });
        if (!near || d < near.d) near = { id: m.id, lv, d };
      }
    }
    const c = fits.length ? fits[Math.floor(Math.random() * fits.length)] : { id: near.id, lv: near.lv };
    used.add(c.id);
    return c;
  });
}
export const aiPick = hand => hand[Math.floor(Math.random() * hand.length)];
export const aiAnswers = () => Math.random() < RULES.AI_RIGHT;
