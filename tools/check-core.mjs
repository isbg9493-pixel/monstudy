// 🧪 몽몽 카드섬 — 규칙·데이터 검사 (화면 없음, 2026-12-10)
//   실행: node tools/check-core.mjs      (준비물 없음)
// 무엇을 보나
//   ① 몽몽이 600장: 번호·그림 파일·속성마다 성급 수·진화 줄·공격력 띠·옛 번호 표
//   ② 속성 20개 상성: 강한 상대 둘, 서로 물고 물리지 않음, 약한 상대도 둘씩
//   ③ 대결 규칙: 공격력·상성·정답 배수·라운드 판정·경기 끝·컴퓨터 덱
//   ④ 저장: 옛 번호 옮기기·이상한 값 다듬기·날짜 바뀌면 하루 기록 새로·저장했다 읽어도 그대로·이 기기 저장(로컬 모드)
import { existsSync } from 'fs';

// store.js 는 window·localStorage 를 쓴다 → 아주 작은 대역
const mem = new Map();
globalThis.localStorage = { getItem: k => (mem.has(k) ? mem.get(k) : null), setItem: (k, v) => mem.set(k, String(v)), removeItem: k => mem.delete(k) };
globalThis.window = { addEventListener() {} };

const { MONS, MON, GACHA_POOL, EL_ORDER, OLD_ID, PRACTICE } = await import('../js/mons.js');
const { RULES, RARITY, ELEMENTS, SUBJ_KEYS, WONRI, beats, weakTo, today } = await import('../js/levels.js');
const B = await import('../js/battle.js');
const store = await import('../js/store.js');

let pass = 0, fail = 0;
const ok = (c, msg, more) => { if (c) { pass++; console.log('  ✓ ' + msg); } else { fail++; console.log('  ✗ ' + msg + (more ? ' — ' + more : '')); } };
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

