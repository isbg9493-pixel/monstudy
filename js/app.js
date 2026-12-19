// 몽몽 카드섬 — 상태 흐름과 화면 연결 (진입점)
import * as store from './store.js?v=20261220a';
import { LEVELS, SUBJECTS, RULES, RARITY, ELEMENTS, VILLAGE, WONRI, isHouseCell, isYoung, themeOf, today, weakTo } from './levels.js?v=20261220a';
import { MONS, MON, GACHA_POOL } from './mons.js?v=20261220a';
import { GAMES, play, rewardFor, recordOf, stopGame } from './games.js?v=20261220a';
import { makeQuestion, setQuizUser } from './quiz/index.js?v=20261220a';
import { kindName } from './quiz/kinds.js?v=20261220a';
import { renderVisual, fracHTML } from './quiz/visual.js?v=20261220a';
import { judgeRound, matchState, aiDeck, aiPick, aiAnswers, typeMult, cardAtk, dice } from './battle.js?v=20261220a';
import * as online from './online.js?v=20261220a';
import * as Voice from './voice.js?v=20261220a';
import { initWonri, openWonri } from './wonri.js?v=20261220a';
import { loadBankClient } from './engine.js?v=20261220a';
import { HUB_DEFAULT } from './config.js?v=20261220a';
import { $, esc, openSheet, closeSheet, toast, sfx, speak, canSpeak, setSound, getSound, cardHTML, numpad, bump, wait, josa, josaRo, prefetchSpeech, stopSpeech } from './ui.js?v=20261220a';

// hub: MKL 학급 허브(classcheck) 연결 — 그 반이 연결돼 있을 때만. sid: 허브 학생 id('s07')
const S = { code: null, no: null, stu: null, scene: null, online: false, busy: false, hub: null, sid: null };
let thumbFn = m => m.img || '';   // 카드 그림 = 그림판에서 자른 그림 (3D 를 못 켜도 그대로 보임)
const thumb = m => thumbFn(m);

// ======================= 부팅 =======================
async function boot() {
  const bar = p => ($('bootBar').style.width = p + '%');
  bar(15);
  await Promise.race([document.fonts?.ready, wait(2500)]);
  bar(35);
  const st = await store.initStore();
  S.online = st.online;
  bar(60);
  $('bootMsg').textContent = '뽑기 기계를 조립하고 있어요…';
  try {
    const [{ initScene }] = await Promise.all([import('./three/scene.js?v=20261220a')]);
    S.scene = await initScene($('world'));
    S.scene.on(onSceneEvent);
    S.scene.village.onTap(onVillageTap);
  } catch (e) {
    console.warn('[app] 3D를 켤 수 없어 2D로 진행', e);
    $('world').hidden = true; $('world2d').hidden = false;
  }
  bar(100);
  try { setSound(store.remember.get('sound') !== false); } catch {}
  $('boot').classList.add('done');
  setTimeout(() => $('boot').remove(), 600);
  showLogin();
}

// ======================= 로그인 =======================
const lgSteps = ['lgClass', 'lgNum', 'lgNew', 'lgPin', 'lgResume'];
const lgShow = id => lgSteps.forEach(s => ($(s).hidden = s !== id));
let LG = { roster: {}, no: null, name: '', level: 3, pin: '', pin1: '', mode: 'enter', fails: 0, lockUntil: 0 };

function showLogin() {
  $('hud').hidden = $('dock').hidden = $('homeHint').hidden = true;
  openSheet('login');
  $('lgCode').value = store.remember.get('code') || '';
  $('lgModeNote').innerHTML = S.online ? '🌐 온라인 모드 — 기록이 서버에 저장돼요.' : '💾 로컬 모드 — 기록이 이 기기에만 저장돼요. (온라인 대결은 꺼짐)<br>반 코드는 아무거나 만들어 써도 돼요.';
  lgShow('lgClass');
  // 체크보드 '바로가기'에서 ?code=반코드 로 들어오면 반 코드를 대신 넣고 바로 들어간다
  const qc = store.cleanCode(new URLSearchParams(location.search).get('code') || '');
  if (qc.length >= 2) { $('lgCode').value = qc; history.replaceState(null, '', location.pathname); return lgEnterClass(); }
  if ($('lgCode').value && store.remember.get('auto')) lgEnterClass();
}

async function lgEnterClass() {
  const code = store.cleanCode($('lgCode').value);
  $('lgCode').value = code;
  if (code.length < 2) return toast('반 코드를 2글자 이상 넣어요');
  $('lgCodeGo').disabled = true;
  try {
    if (!S.online) await store.ensureLocalClass(code);
    const meta = await store.getClassMeta(code);
    if (!meta) { toast('없는 반 코드예요.<br>선생님께 코드를 물어봐요!', 2600); return; }
    S.code = code; store.remember.set('code', code);
    // MKL 허브로 연결된 반이면 학급 명단·학급 비밀번호(체크보드와 같은 것)로 들어온다
    await connectHub(code);
    if (S.hub) {
      LG.roster = {};
      for (const x of await S.hub.roster()) LG.roster[x.no] = { name: x.name, sid: x.sid };
      $('lgNumLead').innerHTML = `<b>${esc(meta.name || code)}</b> · 내 이름을 골라요 <small>(체크보드 비밀번호로 들어가요)</small>`;
      const sid = await S.hub.resume();
      const me = sid && Object.entries(LG.roster).find(([, r]) => r.sid === sid);
      renderNumGrid();
      if (me) { LG.no = +me[0]; LG.sid = sid; $('lgResName').textContent = `${me[0]}번 ${me[1].name}`; return lgShow('lgResume'); }
      return lgShow('lgNum');
    }
    $('lgNumLead').innerHTML = `<b>${esc(meta.name || code)}</b> · 내 번호를 골라요`;
    LG.roster = await store.getRoster(code);
    renderNumGrid();
    lgShow('lgNum');
  } catch (e) {
    console.error(e); toast('연결이 잠깐 끊겼어요. 다시 눌러요');
  } finally { $('lgCodeGo').disabled = false; }
}

// 허브 연결: 그 반에 연결 코드가 있으면 classcheck 를 두 번째 Firebase 앱으로 연다. 실패하면 예전 방식(섬 비밀 숫자)
async function connectHub(code) {
  if (S.hub) { S.hub.stop(); S.hub = null; }
  S.sid = null;
  if (!S.online) return;
  const link = await store.getLink(code).catch(() => '');
  if (!link) return;
  const btn = $('lgCodeGo'), old = btn.textContent;
  btn.textContent = '학급 연결 중…';
  try {
    const B = await loadBankClient();
    S.hub = await B.connectHub(link);
    S.hubLib = B;
    S.classG = await S.hub.classGrade?.().catch(() => 0) || 0; // 체크보드에 정한 우리 반 학년(1~6) — 이보다 낮은 단계는 연습만
  } catch (e) {
    console.warn('[hub] 연결 실패 → 섬 비밀 숫자로', e);
    S.hub = null; S.classG = 0;
    toast('학급(MKL) 연결이 안 돼요.<br>오늘은 섬 비밀 숫자로 들어가요', 3000);
  } finally { btn.textContent = old; }
}

function renderNumGrid() {
  if (S.hub) { // 허브 명단에 있는 친구만 (이름 단추)
    const g = $('lgGrid'); g.innerHTML = '';
    for (const [n, r] of Object.entries(LG.roster).sort((a, b) => a[0] - b[0])) {
      const b = document.createElement('button');
      b.className = 'has'; b.innerHTML = `${n}<small>${esc(r.name)}</small>`;
      b.onclick = () => { sfx('tap'); lgPickNo(+n); };
      g.appendChild(b);
    }
    if (!g.children.length) g.innerHTML = '<p class="small">아직 학급 명단이 없어요. 선생님께 말씀드려요.</p>';
    return;
  }
  const nos = Object.keys(LG.roster).map(Number);
  const max = Math.min(40, Math.max(30, ...nos.map(n => n + 3), 0));
  const g = $('lgGrid'); g.innerHTML = '';
  for (let n = 1; n <= max; n++) {
    const r = LG.roster[n];
    const b = document.createElement('button');
    b.className = r ? 'has' : '';
    b.innerHTML = `${n}${r ? `<small>${esc(r.name)}</small>` : ''}`;
    b.onclick = () => { sfx('tap'); lgPickNo(n); };
    g.appendChild(b);
  }
}

async function lgPickNo(n) {
  LG.no = n;
  if (S.hub) {
    const r = LG.roster[n]; LG.sid = r.sid;
    const has = await S.hub.hasPin(r.sid);
    LG.mode = has ? 'hub' : 'hubNew1';
    return startPin(has ? `${n}번 ${esc(r.name)}, 학급 비밀번호 4자리` : `${n}번 ${esc(r.name)}, 처음이네요! 🎉<br>학급 비밀번호 4자리를 정해요<br><small>체크보드에서도 이 숫자로 들어가요</small>`);
  }
  if (LG.roster[n]) { LG.mode = 'enter'; startPin(`${n}번 ${esc(LG.roster[n].name)}, ` + (LG.roster[n].reset ? '<b>새</b> 비밀 숫자 4개를 정해요' : '비밀 숫자 4개')); }
  else {
    $('lgNewNo').textContent = n; $('lgName').value = ''; $('lgName').disabled = false; LG.level = 3;
    renderLvGrid($('lgLevels'), LG.level, lv => (LG.level = lv));
    lgShow('lgNew');
  }
}

function renderLvGrid(el, cur, onPick) {
  el.innerHTML = '';
  for (const L of LEVELS) {
    const b = document.createElement('button');
    b.textContent = L.name; b.className = L.lv === cur ? 'on' : '';
    b.onclick = () => { sfx('tap'); [...el.children].forEach(c => c.classList.remove('on')); b.classList.add('on'); onPick(L.lv); };
    el.appendChild(b);
  }
}

function startPin(lead) {
  LG.pin = ''; $('lgPinLead').innerHTML = lead; drawPin(); lgShow('lgPin');
}
function drawPin() { [...$('lgPinDots').children].forEach((d, i) => d.classList.toggle('on', i < LG.pin.length)); }
function pinShake() { const d = $('lgPinDots'); d.classList.remove('shake'); void d.offsetWidth; d.classList.add('shake'); sfx('no'); }

numpad($('lgPad'), {
  onKey: k => {
    if (k === '지움') LG.pin = '';
    else if (k === '←') LG.pin = LG.pin.slice(0, -1);
    else if (LG.pin.length < 4) LG.pin += k;
    drawPin();
    if (LG.pin.length === 4) setTimeout(pinDone, 150);
  },
});

// 섬 쓰기 열쇠 묶기 (보안 규칙: 내 번호 칸은 이 기기가 맞는 열쇠로 묶였을 때만 쓸 수 있음)
async function bindOrBlock(pin) {
  const r = await store.bindStudent(S.code, LG.no, pin);
  if (r !== 'mismatch') return true;
  pinShake();
  toast('섬 열쇠가 맞지 않아요 🔐<br>선생님께 <b>섬 열쇠 초기화</b>를 부탁해요', 3600);
  lgShow('lgNum');
  return false;
}

async function pinDone() {
  const pin = LG.pin;
  // ---- 허브(학급 비밀번호) ----
  if (LG.mode === 'hubNew1') {
    if (S.hubLib.isEasyPin(pin)) { pinShake(); return startPin('1111, 1234처럼 쉬운 숫자는 안 돼요.<br>다른 숫자 4개를 정해요'); }
    LG.pin1 = pin; LG.mode = 'hubNew2'; return startPin('한 번 더 똑같이 눌러요');
  }
  if (LG.mode === 'hubNew2') {
    if (pin !== LG.pin1) { pinShake(); LG.mode = 'hubNew1'; return startPin('달라요! 비밀번호 4자리를 다시 정해요'); }
    const r = await S.hub.createPin(LG.sid, pin);
    if (r !== true) { LG.mode = 'hub'; toast('이미 비밀번호가 정해져 있어요'); return startPin(`${LG.no}번 ${esc(LG.roster[LG.no].name)}, 학급 비밀번호 4자리`); }
    sfx('win'); toast('비밀번호를 정했어요! 꼭 기억해요 🔑', 2400);
    return hubEnter(pin);
  }
  if (LG.mode === 'hub') {
    if (Date.now() < LG.lockUntil) { LG.pin = ''; drawPin(); return toast('잠깐 쉬었다가 다시 해요 ⏳'); }
    if (!(await S.hub.login(LG.sid, pin))) {
      LG.fails++; pinShake(); LG.pin = ''; drawPin();
      if (LG.fails >= 5) { LG.lockUntil = Date.now() + 30000; LG.fails = 0; toast('5번 틀렸어요. 30초 뒤에 다시 해요.<br>잊었으면 선생님께!', 3000); }
      return;
    }
    LG.fails = 0;
    return hubEnter(pin);
  }
  // ---- 예전 방식(섬 비밀 숫자) ----
  if (LG.mode === 'create1') { LG.pin1 = pin; LG.mode = 'create2'; return startPin('한 번 더 똑같이 눌러요'); }
  if (LG.mode === 'create2') {
    if (pin !== LG.pin1) { pinShake(); LG.mode = 'create1'; return startPin('달라요! 비밀 숫자 4개를 다시 만들어요'); }
    try {
      const exist = await store.loadStudent(S.code, LG.no);
      if (exist) { toast('방금 다른 친구가 이 번호를 썼어요'); LG.roster = await store.getRoster(S.code); renderNumGrid(); return lgShow('lgNum'); }
      if (!(await bindOrBlock(pin))) return;
      const stu = store.newStudent(LG.name, LG.level, await store.hash(`${S.code}|${LG.no}|${pin}`));
      await store.saveStudent(S.code, LG.no, stu, true);
      enterGame(LG.no, stu, true);
    } catch (e) { console.error(e); toast('저장이 안 됐어요. 다시 해 봐요'); }
    return;
  }
  // 로그인
  if (Date.now() < LG.lockUntil) { LG.pin = ''; drawPin(); return toast('잠깐 쉬었다가 다시 해요 ⏳'); }
  const stu = await store.loadStudent(S.code, LG.no);
  if (!stu) { toast('기록을 찾을 수 없어요'); return lgShow('lgNum'); }
  if (!stu.pinHash) { // 선생님이 비밀 숫자를 초기화함 → 지금 누른 숫자가 새 비밀 숫자
    if (!(await bindOrBlock(pin))) return;
    stu.pinHash = await store.hash(`${S.code}|${LG.no}|${pin}`);
    await store.saveStudent(S.code, LG.no, stu, true);
    toast('새 비밀 숫자가 저장됐어요 🔑', 2200);
  } else if (stu.pinHash !== await store.hash(`${S.code}|${LG.no}|${pin}`)) {
    LG.fails++; pinShake(); LG.pin = ''; drawPin();
    if (LG.fails >= 5) { LG.lockUntil = Date.now() + 30000; LG.fails = 0; toast('5번 틀렸어요. 30초 뒤에 다시 해요.<br>잊었으면 선생님께!', 3000); }
    return;
  }
  LG.fails = 0;
  if (!(await store.checkBind(S.code, LG.no)) && !(await bindOrBlock(pin))) return;
  enterGame(LG.no, stu, false);
}

