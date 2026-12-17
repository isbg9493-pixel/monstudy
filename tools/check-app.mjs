// 🧪 몽몽 카드섬 — 학생 앱 흐름 검사 (jsdom, 로컬 모드·2D, 2026-12-10)
//   준비: npm i jsdom (node_modules 는 커밋하지 않음)      실행: node tools/check-app.mjs
// 진짜 app.js 를 그대로 돌린다(3D 는 node 에서 못 켜므로 앱이 스스로 2D 로, Firebase 도 못 불러 로컬 모드로 — 둘 다 앱에 있는 '안 될 때' 길).
// 시간은 30배 빨리 감는다(setTimeout·setInterval·Date.now) → 해설 잠금 3초·대결 연출을 기다리지 않는다.
//   1부(새 기기): 반 코드 → 번호 → 이름·단계 → 비밀 숫자 두 번 → 첫 뽑기 → 별사탕 모자람 → 공부 10문제 + 틀린 문제 다시 → 결과
//                 → 찍기 2번 = 🐢 천천히 모드 → 중간에 나가기(오답 기억) → 다음 판 첫머리에 지난 오답
//   2부(같은 기기, 다음에 다시 옴): 틀린 비밀 숫자 거절 → 로그인 → 💎×10 → 1번 뽑기 → 합체·별가루 강화·진화 → 덱 → 컴퓨터 대결 여러 판(승리 보상 하루 3번) → 그만두기
//   마지막: 저장된 기록을 다시 읽어도 그대로인지
import { createRequire } from 'module';
import { spawnSync } from 'child_process';
import fs from 'fs';
import os from 'os';
import path from 'path';
import { fileURLToPath } from 'url';

const PHASE = process.env.MM_PHASE, DUMP = process.env.MM_DUMP;
const SELF = fileURLToPath(import.meta.url);

/* ---------- 부모: 1부 → 2부를 따로 띄운다(앱은 한 번 켜면 다시 못 켜므로 '새로 고침'을 프로세스로 흉내) ---------- */
if (!PHASE) {
  const dump = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'mm-')), 'ls.json');
  let bad = 0, total = 0;
  for (const ph of ['A', 'B']) {
    const r = spawnSync(process.execPath, [SELF], { env: { ...process.env, MM_PHASE: ph, MM_DUMP: dump }, encoding: 'utf8', timeout: 150000 });
    process.stdout.write(r.stdout || '');
    if (r.status !== 0) { bad++; process.stdout.write((r.stderr || '').split('\n').slice(0, 12).join('\n') + '\n'); }
    total += ((r.stdout || '').match(/^  ✓/gm) || []).length;
    if (r.status !== 0 && ph === 'A') break;
  }
  console.log('\n' + (bad ? '실패가 있어요 ✗' : '모두 통과 ✅') + ' (' + total + '개 확인)');
  process.exit(bad ? 1 : 0);
}

/* ---------- 자식: 앱 띄우기 ---------- */
const require = createRequire(import.meta.url);
const { JSDOM } = require('jsdom');
const SPEED = 30;
const rT = setTimeout, rI = setInterval, rNow = Date.now.bind(Date), t0 = rNow();
globalThis.setTimeout = (fn, ms, ...a) => rT(fn, (ms || 0) / SPEED, ...a);
globalThis.setInterval = (fn, ms, ...a) => rI(fn, Math.max(1, (ms || 0) / SPEED), ...a);
let frozen = null;   // 찍기 검사: 문제가 뜬 때부터 누를 때까지 시계를 멈춤(컴퓨터가 느려도 '빨리 눌렀다'가 되게)
Date.now = () => frozen ?? t0 + (rNow() - t0) * SPEED;
const freeze = on => { frozen = on ? t0 + (rNow() - t0) * SPEED : null; };
const sleep = ms => new Promise(r => rT(r, ms));

const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8').replace(/<script[\s\S]*?<\/script>/g, '');
const dom = new JSDOM(html, { url: 'https://example.test/monstudy/index.html', pretendToBeVisual: true });
const g = globalThis, w = dom.window;
for (const k of ['window', 'document', 'HTMLElement', 'Node', 'localStorage', 'navigator', 'CustomEvent', 'Event', 'getComputedStyle', 'requestAnimationFrame', 'cancelAnimationFrame', 'SVGElement', 'location', 'Image', 'URLSearchParams']) { try { g[k] = w[k]; } catch { /* 읽기 전용이면 그대로 */ } }
g.speechSynthesis = { getVoices: () => [], speak() {}, cancel() {} };
g.SpeechSynthesisUtterance = class { constructor(t) { this.text = t; } };
g.fetch = () => Promise.reject(new Error('검사에서는 인터넷을 안 씀'));   // 자연 음성 서버를 부르지 않게
const errors = [];
const cErr = console.error; console.error = (...a) => { errors.push(a.map(x => (x && x.stack) || String(x)).join(' ').slice(0, 400)); };
console.warn = () => {};   // 'Firebase 연결 실패 → 로컬 모드', '3D를 켤 수 없어 2D로' 는 이 검사에서 바라는 길
process.on('unhandledRejection', e => errors.push('unhandledRejection: ' + ((e && e.stack) || e)));
w.addEventListener('error', e => errors.push('window error: ' + (e.error?.stack || e.message)));