/* ═════════ ① 몽몽이 ═════════ */
console.log('① 몽몽이 600장');
{
  ok(MONS.length === 600 && new Set(MONS.map(m => m.id)).size === 600, '600장(계열 180×3 + 레전드 20×3), 번호가 겹치지 않음 (' + MONS.length + ')');
  ok(EL_ORDER.length === 20 && same([...EL_ORDER].sort(), Object.keys(ELEMENTS).sort()), '속성 20개가 levels.js 와 같음');
  const need = { 1: 3, 2: 2, 3: 2, 4: 1, 5: 1, 6: 1 }, badEl = [];
  for (const el of EL_ORDER) {
    const base = MONS.filter(m => m.el === el && m.stage <= 1), cnt = {};
    base.forEach(m => (cnt[m.r] = (cnt[m.r] || 0) + 1));
    if (base.length !== 10 || !same(cnt, need)) badEl.push(el + JSON.stringify(cnt));
  }
  ok(!badEl.length, '속성마다 1★3·2★2·3★2·4★1·5★1·👑6★1', badEl.join(' '));
  ok(GACHA_POOL.length === 200 && GACHA_POOL.every(m => m.stage <= 1), '뽑기 풀 200종(1단계 180 + 레전드 20)');
  ok(Object.keys(RULES.RARITY_W).every(r => GACHA_POOL.some(m => m.r === +r)), '뽑기 확률표의 모든 성급에 뽑을 카드가 있음');
  const noImg = [...new Set(MONS.map(m => m.img))].filter(p => !existsSync(new URL('../' + p, import.meta.url)));
  ok(!noImg.length && new Set(MONS.map(m => m.img)).size === 200, '그림 200장이 모두 파일로 있음', noImg.slice(0, 5).join(' '));
  ok(existsSync(new URL('../' + PRACTICE.img, import.meta.url)) && MON.p0 === PRACTICE, '연습몽 카드·그림');
  // 진화 줄: 다음·이전이 서로 맞고, 성급은 그대로, 공격력은 오름
  const badLine = MONS.filter(m => (m.next && (!MON[m.next] || MON[m.next].prev !== m.id || MON[m.next].r !== m.r || MON[m.next].atk <= m.atk || MON[m.next].stage !== (m.stage || 1) + 1)) || (m.prev && !MON[m.prev]));
  ok(!badLine.length, '진화 줄: 다음·이전 연결, 성급 그대로, 공격력이 커짐', badLine.slice(0, 3).map(m => m.id).join(' '));
  ok(MONS.filter(m => m.stage === 3).every(m => !m.next) && MONS.filter(m => m.r < 6).every(m => m.stage >= 1), '3단계가 끝 · 1~5★ 은 1~3단계');
  { // 👑 레전드 각성(2026-12-17): 레전드(단계 값 0) → 각성(2) → 초월(3), 값은 AWAKEN_DUST, 끝까지 키우면 5★ 대장보다 조금 세고 처음엔 4★ 정답을 못 이김
    const L = MONS.filter(m => m.r === 6), base = L.filter(m => m.stage === 0), top = L.filter(m => m.stage === 3);
    ok(L.length === 60 && base.length === 20 && top.length === 20 && L.every(m => m.halo && [0, 2, 3].includes(m.stage)) && base.every(m => MON[m.next]?.stage === 2 && MON[MON[m.next].next]?.stage === 3 && MON[m.next].name === '각성 ' + m.name && MON[MON[m.next].next].name === '초월 ' + m.name), '레전드 20 × (레전드·각성·초월) — 이름·연결');
    ok(RULES.AWAKEN_DUST[0] > 0 && RULES.AWAKEN_DUST[2] > RULES.AWAKEN_DUST[0] && RULES.EVOLVE_DUST[1] > 0 && RULES.EVOLVE_DUST[2] > 0, '각성·진화 별가루 값');
    const lv5 = m => m.atk + (RULES.MAX_CARD_LV - 1) * RULES.LV_ATK, best5 = Math.max(...MONS.filter(m => m.r === 5).map(lv5));
    ok(Math.min(...top.map(lv5)) > best5 && Math.max(...top.map(lv5)) <= best5 * 1.1, '초월 Lv5 가 5★ 대장 Lv5 보다 조금 셈 (' + Math.min(...top.map(lv5)) + '~' + Math.max(...top.map(lv5)) + ' > ' + best5 + ')');
    const best4 = Math.max(...GACHA_POOL.filter(m => m.r === 4).map(m => m.atk)), best3 = Math.max(...GACHA_POOL.filter(m => m.r === 3).map(m => m.atk));
    ok(Math.max(...base.map(m => m.atk)) < best3 * RULES.ANS_MULT && Math.max(...base.map(m => m.atk)) < best4 * RULES.ANS_MULT * RULES.DICE[0] / RULES.DICE.at(-1), '레전드 Lv1 이 틀리면 3★·4★ 정답을 못 이김(주사위가 나빠도 4★ 은 이김)');
  }
  const band = { 1: [10, 11], 2: [12, 13], 3: [14, 15], 4: [16, 17], 5: [20, 21], 6: [24, 25] };
  ok(GACHA_POOL.every(m => m.atk >= band[m.r][0] && m.atk <= band[m.r][1]), '기본 공격력이 성급 띠 안');
  // 진화를 해도 윗성급 기본 카드보다 터무니없이 세지지 않는지(3단계 1★ < 레전드)
  ok(MONS.every(m => m.name && m.desc && m.name.length <= 12), '이름·설명이 모두 있음');
  const names = GACHA_POOL.map(m => m.name), dup = names.filter((n, i) => names.indexOf(n) !== i);
  ok(!dup.length, '기본 이름이 겹치지 않음', dup.join(' '));
  const badOld = Object.entries(OLD_ID).filter(([o, n]) => !MON[n] || MON[o]);
  ok(Object.keys(OLD_ID).length > 100 && !badOld.length, '옛 번호 표: 모두 지금 있는 카드로 가고, 옛 번호가 지금 번호와 안 겹침 (' + Object.keys(OLD_ID).length + '개)', badOld.slice(0, 5).join(' '));
  { // 코드에 박아 둔 카드 번호(놀이 '몽몽 합치기' 단계·연습몽 등)가 지금 있는 카드인지 — 그림판을 바꿀 때 옛 번호가 남아 빈 그림이 나왔다
    globalThis.document ??= { createElement: () => ({ getContext: () => null }) };
    const { LADDER } = await import('../js/games.js');
    const missing = LADDER.filter(id => !MON[id]);
    ok(LADDER.length === 11 && new Set(LADDER).size === 11 && !missing.length && LADDER.every(id => existsSync(new URL('../' + MON[id].img, import.meta.url))), '몽몽 합치기 11단계 카드가 모두 있고 그림이 있음', missing.join(' '));
  }
  ok(Object.values(WONRI.LINE_EL || {}).every(el => ELEMENTS[el]) && Object.keys(WONRI.CAP_RARITY_W).every(r => +r >= 3 && GACHA_POOL.some(m => m.r === +r)), '원리 캡슐: 노선 속성이 있고 3★ 이상만');
}