$('lgCodeGo').onclick = () => { sfx('tap'); lgEnterClass(); };
$('lgCode').addEventListener('keydown', e => { if (e.key === 'Enter') lgEnterClass(); });
$('lgBack1').onclick = () => lgShow('lgClass');
document.querySelectorAll('[data-back]').forEach(b => (b.onclick = () => { sfx('tap'); lgShow(b.dataset.back); }));
// 허브 로그인 성공 → 섬 기록(번호 = 허브 번호)을 불러오거나, 처음이면 단계만 골라 새로 만든다
// pin: 방금 넣은 학급 비밀번호(섬 열쇠를 만들 때 씀). '맞아요?'로 들어오면 없음 → 섬 열쇠가 살아 있어야 함
async function hubEnter(pin) {
  if (pin) { if (!(await bindOrBlock(pin))) return; }
  else if (!(await store.checkBind(S.code, LG.no))) {
    LG.mode = 'hub';
    return startPin(`${LG.no}번 ${esc(LG.roster[LG.no].name)}, 학급 비밀번호 4자리<br><small>이 기기에서 섬 열쇠를 한 번 더 맞춰요</small>`);
  }
  S.sid = LG.sid;
  const name = String(LG.roster[LG.no]?.name || '친구').slice(0, 10);
  let stu = null;
  try { stu = await store.loadStudent(S.code, LG.no); } catch (e) { console.error(e); }
  if (stu) {
    if (stu.name !== name) { stu.name = name; store.saveStudent(S.code, LG.no, stu, true); }
    return enterGame(LG.no, stu, false);
  }
  LG.mode = 'hubCreate'; LG.name = name; LG.level = 3;
  $('lgNewNo').textContent = LG.no; $('lgName').value = name; $('lgName').disabled = true;
  renderLvGrid($('lgLevels'), LG.level, lv => (LG.level = lv));
  lgShow('lgNew');
}
$('lgResGo').onclick = async () => { sfx('tap'); $('lgResGo').disabled = true; try { await hubEnter(); } finally { $('lgResGo').disabled = false; } };
$('lgResOther').onclick = async () => { sfx('tap'); await S.hub?.logout(); S.sid = null; lgShow('lgNum'); };

$('lgNewGo').onclick = async () => {
  if (LG.mode === 'hubCreate') {
    try {
      const stu = store.newStudent(LG.name, LG.level, '');
      await store.saveStudent(S.code, LG.no, stu, true);
      $('lgName').disabled = false;
      enterGame(LG.no, stu, true);
    } catch (e) { console.error(e); toast('저장이 안 됐어요. 다시 해 봐요'); }
    return;
  }
  const name = $('lgName').value.trim().replace(/[<>]/g, '').slice(0, 8);
  if (!name) return toast('이름을 써 주세요');
  LG.name = name; LG.mode = 'create1';
  startPin('나만의 비밀 숫자 4개를 만들어요<br><small>(잊지 않게 부모님·선생님께 알려 두기)</small>');
};

// ======================= 게임 입장 =======================
function enterGame(no, stu, isNew) {
  S.no = no; S.stu = stu; setQuizUser(S.code + '.' + no);
  if (S.hub && S.sid) { S.hub.start(S.sid).then(refreshHud); S.hubOff?.(); S.hubOff = S.hub.onChange(refreshHud); }
  if (!Object.keys(stu.dex).length && stu.candy < RULES.GACHA_COST) { stu.candy = RULES.GACHA_COST; } // 카드가 하나도 없으면 첫 뽑기 보장
  closeSheet('login');
  $('hud').hidden = $('dock').hidden = false;
  $('homeHint').hidden = !S.scene;
  refreshHud(); refreshResidents();
  sfx('pop');
  if (isNew) toast(`${esc(stu.name)} 어서 와요! 🎁<br>별사탕 ${stu.candy}개로 첫 뽑기를 해 봐요`, 3200);
  else toast(`${esc(stu.name)} 다시 왔구나! 👋`);
  if (isYoung(stu.level)) speak(isNew ? `${stu.name} 어서 와요! 뽑기 기계를 눌러 봐요` : `${stu.name} 안녕!`);
}

function save(now = false) { if (S.stu) return store.saveStudent(S.code, S.no, S.stu, now); }
function refreshHud() {
  const s = S.stu; if (!s) return;
  $('hudName').textContent = s.name;
  $('hudLv').textContent = LEVELS[s.level].short;
  $('hudCandy').textContent = s.candy;
  $('hudDust').textContent = s.dust;
  const nc = (s.caps || []).length;
  $('capBadge').hidden = !nc; $('capBadge').textContent = nc;
  document.body.dataset.theme = themeOf(s.level);
  const on = !!(S.hub && S.sid);
  $('hudMklPill').hidden = !on;
  if (on) $('hudMkl').textContent = S.hub.balance();
  refreshQuest();
}
$('hudMklPill').onclick = () => {
  if (!S.hub?.sid) return;
  sfx('tap');
  const h = S.hub;
  toast(`💰 내 MKL <b>${h.balance()}</b><br><small>오늘 원리 원정 ${h.today('wonri')}/${h.cap('wonri')}${h.cap('study') ? ` · 공부 완료 ${h.today('study')}/${h.cap('study')}` : ''} · 상점은 체크보드 💰 MKL 탭에서</small>`, 3200);
};
function ownedIds() { return MONS.filter(m => S.stu.dex[m.id]).map(m => m.id); }
function refreshResidents() {
  if (!S.scene) return;
  const ids = ownedIds();
  // 덱 카드 먼저, 그다음 희귀한 순
  const sorted = [...new Set([...S.stu.deck, ...ids.sort((a, b) => MON[b].r - MON[a].r)])];
  S.scene.setResidents(sorted.map(id => MON[id]));
}

function onSceneEvent(type, data) {
  if (type === 'machine' && !anyBlocking()) { sfx('tap'); goGacha(); }
  if (type === 'resident' && data) { sfx('pop'); toast(`${ELEMENTS[data.el].icon} <b>${esc(data.name)}</b><br><small>${esc(data.desc)}</small>`, 2400); if (isYoung(S.stu?.level)) speak(data.name); }
  if (type === 'capsuleReady') { $('gachaHint').hidden = false; if (isYoung(S.stu?.level)) speak('보석을 눌러요!'); }
}
const anyBlocking = () => S.busy || document.querySelector('.sheet.open');

document.querySelectorAll('#dock [data-go]').forEach(b => (b.onclick = () => {
  if (S.busy) return;
  sfx('tap');
  ({ study: openStudy, games: openGames, gacha: goGacha, village: openVillage, dex: openDex, battle: openBattleMenu, settings: openSettings })[b.dataset.go]();
}));
$('hudMe').onclick = () => { if (!S.busy) openSettings(); };

// ======================= 📋 오늘의 할 일 =======================
// 문제 10개 · 두 과목 · 정답 15개 → 모두 하면 별사탕 보너스 (하루 한 번). 홈 왼쪽 위 단추를 누르면 펼쳐짐
function questList() {
  const d = S.stu.daily, sj = Object.keys(d.sj || {}).length;
  return [
    { icon: '✏️', name: '문제 10개 풀기', now: Math.min(10, d.n || 0), max: 10, go: openStudy },
    { icon: '📚', name: '두 과목 공부하기', now: Math.min(2, sj), max: 2, go: openStudy },
    { icon: '⭐', name: '정답 15개 맞히기', now: Math.min(15, d.ok || 0), max: 15, go: openStudy },
  ];
}
function refreshQuest() {
  const s = S.stu; if (!s) return;
  freshDaily();
  const qs = questList(), done = qs.filter(q => q.now >= q.max).length;
  if (done === qs.length && !s.daily.quest) {   // 모두 끝! 보너스
    s.daily.quest = 1;
    const gain = canEarn() ? RULES.QUEST_BONUS : 0;
    s.candy += gain; save(true);
    setTimeout(() => { toast(`📋 오늘의 할 일 완료! ${gain ? `별사탕 <b>+${gain}</b>🍬` : '잘했어요!'}`, 2800); sfx('win'); if (gain) bump('hudCandy'); $('hudCandy').textContent = s.candy; }, 600);
  }
  $('questBtn').innerHTML = done === qs.length ? '📋 오늘 할 일 <b>완료!</b> 🎉' : `📋 오늘 할 일 <b>${done}/${qs.length}</b>`;
  $('questBtn').classList.toggle('done', done === qs.length);
  $('questList').innerHTML = qs.map((q, i) => `<button data-q="${i}" class="${q.now >= q.max ? 'ok' : ''}"><i>${q.now >= q.max ? '✅' : q.icon}</i><span>${q.name}</span><b>${q.now}/${q.max}</b></button>`).join('')
    + `<p>${s.daily.quest ? '오늘 할 일을 다 했어요!' : `모두 하면 별사탕 +${RULES.QUEST_BONUS}🍬` + (playOpen() ? '' : ` · 문제 ${RULES.GAME_NEED}개를 풀면 🎮 놀이 별사탕이 열려요`)}</p>`;
  $('questList').querySelectorAll('[data-q]').forEach(b => (b.onclick = () => { if (S.busy) return; sfx('tap'); $('questList').hidden = true; qs[+b.dataset.q].go(); }));
}
$('questBtn').onclick = () => { sfx('tap'); $('questList').hidden = !$('questList').hidden; };
// 📱 '오늘 할 일' 단추는 위 정보 줄 바로 아래에: 폰에서는 정보 줄이 두 줄이 되기도 해서 고정 높이로 두면 이름과 겹쳤다
// → 정보 줄 크기가 바뀔 때마다 그 아래 끝을 CSS 변수(--hud-b)로 알려 준다. 못 재면(숨김) 지워서 CSS 기본 자리로
function placeQuest() {
  const r = $('hud').getBoundingClientRect();
  if (r.height) document.documentElement.style.setProperty('--hud-b', Math.round(r.bottom + 8) + 'px');
  else document.documentElement.style.removeProperty('--hud-b');
}
if (typeof ResizeObserver !== 'undefined') new ResizeObserver(placeQuest).observe($('hud'));
window.addEventListener('resize', placeQuest);
// 🎮 놀이 별사탕은 오늘 공부를 한 뒤에: 문제 10개 · 배움 숲 · 원리 원정 가운데 하나
const playOpen = () => { const d = S.stu.daily; return (d.n || 0) >= RULES.GAME_NEED || (d.learn || 0) >= 5 || (d.wonri || 0) > 0; };

// ======================= 공부 =======================
function freshDaily() { if (S.stu.daily.d !== today()) S.stu.daily = { d: today(), win: 0, game: 0 }; for (const sj of SUBJECTS) S.stu.daily[sj.key] ||= 0; S.stu.daily.game ||= 0; }