if (PHASE === 'B') {   // 1부가 남긴 이 기기 저장소를 그대로 + 선생님이 준 것처럼 별사탕·별가루·같은 카드 3장을 넣어 둠
  const ls = JSON.parse(fs.readFileSync(DUMP, 'utf8'));
  for (const [k, v] of Object.entries(ls)) localStorage.setItem(k, v);
}

let pass = 0, fail = 0;
const ok = (c, msg, more) => { if (c) { pass++; console.log('  ✓ ' + msg); } else { fail++; console.log('  ✗ ' + msg + (more !== undefined ? ' — ' + more : '')); } };
const $ = id => document.getElementById(id);
const open = id => $(id).classList.contains('open');
const until = async (fn, ms = 4000, what = '') => { const end = rNow() + ms; while (rNow() < end) { let v; try { v = fn(); } catch { v = false; } if (v) return v; await sleep(8); } throw new Error('기다리다 멈춤: ' + what); };
const CODE = 'TEST1', NO = 7, PIN = '2580';
const stored = () => JSON.parse(localStorage.getItem('mm.class.' + CODE)).students[NO];
const pinKeys = async pin => { for (const d of pin) { [...$('lgPad').children].find(b => b.textContent === d).click(); await sleep(3); } };
const toastText = () => $('toast').textContent;

const { RULES, today } = await import('../js/levels.js');
const { MON, MONS, GACHA_POOL } = await import('../js/mons.js');
const store = await import('../js/store.js');
await import('../js/app.js');
await until(() => open('login') && !$('boot'), 8000, '부팅');

/* ---------- 공부 한 판을 끝까지(또는 stopAfter 문제까지) 푸는 일꾼 ---------- */
const known = new Map();   // 문제 글 → 정답 글 (틀렸을 때 해설에서 배움)
const qKey = () => $('qzText').textContent + '|' + $('qzBig').textContent.slice(0, 80);
async function playQuiz({ rush = false, missFirstRetry = false, stopAfter = 99 } = {}) {
  const log = { main: 0, right: 0, wrong: 0, typed: 0, old: 0, oldRight: 0, retry: 0, retryRight: 0, slowSeen: false, cw: 0, choiceAfter: 0, lockSeen: false, lockedWhileWrong: true };
  let missed = false;
  for (let guard = 0; guard < 60; guard++) {
    await until(() => open('qzResult') || (open('quiz') && $('qzFeed').hidden && ($('qzChoices').children.length || !$('qzType').hidden)), 5000, '다음 문제');
    if (open('qzResult')) break;
    if (log.main >= stopAfter) break;
    const tag = $('qzTag').hidden ? '' : $('qzTag').textContent, key = qKey(), typed = !$('qzType').hidden, want = known.get(key);
    const btns = [...$('qzChoices').children];
    if (!typed && log.cw >= 2) log.choiceAfter++;
    if (!typed && btns[0].disabled) { log.slowSeen = true; await until(() => !btns[0].disabled, 3000, '천천히 모드 잠금 풀림'); }
    if (!rush) await sleep(80);   // 2.4초(빨리 감기) 읽고 푼 것처럼 — 찍기로 세지 않게
    if (typed) {
      log.typed++;
      for (const d of String(want && /^\d+$/.test(want) ? want : '1')) [...$('qzPad').children].find(b => b.textContent === d).click();
      $('qzTypeGo').click();
    } else {
      let b = want ? btns.find(x => x.textContent.replace('🔊', '') === want) : null;
      if (tag.includes('다시 도전') && missFirstRetry && !missed && want) { b = btns.find(x => x.textContent !== want); missed = true; }
      (b || btns[0]).click();
    }
    await until(() => !$('qzFeed').hidden, 3000, '채점');
    const good = $('qzFeedHead').classList.contains('ok');
    if (rush) freeze(false);
    if (!good && !typed && !tag.includes('다시 도전')) log.cw++;
    if (!good) {
      const r = $('qzFeedText').querySelector('.feed-right'); if (r) known.set(key, r.textContent.replace(/^정답:\s*/, ''));
      if ($('qzNext').disabled) log.lockSeen = true; else log.lockedWhileWrong = false;
      $('qzNext').click();   // 잠긴 동안 눌러도 넘어가면 안 됨
      if ($('qzFeed').hidden) log.lockedWhileWrong = false;
    }
    if (tag.includes('지난번')) { log.old++; if (good) log.oldRight++; }
    else if (tag.includes('다시 도전')) { log.retry++; if (good) log.retryRight++; }
    else { log.main++; good ? log.right++ : log.wrong++; }
    await until(() => !$('qzNext').disabled, 5000, "'다음' 잠금 풀림");
    if (rush) freeze(true);
    if (!$('qzFeed').hidden) $('qzNext').click();
  }
  return log;
}