/* ═════════ ② 상성 ═════════ */
console.log('② 속성 상성');
{
  const els = Object.keys(ELEMENTS);
  ok(els.every(e => ELEMENTS[e].beats.length === 2 && new Set(ELEMENTS[e].beats).size === 2 && ELEMENTS[e].beats.every(b => ELEMENTS[b] && b !== e)), '속성마다 강한 상대가 둘(자기 자신·없는 속성 아님)');
  const mutual = els.flatMap(a => ELEMENTS[a].beats.filter(b => beats(b, a)).map(b => a + '↔' + b));
  ok(!mutual.length, '서로 강한 짝이 없음(둘 다 ×1.5 가 되는 일 없음)', mutual.join(' '));
  const weak = els.map(e => weakTo(e).length);
  ok(Math.min(...weak) === 2 && Math.max(...weak) === 2, '모든 속성에 약한 상대도 꼭 둘 (2026-12-17 — 전에는 1~3개) — ' + Math.min(...weak) + '~' + Math.max(...weak));
  ok(els.every(e => /^#[0-9a-f]{6}$/i.test(ELEMENTS[e].color) && ELEMENTS[e].name && ELEMENTS[e].icon), '속성 이름·그림·색');
  ok(Object.keys(RARITY).length === 6 && same(Object.keys(RULES.RARITY_W), Object.keys(RULES.DUST_DUP)) && Object.values(RULES.RARITY_W).reduce((a, b) => a + b) === 100, '성급 6개 · 뽑기 확률 합 100 · 별가루 표');
}

/* ═════════ ③ 대결 ═════════ */
console.log('③ 대결 규칙');
{
  const el = e => GACHA_POOL.find(m => m.el === e && m.r === 1).id;
  const f = el('fire'), l = el('leaf'), w = el('water'), st = el('star');
  ok(B.cardAtk(f, 1) === MON[f].atk && B.cardAtk(f, 3) === MON[f].atk + 2 * RULES.LV_ATK && B.cardAtk('없음') === 0 && B.cardAtk(f, 0) === MON[f].atk, '공격력: 레벨마다 +' + RULES.LV_ATK + ', 없는 카드 0');
  const { TYPE_ADV: TA, TYPE_DIS: TD, ANS_MULT: AM, DICE } = RULES;
  ok(B.typeMult(f, l) === TA && B.typeMult(l, f) === TD && B.typeMult(f, st) === 1 && B.typeMult(f, f) === 1, '상성: 유리 ' + TA + ' · 불리 ' + TD + ' · 그 밖 1');
  ok(B.typeMult('p0', MONS.find(m => weakTo('star').includes(m.el)).id) === 1 && B.typeMult(MONS.find(m => weakTo('star').includes(m.el)).id, 'p0') === 1, '연습몽은 상성 없음');
  const A = { id: f, lv: 1 }, L = { id: l, lv: 1 }, W = { id: w, lv: 1 };
  ok(B.power(A, L, true) === Math.round(MON[f].atk * TA * AM * 10) / 10 && B.power(A, W, false) === Math.round(MON[f].atk * TD * 10) / 10 && B.power(A, L, true, 1.1) === Math.round(MON[f].atk * TA * AM * 1.1 * 10) / 10 && B.power(A, L, true, undefined) === B.power(A, L, true), '힘 = 공격력 × 상성 × (정답 ' + AM + ') × 주사위(없으면 1)');
  const j1 = B.judgeRound({ card: A, ok: false }, { card: { id: f, lv: 1 }, ok: false });
  ok(j1.win === 'D' && j1.pa === j1.pb, '같은 카드·둘 다 오답 → 무승부');
  ok(B.judgeRound({ card: A, ok: true }, { card: { id: f, lv: 1 }, ok: false }).win === 'A', '같은 카드면 정답이 이김');
  // ⚖️ 2026-12-17: 문제를 맞히면 상성이 불리해도, 주사위가 가장 나빠도 이긴다 (같은 공격력 카드끼리)
  const lo = DICE[0], hi = DICE.at(-1), same1 = GACHA_POOL.find(m => m.el === 'leaf' && m.atk === MON[f].atk);
  ok(TD * AM * lo > TA * hi && AM * lo > hi && !!same1 && B.judgeRound({ card: { id: same1.id, lv: 1 }, ok: true, roll: lo }, { card: A, ok: false, roll: hi }).win === 'A', '불리한 상성 + 정답 + 가장 나쁜 주사위 > 유리한 상성 + 오답 + 가장 좋은 주사위 (' + Math.round(TD * AM * lo * 100) / 100 + ' > ' + Math.round(TA * hi * 100) / 100 + ')');
  ok(B.judgeRound({ card: A, ok: true, roll: lo }, { card: { id: f, lv: 1 }, ok: true, roll: hi }).win === 'B', '둘 다 정답·같은 카드면 주사위가 가름');
  { // 🎲 주사위: 같은 씨앗·라운드·자리면 늘 같은 눈(온라인 두 기기), 눈이 고르게 나옴
    const cnt = {}; let fixed = true;
    for (let i = 0; i < 6000; i++) { const sd = (1000 + i) + ':' + (1765900000000 + i * 7919), r = 1 + (i % 3), side = i % 2 ? 'host' : 'guest', v = B.dice(sd, r, side); cnt[v] = (cnt[v] || 0) + 1; if (v !== B.dice(sd, r, side) || !DICE.includes(v)) fixed = false; }
    ok(fixed && DICE.every(v => cnt[v] > 6000 / DICE.length * 0.8) && DICE.reduce((a, b) => a + b) / DICE.length === 1, '주사위: 정해진 눈 · 고르게 · 평균 1 (' + DICE.map(v => v + ':' + cnt[v]).join(' ') + ')');
  }
  const R = (win, pa = 10, pb = 10) => ({ win, pa, pb });
  ok(same(B.matchState([]), { a: 0, b: 0, over: false, winner: null }) && !B.matchState([R('A')]).over, '경기: 한 판으로는 안 끝남');
  ok(B.matchState([R('A'), R('A')]).winner === 'A' && B.matchState([R('B'), R('A'), R('B')]).winner === 'B', '2승 먼저 → 승리');
  ok(B.matchState([R('A'), R('B'), R('D', 30, 20)]).winner === 'A' && B.matchState([R('D', 5, 9), R('D'), R('D')]).winner === 'B' && B.matchState([R('D'), R('D'), R('D')]).winner === 'D', '3판 뒤 동점 → 힘 합계, 그것도 같으면 무승부');
  ok(B.matchState([R('A'), R('D'), R('D')]).winner === 'A' && B.matchState([R('D'), R('D')]).over === false, '1승 2무 → 승리 · 2무는 아직');
  // 컴퓨터 덱: 약한 덱·센 덱·연습몽 덱·쏠린 덱 모두 3장, 레전드 없음, 카드 한 장 한 장이 내 카드와 비슷
  let worst = 0, legend = 0, bad = 0;
  const decks = [[{ id: f, lv: 1 }, { id: l, lv: 1 }, { id: w, lv: 1 }], [{ id: 'p0', lv: 1 }, { id: 'p0', lv: 1 }, { id: f, lv: 1 }],
    MONS.filter(m => m.r === 6 && m.stage === 3).slice(0, 3).map(m => ({ id: m.id, lv: 5 })), MONS.filter(m => m.r === 3 && m.stage === 2).slice(0, 3).map(m => ({ id: m.id, lv: 3 })),
    [{ id: MONS.find(m => m.r === 6).id, lv: 1 }, { id: f, lv: 1 }, { id: l, lv: 1 }]];
  for (const d of decks) for (let i = 0; i < 60; i++) {
    const ai = B.aiDeck(d);
    if (ai.length !== 3 || new Set(ai.map(c => c.id)).size !== 3 || ai.some(c => !MON[c.id] || c.lv < 1 || c.lv > RULES.MAX_CARD_LV)) bad++;
    if (ai.some(c => MON[c.id].r === 6)) legend++;
    d.forEach((c, k) => { const t = B.cardAtk(c.id, c.lv); worst = Math.max(worst, Math.abs(B.cardAtk(ai[k].id, ai[k].lv) - t) / t); });
  }
  ok(!bad && !legend, '컴퓨터 덱: 서로 다른 3장 · Lv1~5 · 레전드 없음');
  ok(worst <= 0.12, '컴퓨터 카드가 내 카드와 한 장씩 비슷함 — 쏠린 덱·초월 레전드 덱도 (가장 큰 차이 ' + Math.round(worst * 100) + '%)');
  const hand = [1, 2, 3]; ok(hand.includes(B.aiPick(hand)) && typeof B.aiAnswers() === 'boolean' && RULES.AI_RIGHT > 0.5 && RULES.AI_RIGHT < 0.8, '컴퓨터 고르기·정답 여부 (정답률 ' + RULES.AI_RIGHT + ')');
}

/* ═════════ ④ 저장 ═════════ */
console.log('④ 저장 (다듬기·옛 번호·하루 기록·이 기기 저장)');
{
  const n0 = store.newStudent('민준', 7, 'h');
  ok(n0.candy === RULES.START_CANDY && n0.level === 7 && same(n0.dex, {}) && n0.deck.length === 0 && n0.daily.d === today() && SUBJ_KEYS.every(k => n0.stats[k].c === 0 && n0.daily[k] === 0), '새 학생: 별사탕 ' + RULES.START_CANDY + ', 과목 기록 0');
  const e = store.normalize(null);
  ok(e.name === '친구' && e.candy === 0 && e.level === 0 && e.town.plots && e.wonri.u && Array.isArray(e.caps), '빈 기록도 모양을 갖춤');
  const junk = store.normalize({ name: '<b>아주아주긴이름입니다요</b>', level: 99, candy: -5, dust: 'x', dex: { 없는카드: { n: 3, lv: 2 }, [GACHA_POOL[0].id]: { n: 2, lv: 99 }, [GACHA_POOL[1].id]: { n: 0, lv: 1 }, [GACHA_POOL[2].id]: null }, deck: [GACHA_POOL[0].id, GACHA_POOL[0].id, '없는카드', GACHA_POOL[1].id, null], caps: ['area', 5, 'BAD!', 'ratio'], gbest: { stairs: 12.6, 'x y': 3, merge: -1 }, ts: { math: { addCarry: [3, 1], 'bad key!': [1, 1] }, 'BAD': {} } });
  ok(junk.name.length === 10 && junk.level === 8 && junk.candy === 0 && junk.dust === 0, '이상한 값 다듬기: 이름 10자·단계 0~8·음수 0');
  ok(same(Object.keys(junk.dex), [GACHA_POOL[0].id]) && junk.dex[GACHA_POOL[0].id].lv === RULES.MAX_CARD_LV, '없는 카드·0장 카드는 빼고 레벨은 최대 ' + RULES.MAX_CARD_LV);
  ok(same(junk.deck, [GACHA_POOL[0].id]), '덱: 가진 카드만, 겹치지 않게');
  ok(same(junk.caps, ['area', 'ratio']) && same(junk.gbest, { stairs: 13 }) && same(junk.ts, { math: { addCarry: [3, 1] } }), '캡슐·최고 기록·유형 기록도 다듬음');
  // 옛 번호: 두 옛 카드가 같은 새 카드로 가면 장수를 합침
  const olds = Object.entries(OLD_ID), [o1, n1] = olds[0], twin = olds.find(([o, n]) => n === n1 && o !== o1);
  const mig = store.normalize({ dex: { [o1]: { n: 2, lv: 2 }, ...(twin ? { [twin[0]]: { n: 1, lv: 4 } } : {}) }, seen: { [o1]: 1 }, deck: [o1] });
  ok(mig.dex[n1] && mig.dex[n1].n === (twin ? 3 : 2) && mig.dex[n1].lv === (twin ? 4 : 2) && mig.seen[n1] === 1 && same(mig.deck, [n1]), '옛 번호 → 새 번호 (도감·본 카드·덱), 겹치면 장수 합침·높은 레벨');
  // 날짜가 바뀌면 하루 기록 새로, 같은 날이면 그대로
  const yest = store.normalize({ daily: { d: '2020-01-01', math: 30, win: 3, game: 40, n: 50, quest: 1 }, stats: { math: { c: 5, w: 2 } } });
  ok(yest.daily.d === today() && yest.daily.math === 0 && yest.daily.win === 0 && !yest.daily.quest && yest.stats.math.c === 5, '어제 하루 기록은 새로 시작(누적 기록은 그대로)');
  const tod = store.normalize({ daily: { d: today(), math: 12, win: 2, n: 9, ok: 7, sj: { math: 1 }, fix: 2, quest: 1 } });
  ok(tod.daily.math === 12 && tod.daily.win === 2 && tod.daily.n === 9 && tod.daily.ok === 7 && tod.daily.sj.math === 1 && tod.daily.quest === 1, '오늘 하루 기록(할 일 진행 포함)은 그대로');
  // 꽉 찬 기록: 저장했다 읽어도 그대로 (두 번 다듬어도 같음)
  const full = store.normalize({ name: '서연', level: 5, candy: 77, dust: 33, pinHash: 'abc', wins: 4, losses: 2,
    dex: { [GACHA_POOL[3].id]: { n: 3, lv: 2 }, [MONS.find(m => m.stage === 2).id]: { n: 1, lv: 1 } }, seen: { [GACHA_POOL[9].id]: 1 }, deck: [GACHA_POOL[3].id],
    stats: { math: { c: 10, w: 3 }, kor: { c: 2, w: 2 } }, daily: { d: today(), math: 8, n: 13, ok: 10, sj: { math: 1, kor: 1 } }, gbest: { stairs: 120, memory: 645 },
    ts: { math: { mulArea: [4, 1] }, kor: { passage: [1, 2] } }, caps: ['area'],
    town: { plots: { 0: { h: 'cottage', wall: '#ffffff', roof: '#ff0000', items: [['tree', 0, 3, 1], ['bench', 4, 4, 5]] }, x: { h: 'bad' } } },
    wonri: { u: { 'e5-mix': { p: { didim: '2026-12-01', use: '2026-12-02' }, t: { d: today(), didim: 1 }, r: { d: today(), n: 2 }, best: { drill: 9 }, cap: 1, note: { d: today(), q: 'q', a: '3', w: '왜냐하면' } }, 'BAD ID': {} } } });
  const again = store.normalize(JSON.parse(JSON.stringify(full)));
  ok(same({ ...again, last: 0, created: 0 }, { ...full, last: 0, created: 0 }), '저장했다 읽어도 그대로 (도감·덱·마을·원정·유형 기록·캡슐·최고 기록)');
  ok(Object.keys(full.town.plots).length === 1 && full.town.plots[0].items[1][3] === 1 && Object.keys(full.wonri.u).length === 1, '마을·원정의 잘못된 칸은 버림');
  ok(Object.keys(full.seen).length === 3, '가진 카드는 본 카드에도 들어감');
  // 이 기기 저장(로컬 모드)
  ok(store.isOnline() === false, '검사에서는 로컬 모드');
  await store.ensureLocalClass('T1');
  ok((await store.getClassMeta('T1')) != null && same(await store.getRoster('T1'), {}), '반 만들기(이 기기)');
  full.candy = 80; await store.saveStudent('T1', 7, full, true);
  const back = await store.loadStudent('T1', 7), ros = await store.getRoster('T1');
  ok(back && back.candy === 80 && back.name === '서연' && same(back.dex, full.dex) && ros[7] && ros[7].name === '서연', '학생 저장 → 불러오기 · 명단에 이름');
  ok((await store.loadStudent('T1', 8)) === null && (await store.loadStudent('없는반', 1)) === null, '없는 번호·없는 반은 null');
  await store.deleteStudent('T1', 7);
  ok((await store.loadStudent('T1', 7)) === null, '학생 지우기');
  const h1 = await store.hash('T1|7|1234'), h2 = await store.hash('T1|7|1235'), h3 = await store.hash('T1|8|1234');
  ok(h1.length === 32 && h1 !== h2 && h1 !== h3 && h1 === await store.hash('T1|7|1234') && !h1.includes('1234'), '비밀 숫자는 해시로(반·번호·숫자마다 다름)');
  ok(store.cleanCode(' ab-12 가 ') === 'AB12' && store.cleanCode('x'.repeat(30)).length === 12, '반 코드 다듬기');
}

console.log('⑤ 🎯 약한 유형 더 만나기 (makeQuestion 의 want)');
{
  const { makeQuestion } = await import('../js/quiz/index.js');
  const { RULES } = await import('../js/levels.js');
  for (const [subj, lv] of [['math', 7], ['kor', 7], ['eng', 5]]) {
    const kinds = {}; for (let i = 0; i < 80; i++) { const q = makeQuestion(subj, lv); if (q.kind) kinds[q.kind] = 1; }
    const k = Object.keys(kinds)[2] || Object.keys(kinds)[0];
    let hit = 0; for (let i = 0; i < 6; i++) { const q = makeQuestion(subj, lv, new Set([k])); if (q.kind === k && q.weak) hit++; }
    ok(hit >= 5, subj + ' lv' + lv + ': 고른 유형(' + k + ')이 나옴 ' + hit + '/6');
  }
  const none = makeQuestion('math', 7, new Set(['없는유형']));
  ok(none && !none.weak && none.choices.length >= 2, '이 단계에 없는 유형이면 보통 문제');
  ok(RULES.WEAK_AT.length === RULES.WEAK_N && RULES.WEAK_AT.every(i => i >= 3 && i < RULES.QUIZ_LEN), '약한 유형 자리는 지난 오답 자리(앞 3칸) 뒤');
}

console.log('\n' + (fail ? '실패 ' + fail + '개' : '모두 통과 ✅') + ' (' + pass + '개 확인)');
process.exit(fail ? 1 : 0);