function openStudy() {
  freshDaily();
  $('capN').textContent = RULES.DAILY_CAP;
  const list = $('subjList'); list.innerHTML = '';
  for (const sj of SUBJECTS) {
    const got = S.stu.daily[sj.key] || 0;
    const b = document.createElement('button');
    b.style.background = sj.color;
    const mkl = S.hub && S.sid ? (got >= RULES.DAILY_CAP ? ' · 💰 MKL 받음' : ' · 다 모으면 💰+1') : '';
    b.innerHTML = `<i>${sj.icon}</i><span>${sj.name}<small>오늘 별사탕 ${got}/${RULES.DAILY_CAP}${got >= RULES.DAILY_CAP ? ' · 연습 모드' : ''}${mkl}</small></span><div class="meter"><i style="width:${(got / RULES.DAILY_CAP) * 100}%"></i></div>`;
    b.onclick = () => { sfx('tap'); closeSheet('study'); startQuiz(sj.key); };
    list.appendChild(b);
  }
  // 💰 30개를 다 채웠는데 MKL 을 못 받은 과목(인터넷이 끊겼던 때 등)은 조용히 다시 받기 — 같은 과목은 하루 한 번만 들어간다
  for (const sj of SUBJECTS) if ((S.stu.daily[sj.key] || 0) >= RULES.DAILY_CAP) studyMKL(sj.key, false);
  $('openLearn').hidden = S.stu.level > RULES.LEARN_MAX_LV; // 배움 숲은 1학년까지만
  if (!canEarn()) toast(PRACTICE_MSG(), 3200);
  openSheet('study');
  if (isYoung(S.stu.level)) speak('무엇을 공부할까요? ' + SUBJECTS.map(x => x.name).join(', '));
}

let QZ = null;
// 🔁 틀린 문제 다시 풀기: 이 기기에 과목마다 최대 12개 기억 (다음 날 공부 첫머리에 다시 나옴)
const redoKey = () => `mm.redo.${S.code}.${S.no}`;
function redoLoad() { try { return JSON.parse(localStorage.getItem(redoKey()) || '{}') || {}; } catch { return {}; } }
function redoSave(o) { try { localStorage.setItem(redoKey(), JSON.stringify(o)); } catch { /* 저장 공간 없음 */ } }
const Q_KEEP = ['text', 'sub', 'big', 'passage', 'choices', 'answer', 'explain', 'visual', 'kind', 'say', 'lang', 'sayAfter', 'speak', 'bigChoices', 'long', 'key', 'subj'];
function slimQ(q) { const o = {}; for (const k of Q_KEEP) if (q[k] !== undefined && q[k] !== null) o[k] = q[k]; return o; }
function reshuffle(q) {   // 보기 순서를 다시 섞어 '자리'를 외우지 못하게
  const right = q.choices[q.answer], list = [...q.choices].sort(() => Math.random() - 0.5);
  return { ...q, choices: list, answer: list.indexOf(right), typed: false };
}
function redoAdd(subj, q) {
  const all = redoLoad(), list = all[subj] || (all[subj] = []);
  if (list.some(x => x.q.key === q.key)) return;
  list.push({ d: today(), q: slimQ(q) }); if (list.length > 12) list.shift();
  redoSave(all);
}
function redoTake(subj, n) {   // 어제까지 틀린 문제를 n개까지 꺼냄
  const all = redoLoad(), list = all[subj] || [];
  const old = list.filter(x => x.d !== today()).slice(0, n);
  if (!old.length) return [];
  all[subj] = list.filter(x => !old.includes(x)); redoSave(all);
  return old.map(x => x.q);
}

/** 🎯 약한 유형: 내 유형별 기록에서 충분히 풀어 봤는데(WEAK_MIN) 정답률이 낮은(WEAK_RATE 미만) 유형 — 낮은 것부터 3개까지 */
function weakKinds(subj) {
  const sj = (S.stu.ts || {})[subj] || {};
  return Object.keys(sj).map(k => ({ k, n: (sj[k][0] || 0) + (sj[k][1] || 0), r: (sj[k][0] || 0) / Math.max(1, (sj[k][0] || 0) + (sj[k][1] || 0)) }))
    .filter(x => x.n >= RULES.WEAK_MIN && x.r < RULES.WEAK_RATE).sort((a, b) => a.r - b.r || b.n - a.n).slice(0, 3).map(x => x.k);
}
function startQuiz(subj) {
  QZ = { subj, i: 0, n: RULES.QUIZ_LEN, right: 0, streak: 0, earned: 0, q: null, locked: false,
    phase: 'main', old: redoTake(subj, 3), wrongs: [], retry: [], retryN: 0, fixed: 0, kept: 0, rush: 0, slow: false, slowTick: 0, againTick: 0, missKinds: {},
    weak: new Set(weakKinds(subj)), weakLeft: RULES.WEAK_N };
  openSheet('quiz');
  if (QZ.old.length) toast(`🔁 지난번에 틀린 문제 ${QZ.old.length}개부터 다시 풀어요!`, 2200);
  nextQuestion();
}

function questionSpeech(q, lv) {
  const list = [];
  if (q.speak && !q.say) list.push([q.speak, 'ko']);
  else if (isYoung(lv) || q.lang === 'en') { if (q.text && !/^[A-Za-z]/.test(q.text)) list.push([q.text, 'ko']); }
  if (q.say) list.push([q.say, q.lang || 'ko']);
  return list;
}

function renderQuestion(q, ids) {
  const lv = S.stu.level;
  const big = $(ids.big);
  // 글 읽기 지문: 문제 위에 종이 카드로 (‹ › = 밑줄, 줄바꿈 유지)
  big.innerHTML = q.passage ? `<div class="qz-passage">${esc(q.passage).replace(/‹(.+?)›/g, '<u>$1</u>').replace(/\n/g, '<br>')}</div>`
    : q.big ? fracHTML(esc(q.big)) : '';
  big.classList.toggle('has-passage', !!q.passage);
  big.classList.toggle('btn-say', !!q.say && q.big === '🔊');
  big.onclick = q.say ? () => speak(q.say, q.lang) : null;
  $(ids.text).innerHTML = fracHTML(esc(q.text));
  if (ids.sub) $(ids.sub).textContent = q.sub || '';
  const showVis = q.visual && (lv <= 4 || ids.forceVis);
  $(ids.vis).innerHTML = showVis ? renderVisual(q.visual) : '';
  const ch = $(ids.choices); ch.innerHTML = '';
  ch.className = 'choices' + (q.bigChoices ? ' pics' : '') + (q.long || q.choices.some(c => c.length > 9) ? ' long' : '') + (q.passage || q.choices.some(c => c.length > 16) ? ' one' : '');
  const sayEach = isYoung(lv) && !q.bigChoices && canSpeak();
  q.choices.forEach((c, i) => {
    const b = document.createElement('button');
    b.innerHTML = fracHTML(esc(c)) + (sayEach ? '<span class="say-ch">🔊</span>' : '');
    b.onclick = e => {
      if (e.target.closest('.say-ch')) { speak(c, /^[A-Za-z]/.test(c) ? 'en' : 'ko'); return; } // 보기 읽어 주기
      ids.onAnswer(i, b);
    };
    ch.appendChild(b);
  });
  const sp = questionSpeech(q, lv);
  if (ids.say) { $(ids.say).hidden = !canSpeak() || !sp.length; $(ids.say).onclick = () => speak(sp); }
  // 자연 음성 미리 받기: 문제·정답 뒤 읽기·해설·(유아) 보기
  const pre = [...sp];
  if (q.sayAfter) pre.push([q.sayAfter, q.lang || 'ko']);
  if (isYoung(lv)) { pre.push(['아쉬워요. ' + (q.explain || ''), 'ko'], ['정답이에요!', 'ko']); if (!q.bigChoices) q.choices.forEach(c => pre.push([c, /^[A-Za-z]/.test(c) ? 'en' : 'ko'])); }
  prefetchSpeech(pre);
  if (sp.length && (isYoung(lv) || q.say)) setTimeout(() => speak(sp), 250);
  return showVis;
}

function nextQuestion() {
  clearInterval(QZ.lockIv);
  // 본 문제 10개 → 이번 판에 틀린 문제 한 번씩 다시 → 결과
  if (QZ.phase === 'main' && QZ.i >= QZ.n) {
    if (QZ.wrongs.length) { QZ.phase = 'retry'; QZ.retry = QZ.wrongs.splice(0).map(reshuffle); QZ.retryN = QZ.retry.length; toast(`🔁 틀린 문제 ${QZ.retryN}개, 한 번 더!<br><small>맞히면 별사탕 +1</small>`, 2200); }
    else return endQuiz();
  }
  if (QZ.phase === 'retry' && !QZ.retry.length) return endQuiz();
  QZ.locked = false;
  let q;
  if (QZ.phase === 'retry') { q = QZ.retry.shift(); q.redo = 'now'; }
  else if (QZ.old.length) { q = reshuffle(QZ.old.shift()); q.redo = 'old'; }
  else {
    // 🎯 정해 둔 자리에서는 내가 자주 틀리는 유형을 먼저 찾는다(한 판에 WEAK_N 개까지, 이 단계에 그 유형이 없으면 보통 문제)
    const wantWeak = QZ.weak.size && QZ.weakLeft > 0 && RULES.WEAK_AT.includes(QZ.i);
    q = makeQuestion(QZ.subj, S.stu.level, wantWeak ? QZ.weak : null);
    if (q.weak) QZ.weakLeft--;
    // ✍️ 수학(1학년 이상)에서 답이 수 하나면 가끔 직접 써 넣기 — 찍을 수 없게
    const right = q.choices[q.answer];
    if (QZ.subj === 'math' && S.stu.level >= 3 && /^\d{1,5}$/.test(right) && q.choices.every(c => /^\d+$/.test(c)) && Math.random() < RULES.TYPE_RATE) q.typed = true;
  }
  QZ.q = q;
  $('qzCount').textContent = QZ.phase === 'retry' ? `🔁 ${QZ.retryN - QZ.retry.length}/${QZ.retryN}` : `${QZ.i + 1}/${QZ.n}`;
  $('qzBar').style.width = (QZ.phase === 'retry' ? 100 : (QZ.i / QZ.n) * 100) + '%';
  $('qzFeed').hidden = true;
  $('qzTag').hidden = !(q.redo || q.weak || q.again); $('qzTag').textContent = q.redo === 'old' ? '🔁 지난번에 틀린 문제' : q.redo ? '🔁 다시 도전' : q.weak ? '🎯 조금 더 연습할 유형' : `👀 전에 본 문제 (별사탕은 ${RULES.AGAIN_EVERY}개마다)`;
  const shown = renderQuestion(q, { big: 'qzBig', text: 'qzText', sub: 'qzSub', vis: 'qzVis', choices: 'qzChoices', say: 'qzSay', onAnswer: quizAnswer });
  $('qzHint').hidden = !q.visual || shown;
  $('qzHint').onclick = () => { sfx('tap'); $('qzVis').innerHTML = renderVisual(q.visual); $('qzHint').hidden = true; QZ.hinted = true; };
  QZ.hinted = false;
  // 직접 쓰기
  $('qzChoices').hidden = !!q.typed; $('qzType').hidden = !q.typed;
  if (q.typed) {
    let v = '';
    const draw = () => { $('qzTypeBox').textContent = v || '?'; $('qzTypeBox').classList.toggle('empty', !v); $('qzTypeGo').disabled = !v; };
    numpad($('qzPad'), { onKey: k => { if (QZ.locked) return; if (k === '지움') v = ''; else if (k === '←') v = v.slice(0, -1); else if (v.length < 6) v = (v === '0' ? '' : v) + k; draw(); } });
    $('qzTypeGo').onclick = () => { if (v) quizAnswer(-1, null, v); };
    draw();
  }
  // 🐢 천천히 모드: 문제를 읽을 시간(2초) 동안 보기가 잠김
  QZ.t0 = Date.now();
  if (QZ.slow && !q.typed) {
    const ch = $('qzChoices'); ch.classList.add('wait'); [...ch.children].forEach(b => (b.disabled = true));
    const mine = q;
    setTimeout(() => { if (QZ && QZ.q === mine && !QZ.locked) { ch.classList.remove('wait'); [...ch.children].forEach(b => (b.disabled = false)); } }, RULES.SLOW_WAIT);
  } else $('qzChoices').classList.remove('wait');
}