/* ═══════════════════════ 1부 ═══════════════════════ */
if (PHASE === 'A') {
  console.log('① 처음 들어오기 (반 코드 → 번호 → 이름·단계 → 비밀 숫자)');
  ok($('hud').hidden && $('dock').hidden && !$('world2d').hidden && $('lgModeNote').textContent.includes('로컬 모드'), '3D·Firebase 가 안 되면 2D·로컬 모드로 로그인 화면이 뜸');
  $('lgCode').value = 'x'; $('lgCodeGo').click(); await sleep(30);
  ok(!$('lgClass').hidden && toastText().includes('2글자'), '반 코드 한 글자는 거절');
  $('lgCode').value = ' test-1 '; $('lgCodeGo').click();
  await until(() => !$('lgNum').hidden, 3000, '번호 고르기');
  ok($('lgCode').value === CODE && $('lgGrid').children.length >= 30 && !$('lgGrid').querySelector('.has'), '반 코드 다듬기(TEST1) · 번호판 30칸 이상, 아직 아무도 없음');
  [...$('lgGrid').children].find(b => b.textContent === String(NO)).click();
  await until(() => !$('lgNew').hidden, 2000, '새 친구 화면');
  $('lgName').value = ''; $('lgNewGo').click(); await sleep(20);
  ok(!$('lgNew').hidden && toastText().includes('이름'), '이름이 비면 거절');
  $('lgName').value = '<민준>'; [...$('lgLevels').children].find(b => b.textContent === '5학년').click(); $('lgNewGo').click();
  await until(() => !$('lgPin').hidden, 2000, '비밀 숫자');
  await pinKeys('2580'); await until(() => $('lgPinLead').textContent.includes('한 번 더'), 2000, '한 번 더');
  await pinKeys('1111'); await until(() => $('lgPinLead').textContent.includes('달라요'), 2000, '달라요');
  ok($('hud').hidden, '두 번 누른 숫자가 다르면 다시 정하기');
  await pinKeys(PIN); await until(() => $('lgPinLead').textContent.includes('한 번 더'), 2000, '한 번 더');
  await pinKeys(PIN); await until(() => !$('hud').hidden && !open('login'), 3000, '들어가기');
  let s = stored();
  ok(s.name === '민준' && s.level === 7 && s.candy === RULES.START_CANDY && s.pinHash && s.pinHash.length === 32 && !JSON.stringify(s).includes(PIN), '새 학생 저장: 이름(< > 뺌)·5학년·별사탕 ' + RULES.START_CANDY + ' · 비밀 숫자는 해시로만');
  ok($('hudCandy').textContent === String(RULES.START_CANDY) && $('hudName').textContent === '민준', '위쪽 정보에 이름·별사탕');

  console.log('② 첫 뽑기 · 별사탕 모자람');
  document.querySelector('#dock [data-go="gacha"]').click();
  await until(() => open('reveal'), 3000, '뽑기 결과');
  s = stored(); const firstId = Object.keys(s.dex)[0];
  ok(Object.keys(s.dex).length === 1 && s.dex[firstId].n === 1 && s.candy === 0 && s.deck.join() === firstId && s.seen[firstId] === 1 && GACHA_POOL.some(m => m.id === firstId), '카드 1장 · 별사탕 −10 · 덱에 자동으로 · 결과를 보여 주기 전에 이미 저장됨');
  ok($('rvTag').textContent.includes('NEW') && $('rvCard').textContent.includes(MON[firstId].name), '결과 창에 NEW · 카드 이름');
  document.querySelector('#dock [data-go="dex"]').click(); await sleep(20);
  ok(!open('dex'), '결과 창이 떠 있는 동안 다른 메뉴는 안 열림');
  $('rvOk').click(); await sleep(20);
  document.querySelector('#dock [data-go="gacha"]').click();
  await until(() => open('study'), 3000, '공부 메뉴');
  ok(toastText().includes('더 필요') && stored().candy === 0 && Object.keys(stored().dex).length === 1, '별사탕이 모자라면 안내 뒤 공부 메뉴로 (카드·별사탕 그대로)');

  console.log('③ 공부 10문제 + 틀린 문제 다시');
  ok($('subjList').children.length === 7, '과목 7개');
  $('subjList').children[0].click();   // 수학
  await until(() => open('quiz'), 2000, '문제 화면');
  const before = stored();
  const L = await playQuiz({ missFirstRetry: true });
  s = stored();
  ok(L.main === 10 && L.right + L.wrong === 10, '본 문제 10개 (정답 ' + L.right + ' · 오답 ' + L.wrong + ' · 직접 쓰기 ' + L.typed + ')');
  ok(L.wrong === 0 || (L.lockSeen && L.lockedWhileWrong), "틀리면 '다음'이 잠기고, 잠긴 동안 눌러도 안 넘어감");
  ok(L.retry === L.wrong, '틀린 문제가 끝에 한 번씩 다시 나옴 (' + L.retry + '개)');
  const missN = L.wrong && missFirst(L) ? 1 : 0;
  function missFirst(l) { return l.retry - l.retryRight >= 1; }
  ok(L.wrong === 0 || L.retryRight === L.retry - missN, '해설에서 본 정답을 고르면 다시 맞힘 (' + L.retryRight + '/' + L.retry + ')');
  ok(s.stats.math.c === L.right && s.stats.math.w === L.wrong && s.daily.n === 10 && (s.daily.ok || 0) === L.right && s.daily.sj.math === 1, '기록은 처음 풀 때만: 맞음·틀림·오늘 푼 수');
  const tsSum = Object.values(s.ts.math || {}).reduce((a, v) => a + v[0] + v[1], 0), tsOk = Object.values(s.ts.math || {}).reduce((a, v) => a + v[0], 0);
  ok(tsSum === 10 && tsOk === L.right, '유형별 기록 합이 10 (맞음 ' + tsOk + ')');
  const gain = s.candy - before.candy, txt = $('qrText').textContent;
  ok(open('qzResult') && txt.includes('10문제 중 ' + L.right + '개') && txt.includes('+' + gain) && s.daily.math === gain, '결과 창 숫자 = 저장된 값 (별사탕 +' + gain + ')');
  const minGain = L.right + L.retryRight;
  ok(gain >= minGain && gain <= minGain + Math.floor(L.right / RULES.STREAK_N) * RULES.STREAK_BONUS, '별사탕 = 정답 수 + 다시 맞힘 (+ 5연속 보너스)');
  const redo = JSON.parse(localStorage.getItem(`mm.redo.${CODE}.${NO}`) || '{}');
  ok((redo.math || []).length === missN && (s.daily.fix || 0) === L.retryRight, '다시 풀어도 틀린 문제만 다음을 위해 기억 (' + (redo.math || []).length + '개)');
  ok($('qrGacha').disabled === (s.candy < RULES.GACHA_COST), '뽑기 단추는 별사탕 10개부터');

  console.log('④ 찍기 막기 · 중간에 나가기 · 지난 오답');
  const redoK = `mm.redo.${CODE}.${NO}`;
  const toYesterday = () => { const o = JSON.parse(localStorage.getItem(redoK) || '{}'); for (const k of Object.keys(o)) o[k].forEach(x => (x.d = '2020-01-01')); localStorage.setItem(redoK, JSON.stringify(o)); };
  $('qrAgain').click(); await until(() => open('quiz') && $('qzFeed').hidden && ($('qzChoices').children.length || !$('qzType').hidden), 2000, '다시 하기');
  ok($('qzTag').hidden, '오늘 틀린 문제는 같은 날 바로 다시 나오지 않음(다음 날부터)');
  const L2 = await playQuiz({ rush: true, stopAfter: 8 }); freeze(false);
  ok(L2.cw < 2 || L2.choiceAfter === 0 || L2.slowSeen, '읽지 않고 눌러 2번 틀리면 🐢 천천히 모드(다음 문제 보기가 잠깐 잠김) — 빨리 틀림 ' + L2.cw + '번, 잠김 ' + (L2.slowSeen ? '봄' : '못 봄'));
  ok(!L.slowSeen, '읽고 푼 판(1판)에서는 천천히 모드가 안 걸림');
  const mid = stored();
  $('qzQuit').click(); await sleep(40);
  const redo2 = JSON.parse(localStorage.getItem(`mm.redo.${CODE}.${NO}`) || '{}');
  ok(!open('quiz') && (redo2.math || []).length === Math.min(12, missN + L2.wrong) && stored().daily.n === 10 + L2.main && mid.stats.math.c + mid.stats.math.w === 10 + L2.main, '중간에 나가도 푼 기록은 남고, 못 다시 푼 오답 ' + L2.wrong + '개를 더 기억 (모두 ' + (redo2.math || []).length + '개)');
  toYesterday();   // 하루가 지난 것처럼
  const kept = (redo2.math || []).length;
  document.querySelector('#dock [data-go="study"]').click(); await until(() => open('study'), 2000, '공부 메뉴');
  $('subjList').children[0].click(); await until(() => open('quiz') && $('qzChoices').children.length, 2000, '문제');
  ok(kept === 0 || (!$('qzTag').hidden && $('qzTag').textContent.includes('지난번')), '다음 날 들어오면 지난번 오답부터');
  const L3 = await playQuiz({});
  const redo3 = JSON.parse(localStorage.getItem(`mm.redo.${CODE}.${NO}`) || '{}');
  ok(L3.old === Math.min(3, kept) && L3.old + L3.main === 10, '지난 오답은 한 판에 3개까지, 그것까지 합쳐 10문제 (지난 ' + L3.old + ' + 새 ' + L3.main + ')');
  ok(L3.old === 0 || L3.oldRight === L3.old, '해설에서 본 정답으로 지난 오답을 맞힘');
  ok((redo3.math || []).filter(x => x.d === '2020-01-01').length === Math.max(0, kept - 3), '꺼낸 오답은 기억에서 빠지고 나머지는 남음');
  s = stored();
  ok(s.daily.math <= RULES.DAILY_CAP && s.candy >= 0 && s.daily.n === 20 + L2.main && s.stats.math.c + s.stats.math.w === 20 + L2.main, '하루 상한 안 · 오늘 푼 문제 수가 이어짐 (' + s.daily.n + ')');
  ok((redo3.math || []).length <= 12, '기억하는 오답은 과목마다 12개까지');
  $('qzResult').classList.remove('open');

  ok(errors.length === 0, '화면 오류 0개', errors.slice(0, 3).join(' | '));
  // 2부를 위해: 이 기기 저장소를 넘김 + 별사탕·별가루·같은 카드 3장 (선생님이 넣어 준 셈)
  const cls = JSON.parse(localStorage.getItem('mm.class.' + CODE)), me = cls.students[NO];
  const gift = GACHA_POOL.find(m => m.r === 1 && m.id !== firstId).id;
  me.candy = 250; me.dust = 200; me.daily.win = RULES.WIN_CANDY_DAILY - 1; /* 오늘 승리 보상을 이미 2번 받은 것으로 */ me.dex[gift] = { n: 3, lv: 1 }; me.deck = [firstId];
  localStorage.setItem('mm.class.' + CODE, JSON.stringify(cls));
  const out = {}; for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i); out[k] = localStorage.getItem(k); }
  out.__gift = gift; out.__first = firstId;
  fs.writeFileSync(DUMP, JSON.stringify(out));
}