function quizAnswer(i, btn, typed) {
  if (QZ.locked) return; QZ.locked = true;
  const q = QZ.q, s = S.stu, right = q.choices[q.answer];
  const ok = typed !== undefined ? String(typed) === String(right) : i === q.answer;
  const took = Date.now() - QZ.t0, quick = !q.typed && took < (q.passage ? RULES.RUSH_MS * 2.2 : RULES.RUSH_MS);
  [...$('qzChoices').children].forEach((b, k) => { b.disabled = true; if (k === q.answer) b.classList.add('right'); });
  if (q.typed) { $('qzTypeBox').classList.add(ok ? 'right' : 'wrong'); $('qzTypeGo').disabled = true; }
  freshDaily();
  const first = QZ.phase === 'main';   // 기록(맞음·틀림·유형)은 처음 풀 때만
  let gain = 0, note = '';
  if (first) {
    const st = s.stats[QZ.subj] || (s.stats[QZ.subj] = { c: 0, w: 0 });
    ok ? st.c++ : st.w++;
    if (q.kind) { const ts = s.ts || (s.ts = {}), sj = ts[QZ.subj] || (ts[QZ.subj] = {}), t = sj[q.kind] || (sj[q.kind] = [0, 0]); t[ok ? 0 : 1]++; }   // 📊 유형별 기록 [맞음, 틀림]
    s.daily.n = (s.daily.n || 0) + 1; if (ok) s.daily.ok = (s.daily.ok || 0) + 1;
    (s.daily.sj || (s.daily.sj = {}))[QZ.subj] = 1;
  }
  const room = () => (canEarn() ? Math.max(0, RULES.DAILY_CAP - s.daily[QZ.subj]) : 0);
  if (ok) {
    if (first) {
      QZ.right++; QZ.streak++;
      if (room()) {
        gain = RULES.CANDY_PER_RIGHT;
        if (QZ.slow && ++QZ.slowTick % 2) { gain = 0; note = ' (🐢 천천히 모드: 2개마다 🍬)'; }   // 찍기가 이어진 판은 보상 절반
        else if (q.again && ++QZ.againTick % RULES.AGAIN_EVERY) { gain = 0; note = ` (👀 전에 본 문제: ${RULES.AGAIN_EVERY}개마다 🍬)`; }   // 외운 답으로 모으기 막기
        else if (QZ.streak % RULES.STREAK_N === 0) gain += RULES.STREAK_BONUS;
      }
    } else { QZ.fixed++; s.daily.fix = (s.daily.fix || 0) + 1; if (room()) gain = RULES.REDO_BONUS; }   // 다시 맞힘 보너스
    gain = Math.min(gain, room());
    if (gain) { s.daily[QZ.subj] += gain; s.candy += gain; QZ.earned += gain; if (s.daily[QZ.subj] >= RULES.DAILY_CAP) studyMKL(QZ.subj, true); }
    sfx('ok'); if (gain) setTimeout(() => sfx('coin'), 250);
  } else {
    QZ.streak = 0; btn?.classList.add('wrong'); sfx('no');
    if (q.kind) QZ.missKinds[q.kind] = 1;
    if (first) {
      QZ.wrongs.push(slimQ(q));
      if (quick && ++QZ.rush >= RULES.RUSH_N && !QZ.slow) { QZ.slow = true; setTimeout(() => toast('🐢 <b>천천히 모드</b><br><small>문제를 읽지 않고 누른 것 같아요. 이번 판은 2초 읽고 풀고, 정답 2개마다 별사탕 1개예요.</small>', 3600), 400); }
    } else { redoAdd(QZ.subj, q); QZ.kept++; }   // 또 틀림 → 다음 날 다시
  }
  refreshHud(); if (gain) bump('hudCandy');
  save();
  const head = $('qzFeedHead');
  head.className = 'feed-head ' + (ok ? 'ok' : 'no');
  head.innerHTML = ok
    ? (!first ? `다시 맞혔어요!${gain ? ` +${gain}🍬` : ''}` : gain ? `정답! +${gain}🍬${gain > RULES.CANDY_PER_RIGHT ? ' 🔥연속 보너스' : ''}` : note ? '정답!' + `<small>${note}</small>` : canEarn() ? '정답! (오늘 별사탕은 다 모았어요)' : '정답! (연습 모드)')
    : first ? '아쉬워요! 끝나고 다시 나와요' : '괜찮아요, 내일 한 번 더!';
  $('qzFeedText').innerHTML = (!ok ? `<b class="feed-right">정답: ${fracHTML(esc(right))}</b><br>` : '') + fracHTML(esc(q.explain || ''));
  $('qzFeedVis').innerHTML = !ok && q.visual ? renderVisual(q.visual) : '';
  $('qzFeed').hidden = false;
  if (first) QZ.i++;
  const young = isYoung(s.level);
  if (q.sayAfter) setTimeout(() => speak(q.sayAfter, q.lang), 300);
  else if (young) speak(ok ? '정답이에요!' : '아쉬워요. ' + (q.explain || ''));
  clearTimeout(QZ.auto); clearInterval(QZ.lockIv);
  const next = $('qzNext');
  if (ok) { next.disabled = false; next.textContent = '다음'; QZ.auto = setTimeout(() => { if (!$('qzFeed').hidden && QZ) nextQuestion(); }, young ? 2200 : 1500); }
  else {   // ⏳ 틀리면 해설을 읽을 시간 동안 '다음'이 잠김
    let left = Math.ceil(RULES.WRONG_LOCK / 1000); next.disabled = true; next.textContent = `해설을 읽어요 (${left})`;
    QZ.lockIv = setInterval(() => { if (--left <= 0) { clearInterval(QZ.lockIv); next.disabled = false; next.textContent = '다음'; } else next.textContent = `해설을 읽어요 (${left})`; }, 1000);
  }
}
$('qzNext').onclick = () => { if ($('qzNext').disabled) return; sfx('tap'); clearTimeout(QZ?.auto); nextQuestion(); };
$('qzQuit').onclick = () => {
  clearTimeout(QZ?.auto); clearInterval(QZ?.lockIv);
  for (const w of QZ?.wrongs || []) redoAdd(QZ.subj, w); for (const w of QZ?.retry || []) redoAdd(QZ.subj, w);   // 못 다시 푼 오답은 다음에
  closeSheet('quiz'); save(true); QZ = null; stopSpeech(); refreshQuest();
};

function endQuiz() {
  closeSheet('quiz');
  const r = QZ.right, n = QZ.n;
  $('qrEmoji').textContent = r === n ? '🏆' : r >= n * 0.7 ? '🎉' : '💪';
  $('qrTitle').textContent = r === n ? '모두 맞혔어요!' : r >= n * 0.7 ? '잘했어요!' : '조금씩 늘고 있어요!';
  const kinds = Object.keys(QZ.missKinds).map(k => kindName(QZ.subj, k)).slice(0, 4);
  $('qrText').innerHTML = `${n}문제 중 <b>${r}</b>개 정답 · 별사탕 <b>+${QZ.earned}</b>🍬`
    + (QZ.retryN ? `<br>🔁 다시 풀어 <b>${QZ.fixed}</b>개 맞힘${QZ.kept ? ` · ${QZ.kept}개는 다음에 또 나와요` : ''}` : '')
    + (kinds.length && !/^b\d$/.test(Object.keys(QZ.missKinds)[0]) ? `<br><small>더 연습할 것: ${kinds.map(esc).join(' · ')}</small>` : '')
    + `<br>지금 별사탕 ${S.stu.candy}개`;
  $('qrGacha').disabled = S.stu.candy < RULES.GACHA_COST;
  const subj = QZ.subj;
  $('qrAgain').onclick = () => { sfx('tap'); closeSheet('qzResult'); startQuiz(subj); };
  openSheet('qzResult'); sfx(r >= n * 0.7 ? 'win' : 'pop');
  if (isYoung(S.stu.level)) speak(`${r}개 맞혔어요! 별사탕 ${QZ.earned}개`);
  save(true); refreshQuest();
}
$('qrGacha').onclick = () => { closeSheet('qzResult'); goGacha(); };

/** 💰 과목별 하루 공부 완료(별사탕 30개) → 체크보드 MKL 'study' +1. 과목마다 하루 한 번(ref study:{과목}, perDay).
 *  허브(체크보드)에 연결된 반만. 앱이 없거나 꺼졌거나 상한이면 조용히 넘어간다(loud 면 한 줄 안내) */
const studyBusy = new Set();
async function studyMKL(subj, loud) {
  const h = S.hub; if (!h || !S.sid || studyBusy.has(subj)) return;
  studyBusy.add(subj);
  try {
    const sj = SUBJECTS.find(x => x.key === subj);
    const r = await h.earn('study', 1, `📚 ${sj ? sj.name : subj} 오늘 공부 완료`, `study:${subj}`, { perDay: true });
    if (r?.got) { refreshHud(); bump('hudMklPill'); if (loud) toast(`💰 ${sj ? sj.icon + ' ' + sj.name : ''} 오늘 공부 완료! MKL <b>+${r.got}</b>`, 2600); }
    else if (loud && r?.reason === 'cap') toast('오늘 공부 MKL은 다 모았어요!');
  } catch (e) { console.warn('[study mkl]', e); }
  finally { studyBusy.delete(subj); }
}

// ======================= 뽑기 =======================
// capLine: 원리 캡슐의 노선 → 3★ 이상 + 그 노선 속성 몽몽이 (없으면 같은 희귀도 아무나)
function rollMon(capLine) {
  const W = capLine ? WONRI.CAP_RARITY_W : RULES.RARITY_W, tot = Object.values(W).reduce((a, b) => a + b, 0);
  let x = Math.random() * tot, r = +Object.keys(W)[0];
  for (const [k, w] of Object.entries(W)) { if ((x -= w) < 0) { r = +k; break; } }
  let pool = GACHA_POOL.filter(m => m.r === r);
  if (capLine) { const el = WONRI.LINE_EL[capLine]; const p2 = pool.filter(m => m.el === el); if (p2.length) pool = p2; }
  return pool[Math.floor(Math.random() * pool.length)] || GACHA_POOL[0];
}

// 뽑기 한 번의 결과를 학생 기록에 넣기 → {m, had, dust}
function grantMon(m) {
  const s = S.stu, had = !!s.dex[m.id];
  let dust = 0;
  if (had) { s.dex[m.id].n++; dust = RULES.DUST_DUP[m.r]; s.dust += dust; }
  else { s.dex[m.id] = { n: 1, lv: 1 }; s.seen[m.id] = 1; if (s.deck.length < 3) s.deck.push(m.id); }
  return { m, had, dust };
}
// 연출 보여 주기 (⏭ 건너뛰기 단추)
async function playGacha(m) {
  $('dock').hidden = true; $('homeHint').hidden = true;
  sfx('crank');
  if (S.scene) {
    $('gachaSkip').hidden = false;
    try { await S.scene.gachaPull(m, m.r); } catch (e) { console.warn(e); }
    $('gachaSkip').hidden = true;
  }
  $('gachaHint').hidden = true;
}
$('gachaSkip').onclick = () => { if (S.scene?.gachaSkip()) { sfx('tap'); $('gachaSkip').hidden = true; } };

function goGacha() {
  if (S.busy) return;
  const s = S.stu, cap = (s.caps || []).length;
  // 별사탕이 넉넉하면 1번·10번 고르기 (원리 캡슐이 있으면 캡슐부터 하나씩)
  if (!cap && s.candy >= RULES.GACHA_COST * RULES.GACHA_MULTI) {
    $('gpOne').innerHTML = `💎 1번 뽑기<small>${RULES.GACHA_COST}🍬</small>`; $('gpTen').innerHTML = `💎×${RULES.GACHA_MULTI} 한꺼번에 뽑기<small>${RULES.GACHA_COST * RULES.GACHA_MULTI}🍬</small>`;
    $('gpOne').onclick = () => { sfx('tap'); closeSheet('gachaPick'); gachaOne(); };
    $('gpTen').onclick = () => { sfx('tap'); closeSheet('gachaPick'); gachaMulti(); };
    return openSheet('gachaPick');
  }
  return gachaOne();
}
async function gachaOne() {
  if (S.busy) return;
  const s = S.stu;
  const capLine = (s.caps || [])[0] || null; // 원리 캡슐이 있으면 먼저 연다 (별사탕 안 씀)
  if (!capLine && s.candy < RULES.GACHA_COST) {
    toast(`별사탕이 ${RULES.GACHA_COST - s.candy}개 더 필요해요 🍬<br>공부해서 모아 와요!`, 2400);
    if (isYoung(s.level)) speak('별사탕이 모자라요. 공부를 해요!');
    return setTimeout(openStudy, 900);
  }
  S.busy = true;
  if (capLine) { s.caps.shift(); toast(`🎁 원리 캡슐을 열어요!<br><small>${WONRI.LINE_ICON[capLine] || ''} ${ELEMENTS[WONRI.LINE_EL[capLine]]?.icon || ''} 3★ 이상 몽몽이</small>`, 2400); }
  else s.candy -= RULES.GACHA_COST;
  const { m, had, dust: dustGain } = grantMon(rollMon(capLine));
  await save(true); // 새로고침으로 다시 뽑기 막기: 결과 먼저 저장
  refreshHud();
  await playGacha(m);
  const d = s.dex[m.id];
  const mergeTip = had ? (d.n >= RULES.MERGE_N && d.lv < RULES.MAX_CARD_LV ? '<br>🃏 같은 카드 3장! 도감에서 <b>합체 강화</b>할 수 있어요' : `<br>🃏 합체 강화까지 ${d.n}/${RULES.MERGE_N}장`) : '';
  showReveal({
    m, tag: !had ? (m.r >= 3 ? `${RARITY[m.r].stars} ${RARITY[m.r].name}! NEW!` : 'NEW!') : '또 만났다!',
    text: !had ? `<b>${esc(josa(m.name, '이', '가'))}</b> 친구가 됐어요!<br>${esc(m.desc)}` : `별가루 ✨+${dustGain}${mergeTip}`,
    say: !had ? `${m.name}! 새 친구예요` : `${m.name}! 또 만났어요`,
    done: () => { S.scene?.gachaEnd(); if (!had) refreshResidents(); },
  });
}
// 💎×10: 한꺼번에 굴리고, 연출은 가장 높은 성급 보석으로 한 번, 결과는 카드 10장 한눈에
async function gachaMulti() {
  if (S.busy) return;
  const s = S.stu, N = RULES.GACHA_MULTI, cost = RULES.GACHA_COST * N;
  if (s.candy < cost) return gachaOne();
  S.busy = true; s.candy -= cost;
  const got = []; for (let i = 0; i < N; i++) got.push(grantMon(rollMon(null)));
  await save(true); refreshHud();
  const best = got.reduce((a, b) => (b.m.r > a.m.r ? b : a));
  await playGacha(best.m);
  const dust = got.reduce((a, g) => a + g.dust, 0), fresh = got.filter(g => !g.had).length;
  $('gmTitle').innerHTML = `💎 ${N}번 뽑기 결과`;
  $('gmCards').innerHTML = got.sort((a, b) => b.m.r - a.m.r).map(g => `<div class="gm-card">${cardHTML(g.m.id, s.dex[g.m.id]?.lv || 1, { size: 'small', thumb: thumb(g.m) })}${g.had ? '' : '<em>NEW</em>'}</div>`).join('');
  $('gmSum').innerHTML = `새 친구 <b>${fresh}</b>명 · 별가루 ✨<b>+${dust}</b>`;
  openSheet('gachaMulti'); sfx(best.m.r >= 4 ? 'win' : 'pop');
  $('gmOk').onclick = () => {
    sfx('tap'); closeSheet('gachaMulti'); S.scene?.gachaEnd(); if (fresh) refreshResidents();
    $('dock').hidden = false; $('homeHint').hidden = !S.scene; refreshHud(); bump('hudDust'); S.busy = false;
  };
}

function showReveal({ m, tag, text, say, done }) {
  $('rvTag').textContent = tag;
  $('rvCard').innerHTML = cardHTML(m.id, S.stu.dex[m.id]?.lv || 1, { size: 'big', thumb: thumb(m) });
  $('rvText').innerHTML = text;
  openSheet('reveal'); sfx(m.r >= 4 ? 'win' : 'pop');
  if (isYoung(S.stu.level) && say) speak(say);
  $('rvOk').onclick = () => {
    sfx('tap'); closeSheet('reveal');
    done?.();
    $('dock').hidden = false; $('homeHint').hidden = !S.scene;
    refreshHud(); bump('hudDust');
    S.busy = false;
  };
}

// 카드 그림을 조금씩 나눠 그리기 (196장 도감에서 화면이 멈추지 않게)
let thumbJob = 0;
function fillThumbs(root) {
  const job = ++thumbJob;
  const imgs = [...root.querySelectorAll('img[data-mid]')];
  const step = () => {
    if (job !== thumbJob) return;
    for (let k = 0; k < 4 && imgs.length; k++) {
      const im = imgs.shift(); const m = MON[im.dataset.mid];
      if (m) im.src = thumb(m); im.removeAttribute('data-mid');
    }
    if (imgs.length) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

// ======================= 도감 =======================
let dexFilter = 'all';
const EL_ORDER = Object.keys(ELEMENTS);
const LINE_ORDER = Object.fromEntries([...new Set(MONS.map(m => m.line))].map((l, i) => [l, i]));
// 도감 순서: 성급 → (전체 보기면) 속성 → 계열 → 진화 단계
const dexOrder = (a, b) => a.r - b.r || EL_ORDER.indexOf(a.el) - EL_ORDER.indexOf(b.el) || LINE_ORDER[a.line] - LINE_ORDER[b.line] || a.stage - b.stage;
function openDex() {
  const f = $('dexFilter'); f.innerHTML = '';
  for (const [k, label] of [['all', '전체'], ...Object.entries(ELEMENTS).map(([k, e]) => [k, e.icon + ' ' + e.name])]) {
    const b = document.createElement('button'); b.textContent = label; b.className = dexFilter === k ? 'on' : '';
    b.onclick = () => { sfx('tap'); dexFilter = k; openDex(); };
    f.appendChild(b);
  }
  const own = S.stu.dex, seen = S.stu.seen;
  $('dexCount').textContent = `${Object.keys(seen).filter(id => MON[id]).length}/${MONS.length}`;
  const g = $('dexGrid'); g.innerHTML = '';
  const list = MONS.filter(m => dexFilter === 'all' || m.el === dexFilter).sort(dexOrder);
  let head = 0;
  for (const m of list) {
    if (m.r !== head) { // 성급 머리줄: 👑 6★ 레전드 · 5★ 신화 … (만난 수/전체)
      head = m.r; const rr = RARITY[m.r], grp = list.filter(x => x.r === m.r);
      g.insertAdjacentHTML('beforeend', `<div class="dex-sec" style="--rc:${rr.color}"><span class="ds-star">${rr.stars}</span> ${rr.name} 몽몽이 <small>${grp.filter(x => seen[x.id]).length}/${grp.length}</small></div>`);
    }
    const d = own[m.id], wasSeen = !!seen[m.id];
    const b = document.createElement('button'); b.className = 'card-btn';
    b.innerHTML = (d && d.n > 1 ? `<span class="cnt">×${d.n}</span>` : '') + cardHTML(m.id, d?.lv || 1, { size: 'small', unknown: !wasSeen, gone: wasSeen && !d, thumb: 'lazy' });
    b.onclick = () => {
      sfx('tap');
      if (d) return openCard(m.id);
      if (wasSeen) return toast(`${esc(m.name)}: 진화해서 지금은 다음 모습으로 함께 있어요 🌟`);
      toast(m.stage >= 2 ? (m.r === 6 ? '레전드가 각성하면 만날 수 있어요 👑' : '진화로만 만날 수 있는 친구예요 🌟') : '아직 못 만난 친구예요. 뽑기로 만나 봐요!');
    };
    g.appendChild(b);
  }
  openSheet('dex');
  fillThumbs(g);
}

function lineOf(m) { return MONS.filter(x => x.line === m.line); }
// 진화(1~5★)·각성(👑 레전드) 값과 말
const evoCost = m => (m.r === 6 ? RULES.AWAKEN_DUST : RULES.EVOLVE_DUST)[m.stage];
const evoWord = m => (m.r === 6 ? (m.stage === 0 ? '각성' : '초월') : '진화');

function openCard(id) {
  const m = MON[id], d = S.stu.dex[id], s = S.stu;
  if (!d) { closeSheet('cardDetail'); return; }
  $('cdCard').innerHTML = cardHTML(id, d.lv, { size: 'big', thumb: thumb(m) });
  $('cdDesc').textContent = m.desc;
  // 진화 단계 줄
  const line = lineOf(m);
  $('cdEvoLine').innerHTML = line.length > 1 ? line.map((x, i) => (i ? '<span class="arrow">➜</span>' : '') +
    `<div class="ev ${x.id === id ? 'on' : ''} ${s.seen[x.id] ? '' : 'unknown'}"><img src="${thumb(x)}" alt=""><span>${s.seen[x.id] ? esc(x.name) : '???'}</span></div>`).join('') : '';
  const maxed = d.lv >= RULES.MAX_CARD_LV;
  // 합체 강화: 같은 카드 3장 → 2장을 합쳐 Lv+1
  const mg = $('cdMerge');
  mg.textContent = maxed ? '🃏 최고 레벨' : `🃏 합체 강화 (${Math.min(d.n, RULES.MERGE_N)}/${RULES.MERGE_N}장)`;
  mg.disabled = maxed || d.n < RULES.MERGE_N;
  mg.onclick = () => {
    if (d.n < RULES.MERGE_N || d.lv >= RULES.MAX_CARD_LV) return;
    d.n -= RULES.MERGE_N - 1; d.lv++; save(true); sfx('win');
    toast(`🃏 합체! ${esc(m.name)} Lv${d.lv} · 공격력 ${cardAtk(id, d.lv)}`);
    openCard(id); if ($('dex').classList.contains('open')) openDex();
  };
  // 별가루 강화
  const cost = RULES.UPGRADE_COST(d.lv), up = $('cdUp');
  up.textContent = maxed ? '✨ 최고 레벨' : `✨${cost} 강화`;
  up.disabled = maxed || s.dust < cost;
  up.onclick = () => {
    if (s.dust < cost || d.lv >= RULES.MAX_CARD_LV) return;
    s.dust -= cost; d.lv++; save(true); refreshHud(); sfx('win');
    toast(`${esc(m.name)} Lv${d.lv}! 공격력 ${cardAtk(id, d.lv)}`);
    openCard(id); if ($('dex').classList.contains('open')) openDex();
  };
  // 진화
  const ev = $('cdEvo'), evCost = evoCost(m), evW = evoWord(m);
  ev.hidden = !m.next;
  let why = '';
  if (m.next) {
    const okLv = d.lv >= RULES.EVOLVE_LV, okDust = s.dust >= evCost;
    ev.textContent = `${m.r === 6 ? '👑' : '🌟'} ${evW} (Lv${RULES.EVOLVE_LV} · ✨${evCost})`;
    ev.disabled = !(okLv && okDust);
    why = !okLv ? `${evW}하려면 Lv${RULES.EVOLVE_LV}이 필요해요 (지금 Lv${d.lv})` : !okDust ? `${evW}하려면 별가루 ✨${evCost}가 필요해요` : `${evW}할 수 있어요! 🌟`;
    ev.onclick = () => evolve(id);
  }
  const el = ELEMENTS[m.el];
  $('cdInfo').innerHTML = `가진 수 ${d.n}장 · 내 별가루 ✨${s.dust}${why ? '<br>' + why : ''}<br>${el.icon}${el.name} 카드는 ${el.beats.map(k => ELEMENTS[k].icon + ELEMENTS[k].name).join('·')} 카드에게 강하고, ${weakTo(m.el).map(k => ELEMENTS[k].icon + ELEMENTS[k].name).join('·') || '없음'} 카드에게 약해요`;
  const inDeck = s.deck.includes(id);
  $('cdDeck').textContent = inDeck ? '덱에서 빼기' : '덱에 넣기';
  $('cdDeck').onclick = () => {
    if (inDeck) s.deck = s.deck.filter(x => x !== id);
    else { s.deck.push(id); if (s.deck.length > 3) s.deck.shift(); }
    save(); sfx('tap'); toast(inDeck ? '덱에서 뺐어요' : '덱에 넣었어요 ⚔️'); openCard(id); refreshResidents();
  };
  openSheet('cardDetail');
}

async function evolve(id) {
  const m = MON[id], s = S.stu, d = s.dex[id], nm = MON[m.next];
  const cost = evoCost(m), evW = evoWord(m);
  if (!nm || !d || d.lv < RULES.EVOLVE_LV || s.dust < cost || S.busy) return;
  S.busy = true;
  s.dust -= cost;
  d.n -= 1;
  const gone = d.n <= 0;
  if (gone) delete s.dex[id];
  const isNew = !s.dex[nm.id];
  if (s.dex[nm.id]) s.dex[nm.id].n++; else s.dex[nm.id] = { n: 1, lv: 1 };
  s.seen[nm.id] = 1;
  if (gone && s.deck.includes(id)) s.deck = s.deck.map(x => (x === id ? nm.id : x));
  await save(true);
  closeSheet('cardDetail'); closeSheet('dex');
  $('dock').hidden = true; $('homeHint').hidden = true;
  if (isYoung(s.level)) speak(`어? ${m.name}의 모습이 바뀌고 있어요!`);
  if (S.scene) { try { await S.scene.evolve(m, nm); } catch (e) { console.warn(e); } }
  showReveal({
    m: nm, tag: `${evW} 성공! 🌟`,
    text: `<b>${esc(josa(m.name, '이', '가'))}</b> <b>${esc(josaRo(nm.name))}</b> ${evW}했어요!<br>공격력 ${cardAtk(nm.id, 1)}${isNew ? ' · 도감에 새로 등록!' : ''}`,
    say: `${josaRo(nm.name)} ${evW}했어요!`,
    done: () => { S.scene?.evolveEnd(); refreshResidents(); },
  });
}

// ======================= 놀이터(미니게임) =======================
function openGames() {
  freshDaily();
  $('gmMax').textContent = RULES.GAME_MAX; $('gmToday').textContent = S.stu.daily.game; $('gmCap').textContent = RULES.GAME_DAILY;
  $('gmLock').hidden = playOpen();
  $('gmLock').innerHTML = `🔒 놀이는 할 수 있지만, <b>별사탕은 오늘 문제 ${RULES.GAME_NEED}개를 푼 뒤</b>부터 받아요 (지금 ${S.stu.daily.n || 0}/${RULES.GAME_NEED})`;
  const list = $('gmList'); list.innerHTML = '';
  for (const gm of GAMES) {
    const b = document.createElement('button');
    b.style.background = { catch: '#ffd451', memory: '#ff8aa8', whack: '#6fe0b8', stairs: '#8fd3f5', merge: '#ffb37a' }[gm.key];
    const best = (S.stu.gbest || {})[gm.key];
    b.innerHTML = `<i>${gm.icon}</i><span>${gm.name}${gm.isNew ? ' <em class="gm-new">NEW</em>' : ''}<small>${gm.desc} · ${gm.time === '∞' ? '끝없이' : gm.time + '초'}${best ? ` · 🏅 최고 ${gm.key === 'memory' ? Math.floor(best / 100) + '짝' : best + '점'}` : ''}</small></span>`;
    b.onclick = () => { sfx('tap'); closeSheet('gameMenu'); startGame(gm); };
    list.appendChild(b);
  }
  openSheet('gameMenu');
  if (isYoung(S.stu.level)) speak('무슨 놀이를 할까요? ' + GAMES.map(g => g.name).join(', '));
}

function gameMons() {
  const own = ownedIds().map(id => MON[id]);
  const extra = GACHA_POOL.filter(m => m.r <= 3 && !S.stu.dex[m.id]).sort(() => Math.random() - 0.5);
  return [...own.sort(() => Math.random() - 0.5), ...extra].slice(0, Math.max(8, Math.min(own.length, 12)));
}

function startGame(gm) {
  S.busy = true;
  S.scene?.pause(true);
  $('gpTitle').textContent = `${gm.icon} ${gm.name}`;
  $('gpIcon').textContent = gm.icon; $('gpDesc').textContent = gm.desc;
  $('gpTime').textContent = gm.time === '∞' ? '∞' : gm.time; $('gpScore').textContent = 0;
  $('gpArea').innerHTML = '';
  $('gpReady').hidden = false;
  $('gpStart').textContent = '시작!';
  openSheet('gamePlay');
  if (isYoung(S.stu.level)) speak(gm.desc);
  $('gpStart').onclick = async () => {
    sfx('pop');
    $('gpReady').hidden = true;
    const hud = { time: t => ($('gpTime').textContent = t), score: v => ($('gpScore').textContent = v) };
    const result = await play(gm.key, $('gpArea'), { mons: gameMons(), thumb, sfx, young: isYoung(S.stu.level) }, hud);
    if (!$('gamePlay').classList.contains('open') || result.aborted) return; // 중간에 나감
    freshDaily();
    // 🏅 놀이마다 최고 기록 (학생 데이터에 저장 — 기기가 바뀌어도 남음)
    const rec = recordOf(gm.key, result), gb = S.stu.gbest = S.stu.gbest || {};
    const newBest = rec > 0 && rec > (gb[gm.key] || 0); if (newBest) gb[gm.key] = rec;
    const reward = rewardFor(gm.key, result);
    const open = playOpen();
    const gain = open ? Math.max(0, Math.min(reward, RULES.GAME_DAILY - S.stu.daily.game)) : 0;
    S.stu.daily.game += gain; S.stu.candy += gain;
    save(true); refreshHud(); if (gain) bump('hudCandy');
    sfx(gain ? 'win' : 'pop');
    const score = (gm.key === 'memory' ? `짝 ${result.pairs}개${result.cleared ? ' (모두 찾았어요!)' : ''}`
      : gm.key === 'stairs' ? `계단 ${result.steps}칸 · 점수 ${result.score}점`
      : gm.key === 'merge' ? `점수 ${result.score}점 · 가장 큰 몽몽이 Lv ${result.top + 1}`
      : `점수 ${result.score}점`) + (newBest ? '<br>🏅 <b>새 최고 기록!</b>' : '');
    $('gpIcon').textContent = gain >= 6 ? '🏆' : gain ? '🎉' : '💪';
    $('gpDesc').innerHTML = `${score}<br>별사탕 <b>+${gain}</b>🍬` + (!open ? `<br><small>🔒 오늘 문제 ${RULES.GAME_NEED}개를 풀면 놀이 별사탕을 받을 수 있어요</small>` : gain < reward ? '<br><small>오늘 놀이 별사탕을 다 모았어요. 내일 또 만나요!</small>' : '');
    $('gpStart').textContent = '한 번 더!';
    $('gpReady').hidden = false;
    if (isYoung(S.stu.level)) speak(`별사탕 ${gain}개!`);
  };
}
$('gpQuit').onclick = () => {
  stopGame(); sfx('tap');
  closeSheet('gamePlay'); $('gpArea').innerHTML = '';
  S.scene?.pause(false); S.busy = false;
};

// ======================= 대결 메뉴 =======================
// 📖 속성 상성표 (20속성): 줄마다 '이 속성 › 강한 상대 둘', 누르면 펼치고 접기
function drawTypeChart() {
  const box = $('typeChart'); if (!box) return;
  box.innerHTML = Object.entries(ELEMENTS).map(([k, e]) => `<div class="tc-row" style="--c:${e.color}"><b>${e.icon} ${e.name}</b><span>›</span>${e.beats.map(b => `<em>${ELEMENTS[b].icon} ${ELEMENTS[b].name}</em>`).join('')}</div>`).join('') +
    `<p class="tc-note">강한 상대에게는 힘 ×${RULES.TYPE_ADV}, 약한 상대에게는 ×${RULES.TYPE_DIS} · 문제를 맞히면 ×${RULES.ANS_MULT} — 상성이 불리해도 맞히면 이길 수 있어요</p>`;
}
function openBattleMenu() {
  if ($('typeChartBtn') && !$('typeChartBtn').onclick) $('typeChartBtn').onclick = () => { sfx('tap'); const b = $('typeChart'); if (b.hidden) drawTypeChart(); b.hidden = !b.hidden; };
  renderDeckUI();
  $('bmHost').disabled = $('bmJoin').disabled = $('bmCode').disabled = !online.canPlayOnline();
  $('bmOnlineNote').textContent = online.canPlayOnline() ? '친구와 같은 방 번호로 만나요. 각자 자기 단계 문제를 풀어서 공평해요!' : '💾 로컬 모드라 온라인 대결은 꺼져 있어요. (setup.html에서 Firebase를 연결하면 켜져요)';
  openSheet('battleMenu');
}
function renderDeckUI() {
  const s = S.stu, slots = $('deckSlots'); slots.innerHTML = '';
  for (let i = 0; i < 3; i++) {
    const id = s.deck[i];
    if (id) {
      const b = document.createElement('button'); b.className = 'card-btn';
      b.innerHTML = cardHTML(id, s.dex[id].lv, { size: 'small', thumb: thumb(MON[id]) });
      b.onclick = () => { s.deck = s.deck.filter(x => x !== id); save(); sfx('tap'); renderDeckUI(); };
      slots.appendChild(b);
    } else { const d = document.createElement('div'); d.className = 'slot'; d.textContent = '+'; slots.appendChild(d); }
  }
  const pick = $('deckPick'); pick.innerHTML = '';
  const ids = ownedIds();
  if (!ids.length) pick.innerHTML = '<p class="small">아직 카드가 없어요. 뽑기를 먼저 해요! (컴퓨터 대결은 연습 카드로 할 수 있어요)</p>';
  for (const id of ids) {
    const b = document.createElement('button'); b.className = 'card-btn';
    b.innerHTML = cardHTML(id, s.dex[id].lv, { size: 'small', thumb: 'lazy' });
    if (s.deck.includes(id)) b.firstElementChild.classList.add('sel');
    b.onclick = () => {
      sfx('tap');
      if (s.deck.includes(id)) s.deck = s.deck.filter(x => x !== id);
      else { if (s.deck.length >= 3) return toast('덱은 3장까지! 위에서 한 장 빼요'); s.deck.push(id); }
      save(); renderDeckUI();
    };
    pick.appendChild(b);
  }
  fillThumbs(pick);
}
function myDeck() {
  const d = S.stu.deck.filter(id => S.stu.dex[id]).map(id => ({ id, lv: S.stu.dex[id].lv }));
  for (const id of ownedIds()) { if (d.length >= 3) break; if (!d.some(c => c.id === id)) d.push({ id, lv: S.stu.dex[id].lv }); }
  while (d.length < 3) d.push({ id: 'p0', lv: 1 });
  return d;
}

$('bmAi').onclick = () => {
  sfx('tap');
  const me = myDeck();
  if (me.some(c => c.id === 'p0')) toast('카드가 모자라서 연습몽이 함께 싸워요!');
  const opp = aiDeck(me);
  startBattle({ mode: 'ai', meDeck: me, oppDeck: opp, oppName: '로봇 몽', oppLevel: S.stu.level, seed: 'ai' + Date.now() });
};

let ROOM = null; // {code, side, unsub}
$('bmHost').onclick = async () => {
  sfx('tap');
  $('bmHost').disabled = true;
  try {
    const me = myDeck();
    const code = await online.createRoom({ name: S.stu.name, deck: me, level: S.stu.level });
    ROOM = { code, side: 'host' };
    $('rwCode').textContent = code;
    closeSheet('battleMenu'); openSheet('roomWait');
    ROOM.unsub = online.watchRoom(code, room => {
      if (!ROOM || ROOM.started) return;
      if (room?.guest && room.state === 'play') {
        ROOM.started = true; ROOM.unsub?.();
        closeSheet('roomWait');
        startBattle({ mode: 'online', room: ROOM, meDeck: room.host.deck, oppDeck: room.guest.deck, oppName: room.guest.name, seed: code + ':' + (room.created || 0) });
      }
    });
  } catch (e) { toast(esc(e.message || '방을 못 만들었어요')); }
  finally { $('bmHost').disabled = false; }
};
$('rwCancel').onclick = () => {
  sfx('tap');
  if (ROOM) { ROOM.unsub?.(); online.leaveRoom(ROOM.code, 'host'); ROOM = null; }
  closeSheet('roomWait'); openBattleMenu();
};
$('bmJoin').onclick = async () => {
  sfx('tap');
  const code = $('bmCode').value.replace(/\D/g, '');
  if (code.length !== 4) return toast('방 번호 4자리를 넣어요');
  $('bmJoin').disabled = true;
  try {
    const room = await online.joinRoom(code, { name: S.stu.name, deck: myDeck(), level: S.stu.level });
    ROOM = { code, side: 'guest', started: true };
    closeSheet('battleMenu');
    startBattle({ mode: 'online', room: ROOM, meDeck: room.guest.deck, oppDeck: room.host.deck, oppName: room.host.name, seed: code + ':' + (room.created || 0) });
  } catch (e) { toast(esc(e.message || '참가할 수 없어요')); }
  finally { $('bmJoin').disabled = false; }
};

// ======================= 대결 진행 =======================
let B = null;

function makeOpponent(opts) {
  if (opts.mode === 'ai') {
    const hand = opts.oppDeck.map(c => ({ ...c }));
    return {
      async exchange() {
        await wait(700 + Math.random() * 900);
        const c = aiPick(hand); hand.splice(hand.indexOf(c), 1);
        return { card: { id: c.id, lv: c.lv }, ok: aiAnswers() };
      },
      close() {},
    };
  }
  // 온라인: 내 선택을 올리고 상대 선택을 기다린다
  const { code, side } = opts.room, other = side === 'host' ? 'guest' : 'host';
  const waiters = {}; let last = null;
  const unsub = online.watchRoom(code, room => {
    last = room;
    if (!room || room[other]?.left) { B && (B.oppLeft = true); Object.values(waiters).forEach(w => w(null)); return; }
    const picks = room.picks?.[other] || {};
    for (const r of Object.keys(waiters)) if (picks[r]) { const w = waiters[r]; delete waiters[r]; w(picks[r]); }
  });
  return {
    async exchange(r, myPick) {
      await online.submitPick(code, side, r, myPick);
      const have = last?.picks?.[other]?.[r];
      if (have) return have;
      if (B?.oppLeft) return null;
      return new Promise(res => (waiters[r] = res));
    },
    close(finished) { unsub(); online.leaveRoom(code, side, finished); },
  };
}

async function startBattle(opts) {
  S.busy = true;
  closeSheet('battleMenu');
  $('dock').hidden = $('hud').hidden = $('homeHint').hidden = true;
  B = { opts, me: opts.meDeck.map(c => ({ ...c, used: false })), oppDeck: opts.oppDeck.map(c => ({ ...c, used: false })), oppUsed: 0, rounds: [], quitArm: false, oppLeft: false, ended: false };
  B.opp = makeOpponent(opts);
  $('btMeName').textContent = S.stu.name;
  $('btOppName').textContent = opts.oppName || '상대';
  $('btCenter').innerHTML = ''; $('btMsg').textContent = '';
  S.scene?.battleStart(); S.scene?.battleSetup(null, null);
  openSheet('battle');
  drawScore();
  try {
    for (let r = 1; r <= 3; r++) {
      $('btRound').textContent = `${r}라운드`;
      showOppHand();
      msg('카드를 한 장 골라요!');
      if (isYoung(S.stu.level)) speak('카드를 골라요');
      const card = await pickCard();
      if (!B || B.ended) return;
      S.scene?.battleSetup(MON[card.id], null);
      const ok = await battleQuiz();
      if (!B || B.ended) return;
      msg(opts.mode === 'online' ? '친구를 기다리는 중…' : '로봇 몽이 고르는 중…');
      const mine = { card: { id: card.id, lv: card.lv }, ok };
      const got = await B.opp.exchange(r, mine);
      if (!B || B.ended) return;
      if (!got || B.oppLeft) return finishBattle('forfeit');
      B.oppUsed++;
      const usedOpp = B.oppDeck.find(c => !c.used && c.id === got.card.id); if (usedOpp) usedOpp.used = true;
      // 🎲 기세 주사위: 씨앗·라운드·자리로 정해져 두 기기가 같은 눈을 본다 (상대가 보낸 값은 쓰지 않음)
      const mySide = opts.mode === 'online' ? opts.room.side : 'host', otherSide = mySide === 'host' ? 'guest' : 'host';
      mine.roll = dice(opts.seed, r, mySide);
      const theirs = { card: got.card, ok: !!got.ok, roll: dice(opts.seed, r, otherSide) };
      const j = judgeRound(mine, theirs);
      B.rounds.push({ win: j.win, pa: j.pa, pb: j.pb });
      showPlayed(mine, theirs, j);
      S.scene?.battleSetup(MON[mine.card.id], MON[theirs.card.id]);
      await wait(700);
      msg(j.win === 'A' ? '이겼다! ⭐' : j.win === 'B' ? '졌어요…' : '비겼어요!');
      sfx(j.win === 'A' ? 'ok' : j.win === 'B' ? 'no' : 'tap');
      if (S.scene) await S.scene.battleClash(j.win === 'A' ? 'L' : j.win === 'B' ? 'R' : 'D'); else await wait(900);
      drawScore();
      await wait(900);
      if (matchState(B.rounds).over) break;
    }
    finishBattle();
  } catch (e) {
    console.error('[battle]', e);
    if (!B?.ended) finishBattle('error');
  }
}

function msg(t) { $('btMsg').textContent = t; }
function drawScore() {
  const st = matchState(B.rounds);
  $('btMeScore').textContent = '⭐'.repeat(st.a) + '☆'.repeat(Math.max(0, 2 - st.a));
  $('btOppScore').textContent = '⭐'.repeat(st.b) + '☆'.repeat(Math.max(0, 2 - st.b));
}

// 👀 상대 덱 미리 보기 (2026-12-17): 고르기 전에 상대 카드 3장(쓴 카드는 흐리게) — 상성이 운이 아니라 눈치 싸움이 되게
function showOppHand() {
  $('btCenter').innerHTML = `<div class="bt-opphand"><span>👀 상대 카드</span><div>${B.oppDeck.map(c =>
    `<div class="oc${c.used ? ' used' : ''}">${cardHTML(c.id, c.lv, { size: 'small', thumb: thumb(MON[c.id]) })}</div>`).join('')}</div></div>`;
}

function pickCard() {
  return new Promise(res => {
    const h = $('btHand'); h.innerHTML = '';
    B.cancelPick = () => res(null);
    for (const c of B.me) {
      const b = document.createElement('button'); b.className = 'card-btn';
      b.innerHTML = cardHTML(c.id, c.lv, { size: 'small', thumb: thumb(MON[c.id]) });
      b.disabled = c.used;
      b.onclick = () => {
        if (c.used) return;
        c.used = true; sfx('pop'); h.innerHTML = ''; res(c);
      };
      h.appendChild(b);
    }
  });
}

function battleQuiz() {
  return new Promise(res => {
    const q = makeQuestion('any', S.stu.level);
    const young = isYoung(S.stu.level);
    const limit = young ? RULES.ROUND_TIME.young : RULES.ROUND_TIME.old;
    $('btQuiz').hidden = false;
    let done = false, timer = null;
    const finish = ok => {
      if (done) return; done = true; clearInterval(timer);
      setTimeout(() => { $('btQuiz').hidden = true; res(ok); }, ok ? 650 : 1300);
    };
    B.cancelQuiz = () => finish(false);
    renderQuestion(q, {
      big: 'btBig', text: 'btQText', vis: 'btQVis', choices: 'btChoices', say: 'btSay', forceVis: young,
      onAnswer(i, btn) {
        if (done) return;
        const ok = i === q.answer;
        [...$('btChoices').children].forEach((b, k) => { b.disabled = true; if (k === q.answer) b.classList.add('right'); });
        if (!ok) btn.classList.add('wrong');
        sfx(ok ? 'ok' : 'no');
        msg(ok ? `정답! 힘이 ${RULES.ANS_MULT}배 💪` : '아쉬워요, 그래도 싸울 수 있어요!');
        finish(ok);
      },
    });
    const bar = $('btTimer'); bar.hidden = !limit;
    if (limit) {
      const t0 = Date.now(), fill = bar.firstElementChild;
      fill.style.width = '100%';
      timer = setInterval(() => {
        const left = 1 - (Date.now() - t0) / (limit * 1000);
        fill.style.width = Math.max(0, left * 100) + '%';
        if (left <= 0) { msg('시간이 다 됐어요!'); [...$('btChoices').children].forEach(b => (b.disabled = true)); finish(false); }
      }, 100);
    }
  });
}

function showPlayed(mine, theirs, j) {
  const side = (p, pw, vs) => {
    const tm = typeMult(p.card.id, vs.card.id);
    const tags = [tm > 1 ? `상성 유리 ×${tm}` : tm < 1 ? `상성 불리 ×${tm}` : '', p.ok ? `정답 ×${RULES.ANS_MULT}` : '오답', p.roll && p.roll !== 1 ? `🎲 기세 ×${p.roll}` : ''].filter(Boolean).join('<br>');
    return `<div class="played">${cardHTML(p.card.id, p.card.lv, { size: 'small', thumb: thumb(MON[p.card.id]) })}<div class="mult">${tags}</div><div class="pw">💥${pw}</div></div>`;
  };
  $('btCenter').innerHTML = side(mine, j.pa, theirs) + side(theirs, j.pb, mine);
}

function finishBattle(reason) {
  if (!B || B.ended) return;
  B.ended = true;
  const s = S.stu;
  const st = matchState(B.rounds);
  let result = reason === 'forfeit' ? 'win' : reason === 'quit' || reason === 'error' ? 'none' : st.winner === 'A' ? 'win' : st.winner === 'B' ? 'lose' : 'draw';
  freshDaily();
  let gain = 0;
  if (result === 'win') { s.wins++; if (s.daily.win < RULES.WIN_CANDY_DAILY) { gain = RULES.WIN_CANDY; s.daily.win++; } }
  if (result === 'lose') { s.losses++; gain = RULES.LOSE_CANDY; }
  if (result === 'draw') gain = 2;
  if (!canEarn()) gain = 0; // 낮은 단계 대결은 연습
  s.candy += gain;
  save(true);
  B.opp.close(true);
  ROOM = null;
  $('btQuiz').hidden = true; $('btHand').innerHTML = '';
  closeSheet('battle');
  if (result === 'none') return backHome();
  $('brEmoji').textContent = { win: '🏆', lose: '🌱', draw: '🤝' }[result];
  $('brTitle').textContent = { win: reason === 'forfeit' ? '상대가 나가서 승리!' : '승리!', lose: '다음엔 이길 거야!', draw: '무승부!' }[result];
  $('brText').innerHTML = `라운드 ${st.a} : ${st.b}<br>별사탕 +${gain}🍬${result === 'win' && !gain ? ' (오늘 승리 보상은 다 받았어요)' : ''}`;
  openSheet('btResult'); sfx(result === 'win' ? 'win' : result === 'lose' ? 'lose' : 'pop');
  if (isYoung(s.level)) speak($('brTitle').textContent);
}
function backHome() {
  S.scene?.battleEnd();
  $('dock').hidden = $('hud').hidden = false; $('homeHint').hidden = !S.scene;
  refreshHud(); S.busy = false; B = null;
}
$('brOk').onclick = () => { sfx('tap'); closeSheet('btResult'); backHome(); };
$('btQuit').onclick = () => {
  if (!B) return;
  if (!B.quitArm) { B.quitArm = true; toast('한 번 더 누르면 대결을 그만둬요'); setTimeout(() => B && (B.quitArm = false), 2500); return; }
  B.cancelPick?.(); B.cancelQuiz?.();
  finishBattle('quit');
};

// ======================= 보상 기준: 우리 반 학년 =======================
// 체크보드(허브)에 우리 반 학년이 정해져 있으면, 그보다 낮은 단계(학년)에서는 풀 수는 있지만 별사탕·MKL·캡슐을 받지 않는다.
// 학년 g → 단계 lv = g + 2 (1학년 = lv3). 허브가 없거나 학년을 안 정한 반은 제한 없음.
const floorLv = () => (S.classG ? S.classG + 2 : 0);
function canEarn(lv = S.stu?.level) { return !floorLv() || lv >= floorLv(); }
const PRACTICE_MSG = () => `우리 반은 <b>${S.classG}학년</b>이라 이 단계는 <b>연습 모드</b>예요 (별사탕·MKL 없음)`;

// ======================= 배움 숲 (iframe) =======================
function openLearn() {
  if (S.stu.level > RULES.LEARN_MAX_LV) return toast('배움 숲은 1학년까지 열려요. 🧭 원리 원정에 도전해 봐요!');
  closeSheet('study');
  S.busy = true; S.scene?.pause(true);
  $('dock').hidden = $('hud').hidden = $('homeHint').hidden = true;
  $('learnFrame').src = `learn.html?code=${encodeURIComponent(S.code)}&no=${S.no}`;
  openSheet('learn');
}
const toLearn = msg => { try { $('learnFrame').contentWindow?.postMessage({ src: 'mm-island', ...msg }, location.origin); } catch {} };
function learnHello() {
  freshDaily();
  const id = S.stu.deck[0] || ownedIds()[0];
  toLearn({ type: 'hello', name: S.stu.name, candy: S.stu.candy, today: S.stu.daily.learn || 0, cap: RULES.LEARN_DAILY, buddy: id ? thumb(MON[id]) : '' });
}
function closeLearn() {
  closeSheet('learn');
  $('learnFrame').src = 'about:blank';
  $('dock').hidden = $('hud').hidden = false; $('homeHint').hidden = !S.scene;
  S.scene?.pause(false); S.busy = false;
  refreshHud();
}
$('openLearn').onclick = () => { sfx('tap'); openLearn(); };

// ======================= 🧭 원리 원정 =======================
initWonri({
  stu: () => S.stu,
  save: now => save(now),
  refreshHud,
  sidKey: () => S.sid || `${S.code}-${S.no}`,
  hub: () => (S.hub && S.sid ? S.hub : null),
  canEarn: g => canEarn(LEVELS.findIndex(L => L.g === g) >= 0 ? LEVELS.findIndex(L => L.g === g) : S.stu.level), // 단원 학년('e3') 기준
  practiceMsg: () => PRACTICE_MSG(),
  cfg: () => store.getWonriCfg(S.code),
});
$('openWonri').onclick = () => { sfx('tap'); closeSheet('study'); openWonri(); };
window.addEventListener('message', e => {
  if (e.origin !== location.origin || e.data?.src !== 'mm-learn' || !S.stu) return;
  if (e.data.type === 'close') closeLearn();
  if (e.data.type === 'ready') learnHello();
  if (e.data.type === 'reward') {
    if (S.stu.level > RULES.LEARN_MAX_LV || !canEarn()) return; // 2학년 이상·우리 반 학년보다 낮은 단계는 보상 없음
    freshDaily();
    const got = Math.max(0, Math.min(Number(e.data.n) || 0, RULES.LEARN_DAILY - (S.stu.daily.learn || 0)));
    S.stu.daily.learn = (S.stu.daily.learn || 0) + got;
    S.stu.candy += got; save(true); refreshHud();
    toLearn({ type: 'candy', candy: S.stu.candy, today: S.stu.daily.learn, got });
  }
});

// ======================= 몽몽 마을 =======================
const VG = { sel: null, tab: 'item', tool: 'place', item: 'flower_r', visiting: null, town: null };
const PLOTS = VILLAGE.COLS * VILLAGE.ROWS;
const myTown = () => S.stu.town || (S.stu.town = { plots: {} });
const ownedPlots = t => Object.keys(t.plots).length;

function openVillage() {
  if (!S.scene) return toast('3D를 켤 수 없는 기기라서 마을에 갈 수 없어요');
  if (S.busy) return;
  S.busy = true;
  closeSheet('settings');
  $('dock').hidden = $('homeHint').hidden = true;
  VG.visiting = null; VG.sel = null;
  showTown(myTown(), ownedIds().map(id => MON[id]));
  S.scene.villageEnter();
  openSheet('village');
  if (isYoung(S.stu.level)) speak('몽몽 마을이에요! 빈 땅을 눌러 봐요');
}
function showTown(town, mons) {
  VG.town = town;
  const V = S.scene.village;
  V.setData(town); V.setWalkers(mons); V.select(null); V.overview();
  $('vgTitle').textContent = VG.visiting ? `🏡 ${VG.visiting.name}의 마을` : '🏡 몽몽 마을';
  $('vgMine').hidden = !VG.visiting; $('vgFriends').hidden = !!VG.visiting;
  renderVPanel();
}
$('vgExit').onclick = () => {
  sfx('tap'); closeSheet('village');
  S.scene.villageExit(); save(true);
  $('dock').hidden = false; $('homeHint').hidden = false; S.busy = false; refreshHud();
};
$('vgMine').onclick = () => { sfx('tap'); VG.visiting = null; VG.sel = null; showTown(myTown(), ownedIds().map(id => MON[id])); };
$('vgFriends').onclick = async () => {
  sfx('tap');
  const all = await store.getTowns(S.code);
  const list = $('frList'); list.innerHTML = '';
  const rows = Object.entries(all).filter(([no]) => +no !== +S.no).sort((a, b) => a[0] - b[0]);
  if (!rows.length) list.innerHTML = '<p class="small">아직 마을을 가진 친구가 없어요.</p>';
  for (const [no, raw] of rows) {
    const f = store.normalize(raw), n = ownedPlots(f.town);
    const b = document.createElement('button');
    b.innerHTML = `<span>${no}번 ${esc(f.name)}</span><small>땅 ${n}칸 · 집 ${Object.values(f.town.plots).filter(p => p.h).length}채</small>`;
    b.onclick = () => {
      sfx('pop'); closeSheet('friends');
      VG.visiting = { no, name: f.name }; VG.sel = null;
      const mons = Object.keys(f.dex).map(id => MON[id]).filter(Boolean);
      showTown(f.town, mons);
      toast(`${esc(f.name)}의 마을에 놀러 왔어요! 👋`);
    };
    list.appendChild(b);
  }
  openSheet('friends');
};

function onVillageTap(L) {
  const V = S.scene.village;
  if (!L) { if (VG.sel != null && !VG.visiting && VG.town.plots[VG.sel]?.h) return; VG.sel = null; V.select(null); renderVPanel(); return; } // 꾸미는 중엔 길을 눌러도 선택 유지
  const P = VG.town.plots[L.plot];
  if (VG.sel !== L.plot) {
    VG.sel = L.plot; sfx('tap');
    V.select(L.plot, !VG.visiting && !!P?.h && VG.tab === 'item'); V.focus(L.plot);
    renderVPanel(); return;
  }
  if (VG.visiting || !P || !P.h || VG.tab !== 'item') return;
  editCell(L.plot, L.cx, L.cz);
}

function editCell(i, cx, cz) {
  const P = myTown().plots[i], s = S.stu, V = S.scene.village;
  const at = P.items.findIndex(a => a[1] === cx && a[2] === cz);
  if (VG.tool === 'remove') {
    if (at < 0) return;
    const [id] = P.items.splice(at, 1)[0];
    s.candy += VILLAGE.ITEMS[id]?.price || 0; sfx('pop');
  } else if (VG.tool === 'rotate') {
    if (at < 0) return;
    P.items[at][3] = (P.items[at][3] + 1) % 4; sfx('tap');
  } else {
    if (at >= 0) { P.items[at][3] = (P.items[at][3] + 1) % 4; sfx('tap'); } // 이미 있으면 돌리기
    else {
      const it = VILLAGE.ITEMS[VG.item];
      if (isHouseCell(cx, cz)) return toast('집 자리에는 놓을 수 없어요');
      if (P.items.length >= 40) return toast('한 땅에 40개까지 놓을 수 있어요');
      if (s.candy < it.price) return toast(`별사탕이 ${it.price - s.candy}개 모자라요 🍬`);
      s.candy -= it.price; P.items.push([VG.item, cx, cz, 0]); sfx('coin');
    }
  }
  V.buildPlot(i); V.flashCell(i, cx, cz);
  save(); refreshHud(); renderVPanel();
}

function renderVPanel() {
  const el = $('vgPanel'), s = S.stu, i = VG.sel;
  if (i == null) {
    const n = ownedPlots(VG.town);
    el.innerHTML = VG.visiting ? `<p class="lead">땅을 눌러 구경해요. 땅 ${n}칸 · 집 ${Object.values(VG.town.plots).filter(p => p.h).length}채</p>`
      : `<p class="lead">땅을 눌러 보세요! 빈 땅을 사서 집을 짓고 꾸밀 수 있어요. <small>(끌어서 둘러보기 · 두 손가락으로 확대)</small></p><p class="small">내 땅 ${n}/${PLOTS}칸 · 별사탕 🍬${s.candy}</p>`;
    return;
  }
  const P = VG.town.plots[i];
  if (VG.visiting) { el.innerHTML = `<p class="lead">${P ? (P.h ? `${VILLAGE.HOUSES[P.h].icon} ${VILLAGE.HOUSES[P.h].name} · 꾸미기 ${P.items.length}개` : '집을 지을 땅이에요') : '빈 땅이에요'}</p>`; return; }
  if (!P) {
    const price = VILLAGE.PLOT_PRICE(ownedPlots(myTown()));
    el.innerHTML = `<h3>🪧 빈 땅</h3><p class="lead">이 땅을 사면 집을 짓고 마당을 꾸밀 수 있어요.</p><div class="vg-row"><button class="btn primary" id="vgBuy">🍬${price} 땅 사기</button><span class="small">내 별사탕 🍬${s.candy}</span></div>`;
    $('vgBuy').disabled = s.candy < price;
    $('vgBuy').onclick = () => {
      if (s.candy < price || myTown().plots[i]) return;
      s.candy -= price; myTown().plots[i] = { h: '', wall: VILLAGE.WALLS[0], roof: VILLAGE.ROOFS[0], items: [] };
      save(true); refreshHud(); sfx('win'); S.scene.village.buildPlot(i);
      toast('🎉 내 땅이 생겼어요! 이제 집을 지어요'); renderVPanel();
    };
    return;
  }
  if (!P.h) {
    el.innerHTML = `<h3>🏗️ 어떤 집을 지을까?</h3><div class="vg-items" id="vgHouses"></div>`;
    for (const [k, h] of Object.entries(VILLAGE.HOUSES)) {
      const b = document.createElement('button'); b.className = 'vg-item house';
      b.innerHTML = `<i>${h.icon}</i>${h.name}<span>🍬${h.price}</span>`; b.disabled = s.candy < h.price;
      b.onclick = () => buildHouseAt(i, k);
      $('vgHouses').appendChild(b);
    }
    return;
  }
  const tabs = `<div class="vg-tabs"><button data-t="item" class="${VG.tab === 'item' ? 'on' : ''}">🌷 마당 꾸미기</button><button data-t="house" class="${VG.tab === 'house' ? 'on' : ''}">🏠 집 꾸미기</button></div>`;
  if (VG.tab === 'house') {
    el.innerHTML = tabs + `<p class="small">벽 색 (🍬${VILLAGE.RECOLOR})</p><div class="vg-row" id="vgWalls"></div><p class="small">지붕 색 (🍬${VILLAGE.RECOLOR})</p><div class="vg-row" id="vgRoofs"></div><p class="small">집 바꾸기</p><div class="vg-items" id="vgHouses"></div>`;
    const sw = (box, arr, key) => arr.forEach(c => {
      const b = document.createElement('button'); b.className = 'swatch' + (P[key] === c ? ' on' : ''); b.style.background = c;
      b.onclick = () => {
        if (P[key] === c) return;
        if (s.candy < VILLAGE.RECOLOR) return toast('별사탕이 모자라요 🍬');
        s.candy -= VILLAGE.RECOLOR; P[key] = c; sfx('pop'); save(); refreshHud(); S.scene.village.buildPlot(i); renderVPanel();
      };
      $(box).appendChild(b);
    });
    sw('vgWalls', VILLAGE.WALLS, 'wall'); sw('vgRoofs', VILLAGE.ROOFS, 'roof');
    for (const [k, h] of Object.entries(VILLAGE.HOUSES)) {
      if (k === P.h) continue;
      const b = document.createElement('button'); b.className = 'vg-item house';
      b.innerHTML = `<i>${h.icon}</i>${h.name}<span>🍬${h.price}</span>`; b.disabled = s.candy < h.price;
      b.onclick = () => buildHouseAt(i, k);
      $('vgHouses').appendChild(b);
    }
  } else {
    el.innerHTML = tabs + `<div class="vg-row" style="margin-bottom:6px"><button class="btn mini ${VG.tool === 'place' ? 'primary' : ''}" data-tool="place">✋ 놓기</button><button class="btn mini ${VG.tool === 'rotate' ? 'primary' : ''}" data-tool="rotate">↻ 돌리기</button><button class="btn mini ${VG.tool === 'remove' ? 'primary' : ''}" data-tool="remove">🧹 치우기(환불)</button><span class="small">물건을 고르고 땅의 칸을 눌러요 · ${P.items.length}/40</span></div><div class="vg-items" id="vgItems"></div>`;
    for (const [k, it] of Object.entries(VILLAGE.ITEMS)) {
      const b = document.createElement('button'); b.className = 'vg-item' + (VG.item === k && VG.tool === 'place' ? ' on' : '');
      b.innerHTML = `<i>${it.icon}</i>${it.name}<span>🍬${it.price}</span>`;
      b.onclick = () => { VG.item = k; VG.tool = 'place'; sfx('tap'); renderVPanel(); };
      $('vgItems').appendChild(b);
    }
    el.querySelectorAll('[data-tool]').forEach(b => (b.onclick = () => { VG.tool = b.dataset.tool; sfx('tap'); renderVPanel(); }));
  }
  el.querySelectorAll('[data-t]').forEach(b => (b.onclick = () => { VG.tab = b.dataset.t; sfx('tap'); S.scene.village.select(i, VG.tab === 'item'); renderVPanel(); }));
}

function buildHouseAt(i, k) {
  const P = myTown().plots[i], h = VILLAGE.HOUSES[k], s = S.stu;
  if (!P || s.candy < h.price) return toast('별사탕이 모자라요 🍬');
  s.candy -= h.price; P.h = k;
  P.items = P.items.filter(a => !isHouseCell(a[1], a[2]));
  save(true); refreshHud(); sfx('win');
  S.scene.village.buildPlot(i); S.scene.village.select(i, VG.tab === 'item');
  toast(`${h.icon} ${h.name}을 지었어요! 마당도 꾸며 봐요`);
  if (isYoung(s.level)) speak(`${h.name}을 지었어요!`);
  renderVPanel();
}

// ======================= 설정 =======================
function openSettings() {
  const s = S.stu;
  $('setSound').textContent = getSound() ? '켜짐 🔊' : '꺼짐 🔇';
  const vs = $('setVoice'), cloud = Voice.hasCloud();
  const VN = { Aoede: '하늘 (밝은 여자)', Kore: '나래 (또렷한 여자)', Leda: '이슬 (차분한 여자)', Zephyr: '바람 (상냥한 여자)', Despina: '보라 (부드러운 여자)', Puck: '하준 (명랑한 남자)', Charon: '도윤 (차분한 남자)', Fenrir: '지호 (힘찬 남자)' };
  vs.innerHTML = Voice.VOICES.map(v => `<option value="${v}" ${v === Voice.getVoice() ? 'selected' : ''}>${VN[v] || v}</option>`).join('');
  vs.disabled = !cloud;
  $('setVoiceNote').textContent = cloud ? '자연스러운 목소리(AI 음성)를 쓰고 있어요. 한 번 들은 말은 기기에 저장돼서 다음엔 바로 나와요.' : '지금은 기기 기본 목소리예요. 자연 음성 서버를 연결하면 훨씬 자연스러워져요 (setup.html 안내).';
  $('setLv').textContent = LEVELS[s.level].name;
  $('setLvGrid').hidden = true;
  const tot = k => s.stats[k].c + s.stats[k].w;
  $('setStats').textContent = SUBJECTS.map(sj => `${sj.icon}${s.stats[sj.key].c}/${tot(sj.key)}`).join(' · ') + ` · 대결 ${s.wins}승 ${s.losses}패`;
  $('setMode').textContent = (S.online ? `온라인 (${S.code} ${S.no}번)` : `로컬 (${S.code} ${S.no}번, 이 기기에만)`) + (S.hub && S.sid ? ' · 💰 MKL 학급 연결' : '');
  $('setHub').hidden = !(S.hub && S.sid);   // 🏠 우리반 체크보드(MKL 상점·오늘 할 일)로
  openSheet('settings');
}
$('setVoice').onchange = e => { Voice.setVoice(e.target.value); speak([['안녕! 나는 몽몽이야. 같이 공부하자!', 'ko'], ['Hello, nice to meet you!', 'en']]); };
$('setVoiceTry').onclick = () => speak([['안녕! 나는 몽몽이야. 같이 공부하자!', 'ko'], ['Hello, nice to meet you!', 'en']]);
$('setSound').onclick = () => { setSound(!getSound()); store.remember.set('sound', getSound()); openSettings(); sfx('tap'); };
$('setLvBtn').onclick = () => {
  const g = $('setLvGrid'); g.hidden = !g.hidden;
  renderLvGrid(g, S.stu.level, lv => { S.stu.level = lv; save(true); refreshHud(); $('setLv').textContent = LEVELS[lv].name; toast(`${LEVELS[lv].name} 문제로 바꿨어요${canEarn(lv) ? '' : '<br><small>우리 반 학년보다 낮아서 연습 모드예요 (별사탕·MKL 없음)</small>'}`, 2800); });
};
$('setLogout').onclick = async () => {
  await save(true);
  closeSheet('settings');
  S.stu = null; S.no = null; setQuizUser(null);
  S.hubOff?.(); S.hubOff = null;
  await store.unbind(S.code);
  if (S.hub) { await S.hub.logout(); S.sid = null; } // 학급 로그인도 풀기 (다음엔 비밀번호 필요)
  showLogin();
  if (S.code && S.hub) { renderNumGrid(); lgShow('lgNum'); }
  else if (S.code) { LG.roster = await store.getRoster(S.code); renderNumGrid(); lgShow('lgNum'); }
};

window.addEventListener('visibilitychange', () => { if (document.hidden) save(true); });

boot();