/* ═══════════════════════ 2부 ═══════════════════════ */
if (PHASE === 'B') {
  const gift = localStorage.getItem('__gift'), firstId = localStorage.getItem('__first');
  console.log('⑤ 다시 들어오기 (기억한 반 코드 · 틀린 비밀 숫자 · 로그인)');
  ok($('lgCode').value === CODE, '반 코드를 기억함');
  $('lgCodeGo').click(); await until(() => !$('lgNum').hidden, 3000, '번호');
  const mine = [...$('lgGrid').children].find(b => b.classList.contains('has'));
  ok(mine && mine.textContent.includes('민준') && mine.textContent.startsWith(String(NO)) && $('lgGrid').querySelectorAll('.has').length === 1, '번호판에 내 이름');
  mine.click(); await until(() => !$('lgPin').hidden, 2000, '비밀 숫자');
  await pinKeys('0000'); await sleep(60);
  ok($('hud').hidden && open('login') && $('lgPinDots').classList.contains('shake'), '틀린 비밀 숫자는 거절');
  await pinKeys(PIN); await until(() => !$('hud').hidden && !open('login'), 3000, '들어가기');
  ok($('hudCandy').textContent === '250' && toastText().includes('다시 왔구나'), '기록을 이어서 (별사탕 250)');

  console.log('⑥ 💎×10 · 1번 뽑기');
  const count = d => Object.values(d).reduce((a, x) => a + x.n, 0);
  let b0 = stored();
  document.querySelector('#dock [data-go="gacha"]').click();
  await until(() => open('gachaPick'), 2000, '고르기 창');
  ok($('gpTen').textContent.includes('100'), '별사탕이 100개 넘으면 1번·10번 고르기');
  $('gpTen').click(); await until(() => open('gachaMulti'), 3000, '10번 결과');
  let s = stored();
  const fresh = Object.keys(s.dex).filter(id => !b0.dex[id]).length;
  ok(s.candy === 150 && count(s.dex) === count(b0.dex) + 10 && $('gmCards').children.length === 10, '별사탕 −100 · 카드 10장 · 결과 창에 10장');
  ok($('gmSum').textContent.includes('새 친구 ' + fresh + '명') && $('gmCards').querySelectorAll('em').length >= fresh && $('gmSum').textContent.includes('+' + (s.dust - b0.dust)), '새 친구 수·별가루가 저장된 값과 같음 (새 ' + fresh + ' · ✨+' + (s.dust - b0.dust) + ')');
  ok(Object.keys(s.dex).every(id => MON[id] && MON[id].stage <= 1 && s.seen[id]) && s.deck.length === Math.min(3, Object.keys(s.dex).length), '뽑기는 1단계·레전드만 · 덱 빈칸은 3장까지 자동으로');
  document.querySelector('#dock [data-go="gacha"]').click(); await sleep(20);
  ok(!open('gachaPick'), '결과 창을 닫기 전에는 또 뽑을 수 없음');
  $('gmOk').click(); await sleep(20);
  b0 = stored();
  document.querySelector('#dock [data-go="gacha"]').click(); await until(() => open('gachaPick'), 2000, '고르기 창');
  $('gpOne').click(); await until(() => open('reveal'), 3000, '결과');
  s = stored();
  ok(s.candy === 140 && count(s.dex) === count(b0.dex) + 1, '1번 뽑기: 별사탕 −10 · 카드 +1');
  $('rvOk').click(); await sleep(20);

  console.log('⑦ 도감 · 합체 · 별가루 강화 · 진화 · 덱');
  document.querySelector('#dock [data-go="dex"]').click(); await until(() => open('dex'), 2000, '도감');
  ok($('dexCount').textContent === Object.keys(s.seen).length + '/600' && $('dexGrid').querySelectorAll('.card-btn').length === 600, '도감 600칸 · 만난 수 ' + $('dexCount').textContent);
  const cardBtn = id => [...$('dexGrid').querySelectorAll('.card-btn')].find(b => b.querySelector('.c-name')?.textContent === MON[id].name);
  [...$('dexGrid').querySelectorAll('.card-btn')].find(b => b.querySelector('.card.unknown')).click(); await sleep(10);
  ok(!open('cardDetail') && /못 만난|진화로만/.test(toastText()), '못 만난 카드는 열리지 않고 안내만');
  cardBtn(gift).click(); await until(() => open('cardDetail'), 2000, '카드 자세히');
  b0 = stored(); const n0 = b0.dex[gift].n;
  ok(!$('cdMerge').disabled && $('cdEvo').disabled && $('cdInfo').textContent.includes('Lv3'), '같은 카드 3장 → 합체 가능 · Lv1 은 아직 진화 못 함');
  $('cdMerge').click(); await sleep(20); s = stored();
  ok(s.dex[gift].lv === 2 && s.dex[gift].n === n0 - 2, '합체: 2장을 써서 Lv2 (남은 ' + s.dex[gift].n + '장)');
  ok($('cdMerge').disabled === (s.dex[gift].n < 3), '3장이 안 되면 합체 단추 잠김');
  const d0 = s.dust; $('cdUp').click(); await sleep(20); s = stored();
  ok(s.dex[gift].lv === 3 && s.dust === d0 - RULES.UPGRADE_COST(2), '별가루 강화: ✨−' + RULES.UPGRADE_COST(2) + ' → Lv3');
  ok(!$('cdEvo').disabled && !$('cdEvo').hidden, 'Lv3 + 별가루가 있으면 진화 단추가 열림');
  $('cdDeck').click(); await sleep(20);
  if (!stored().deck.includes(gift)) { $('cdDeck').click(); await sleep(20); }
  ok(stored().deck.includes(gift) && stored().deck.length <= 3, '덱에 넣기 (3장까지)');
  const d1 = stored().dust, nBefore = stored().dex[gift].n, nextId = MON[gift].next;
  $('cdEvo').click(); await until(() => open('reveal'), 3000, '진화 결과');
  s = stored();
  ok(s.dust === d1 - RULES.EVOLVE_DUST[1] && s.dex[nextId] && s.dex[nextId].lv === 1 && (nBefore === 1 ? !s.dex[gift] : s.dex[gift].n === nBefore - 1) && s.seen[gift] === 1 && s.seen[nextId] === 1, '진화: ✨−' + RULES.EVOLVE_DUST[1] + ' · 한 장이 다음 단계 Lv1 로 · 예전 모습은 본 카드에 남음');
  ok(nBefore > 1 || (s.deck.includes(nextId) && !s.deck.includes(gift)), '덱의 그 카드는 진화한 카드로 바뀜');
  ok($('rvTag').textContent.includes('진화 성공') && !open('cardDetail') && !open('dex'), '진화 결과 창');
  $('rvOk').click(); await sleep(20);
  document.querySelector('#dock [data-go="dex"]').click(); await until(() => open('dex'), 2000, '도감');
  ok(nBefore > 1 || !!cardBtn(gift).querySelector('.card.gone'), "도감에 예전 모습은 '진화함' 표시");
  cardBtn(nextId).click(); await until(() => open('cardDetail'), 2000, '진화 카드');
  ok($('cdEvo').disabled && !$('cdEvo').hidden && $('cdCard').textContent.includes('2단계'), '2단계 카드: Lv1 이라 아직 다음 진화는 잠김');
  $('cardDetail').classList.remove('open'); document.querySelector('#dex [data-close]')?.click(); await sleep(20);
  if (open('dex')) $('dex').classList.remove('open');

  console.log('⑧ 컴퓨터 대결 여러 판 · 그만두기');
  async function battle() {
    const b = stored();
    document.querySelector('#dock [data-go="battle"]').click(); await until(() => open('battleMenu'), 2000, '대결 메뉴');
    const menuOk = $('bmHost').disabled && $('deckSlots').children.length === 3;
    $('bmAi').click(); await until(() => open('battle'), 2000, '대결');
    let rounds = 0, hudHidden = $('hud').hidden && $('dock').hidden;
    while (!open('btResult')) {
      await until(() => open('btResult') || [...$('btHand').children].some(x => !x.disabled), 8000, '카드 고르기');
      if (open('btResult')) break;
      const left = [...$('btHand').children].filter(x => !x.disabled).length;
      // 👀 상대 카드 3장이 미리 보이고, 쓴 카드는 흐려짐 (2026-12-17)
      const oc = $('btCenter').querySelectorAll('.bt-opphand .oc');
      if (oc.length !== 3 || $('btCenter').querySelectorAll('.bt-opphand .oc.used').length !== rounds) throw new Error('상대 카드 미리 보기가 이상함 ' + oc.length + ' (라운드 ' + rounds + ')');
      if (left !== 3 - rounds) throw new Error('남은 카드 수가 이상함 ' + left + ' (라운드 ' + rounds + ')');
      [...$('btHand').children].find(x => !x.disabled).click(); rounds++;
      await until(() => !$('btQuiz').hidden && $('btChoices').children.length, 3000, '대결 문제');
      $('btChoices').children[0].click();
      const rr = Math.random; Math.random = () => 0.99;   // 이 라운드의 로봇은 오답(내가 이기는 판이 충분히 나오게) — 문제 뽑기는 이미 끝난 뒤
      await until(() => open('btResult') || ($('btQuiz').hidden && ([...$('btHand').children].some(x => !x.disabled))), 10000, '라운드 끝');
      Math.random = rr;
    }
    const a = stored(), t = $('brTitle').textContent, m = $('brText').textContent.match(/라운드 (\d) : (\d).*\+(\d+)/s);
    const res = { rounds, b, a, title: t, me: +m[1], opp: +m[2], gain: +m[3], menuOk, hudHidden };
    $('brOk').click(); await sleep(20);
    res.home = !$('hud').hidden && !$('dock').hidden && !open('battle');
    return res;
  }
  const rs = []; while (rs.length < 5 || (rs.filter(r => r.title.includes('승리')).length < 2 && rs.length < 16)) rs.push(await battle());
  ok(rs.every(r => r.menuOk && r.hudHidden && r.home), '로컬 모드는 온라인 대결 단추가 꺼짐 · 대결 중엔 메뉴가 숨고 끝나면 돌아옴');
  ok(rs.every(r => r.rounds >= 2 && r.rounds <= 3 && (r.rounds === 3 || r.me === 2 || r.opp === 2)), '2승 먼저면 끝, 길어야 3판 (' + rs.map(r => r.me + ':' + r.opp).join(' ') + ')');
  let winsToday = RULES.WIN_CANDY_DAILY - 1; const wrong = [];
  for (const r of rs) {
    const win = r.title.includes('승리'), lose = r.title.includes('다음엔'), draw = r.title.includes('무승부');
    const want = win ? (winsToday < RULES.WIN_CANDY_DAILY ? RULES.WIN_CANDY : 0) : lose ? RULES.LOSE_CANDY : 2;
    if (win && winsToday < RULES.WIN_CANDY_DAILY) winsToday++;
    if (r.gain !== want || r.a.candy - r.b.candy !== want || r.a.wins - r.b.wins !== (win ? 1 : 0) || r.a.losses - r.b.losses !== (lose ? 1 : 0) || !(win || lose || draw)) wrong.push(r.title + ' +' + r.gain + '(바란 값 ' + want + ')');
    if ((win && r.me <= r.opp && r.rounds < 3) || (lose && r.opp <= r.me && r.rounds < 3)) wrong.push('점수와 결과가 안 맞음 ' + r.me + ':' + r.opp + ' ' + r.title);
  }
  ok(!wrong.length, '결과마다 별사탕·승패 기록이 규칙대로 (승 +5 하루 3번 · 패 +1 · 무 +2) — ' + rs.map(r => r.title.slice(0, 2) + '+' + r.gain).join(' '), wrong.join(' | '));
  const winN = rs.filter(r => r.title.includes('승리')).length;
  ok(winN >= 2 && stored().daily.win === RULES.WIN_CANDY_DAILY && winsToday === RULES.WIN_CANDY_DAILY, '승리 보상은 하루 ' + RULES.WIN_CANDY_DAILY + '번까지 — 그 뒤 승리는 +0 (이긴 판 ' + winN + ')');
  // 그만두기: 한 번은 확인만, 두 번째에 나감 — 보상·기록 없음
  const q0 = stored();
  document.querySelector('#dock [data-go="battle"]').click(); await until(() => open('battleMenu'), 2000, '대결 메뉴');
  $('bmAi').click(); await until(() => open('battle') && $('btHand').children.length, 3000, '대결');
  $('btQuit').click(); await sleep(15);
  const armed = open('battle') && toastText().includes('한 번 더');
  $('btQuit').click(); await sleep(60);
  const q1 = stored();
  ok(armed && !open('battle') && !open('btResult') && !$('dock').hidden && q1.candy === q0.candy && q1.wins === q0.wins && q1.losses === q0.losses, '그만두기는 두 번 눌러야 · 보상·승패 기록 없음');
  document.querySelector('#dock [data-go="study"]').click(); await sleep(20);
  ok(open('study'), '그만둔 뒤에도 다른 메뉴가 열림(잠김이 풀림)');
  $('study').classList.remove('open');

  console.log('⑨ 저장된 기록');
  s = stored();
  const cache = JSON.parse(localStorage.getItem(`mm.stu.${CODE}.${NO}`));
  const strip = o => JSON.stringify({ ...o, last: 0, created: 0 });
  ok(strip(cache) === strip(s), '이 기기 사본과 반 기록이 같음');
  const again = await store.loadStudent(CODE, NO);
  ok(strip(store.normalize(JSON.parse(JSON.stringify(again)))) === strip(again) && again.candy === s.candy && again.dust === s.dust && JSON.stringify(again.dex) === JSON.stringify(s.dex) && JSON.stringify(again.deck) === JSON.stringify(s.deck) && again.daily.d === today(), '다시 읽어도 그대로 (별사탕 ' + again.candy + ' · 별가루 ' + again.dust + ' · 카드 ' + Object.keys(again.dex).length + '종 · 덱 ' + again.deck.length + '장)');
  ok(again.deck.every(id => again.dex[id]) && Object.keys(again.dex).every(id => again.seen[id] && again.dex[id].n >= 1 && again.dex[id].lv >= 1 && again.dex[id].lv <= RULES.MAX_CARD_LV) && again.candy >= 0 && again.dust >= 0, '덱은 가진 카드만 · 장수·레벨·별사탕·별가루가 음수·범위 밖이 아님');
  ok(again.stats.math.c + again.stats.math.w >= 20 && again.pinHash.length === 32, '1부의 공부 기록·비밀 숫자가 그대로');
  ok(errors.length === 0, '화면 오류 0개', errors.slice(0, 3).join(' | '));
}

console.log(fail ? '  → 실패 ' + fail + '개' : '');
process.exit(fail ? 1 : 0);
