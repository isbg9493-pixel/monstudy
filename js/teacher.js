// 교사 현황판 — 반 학생 기록 보기, 단계 바꾸기, 비밀 숫자 초기화
// + 📊 원정 학습 현황(학생 × 단원 5칸, 고난도 한 줄 설명) · MKL 학급 허브(체크보드) 연결 · 🧭 원리 원정 문제은행 검수
import * as store from './store.js?v=20261220c';
import { LEVELS, SUBJECTS, today } from './levels.js?v=20261220c';
import { MONS } from './mons.js?v=20261220c';
import { HUB_DEFAULT, FIREBASE_CONFIG } from './config.js?v=20261220c';
import { loadEngine, loadBankClient } from './engine.js?v=20261220c';
import { $, esc, toast } from './ui.js?v=20261220c';
import { watchFrac } from './frac.js?v=20261220c';
import { kindName } from './quiz/kinds.js?v=20261220c';

let CODE = null, DATA = {}, LINK = '';
const RUN = { logs: null, names: {}, hub: null };   // 🏃 달려라! 원리 원정대 기록(아래 loadRun)
const st = await store.initStore();
// 🛡️ 보안 규칙 도우미 (js/rules-card.js): 최신인지 확인 + 규칙 복사 + Firebase 규칙 화면 바로가기.
// 규칙을 바꾸면 RULES_VER 와 database.rules.json 의 _rv 를 함께 올린다
const RULES_VER = 'r20261213a';
function rulesCard(el) {
  const f = store.getFb();
  if (!st.online || !f || !window.RulesCard) return;
  window.RulesCard.mount({ ver: RULES_VER, projectId: FIREBASE_CONFIG.projectId, dbURL: FIREBASE_CONFIG.databaseURL, card: el || null,
    get: p => f.api.get(f.api.ref(f.db, p)).then(s => s.val()) });
}
rulesCard(null);
$('tMode').textContent = st.online ? '🌐 온라인 모드 — 서버에 저장된 반 기록을 봐요.' : '💾 로컬 모드 — 이 기기에서 플레이한 기록만 보여요. (로컬 반의 교사 PIN은 0000)';
// 체크보드 교사 화면 바로가기: teacher.html?code=반코드 → 반 코드를 채우고, 이 기기가 전에 교사로 들어온 적 있으면 PIN 없이 바로 입장
const qCode = store.cleanCode(new URLSearchParams(location.search).get('code') || '');
$('tCode').value = qCode || store.remember.get('tcode') || store.remember.get('code') || '';

$('tGo').onclick = async () => {
  const code = store.cleanCode($('tCode').value), pin = $('tPin').value.trim();
  if (!code || !pin) return toast('반 코드와 PIN을 넣어요');
  if (!(await store.checkTeacher(code, pin))) return toast('반 코드나 PIN이 맞지 않아요');
  store.remember.set('tcode', code);
  enter(code);
};
{
  const c0 = store.cleanCode($('tCode').value);
  if (c0 && await store.teacherDevice(c0)) enter(c0);
}

async function enter(code) {
  CODE = code;
  const meta = await store.getClassMeta(code);
  $('tTitle').textContent = `${meta?.name || code} (${code})`;
  $('loginBox').hidden = true; $('board').hidden = false;
  if (st.online && store.TEACHER_KEY_OK === false) {
    $('tKeyWarn').hidden = false; // 다른 열쇠가 먼저 들어가 있음 → 교사 쓰기(단계·초기화·연결·승인)가 막힘
  }
  rulesCard($('rcBox'));
  $('hubBox').hidden = !st.online; $('wonriBox').hidden = false; $('progBox').hidden = false;
  load().finally(async () => { await loadWonri(); await loadProg(); });   // 학생 학년을 알아야 우리 반 학년을 먼저 보여 줌
  loadHub();
}
$('tRefresh').onclick = () => load().then(drawProg).then(() => RUN.logs && loadRun());

async function load() {
  DATA = await store.getAllStudents(CODE);
  render();
}

const rate = s => { const t = s.c + s.w; return t ? Math.round((s.c / t) * 100) : null; };
const rateCell = s => {
  const r = rate(s); if (r === null) return '<span class="muted">-</span>';
  const bg = r >= 80 ? '#c9f5e2' : r >= 60 ? '#fff1b8' : '#ffd6d6';
  return `<span class="rate" style="background:${bg}">${r}%</span><br><span class="muted">${s.c + s.w}문제</span>`;
};
const ago = t => {
  if (!t) return '-';
  const m = Math.round((Date.now() - t) / 60000);
  return m < 1 ? '방금' : m < 60 ? `${m}분 전` : m < 1440 ? `${Math.round(m / 60)}시간 전` : `${Math.round(m / 1440)}일 전`;
};
// 원정: [5칸 모두 통과한 단원 수, 한 칸이라도 통과한 단원 수]
const wonriCount = s => {
  const us = Object.values(s.wonri?.u || {});
  return [us.filter(u => Object.keys(u.p || {}).length >= 5).length, us.filter(u => Object.keys(u.p || {}).length).length];
};

// ---------- 🎯 유형별 정답률: 반 전체 + 유형을 누르면 학생별 ----------
const KD = { subj: 'math', sel: null };
function drawKinds() {
  const rows = Object.entries(DATA).map(([no, s]) => [no, store.normalize(s)]).sort((a, b) => a[0] - b[0]);
  $('kindBox').hidden = false;
  const sel = $('kdSubj');
  if (!sel.options.length) { sel.innerHTML = SUBJECTS.map(sj => `<option value="${sj.key}">${sj.icon} ${sj.name}</option>`).join(''); sel.onchange = () => { KD.subj = sel.value; KD.sel = null; drawKinds(); }; $('kdMin').onchange = drawKinds; }
  const agg = {};   // 유형 → {c, w, who: [[번호, 이름, c, w]]}
  for (const [no, s] of rows) for (const [k, a] of Object.entries(s.ts?.[KD.subj] || {})) {
    const o = agg[k] || (agg[k] = { c: 0, w: 0, who: [] });
    o.c += a[0]; o.w += a[1]; if (a[0] + a[1]) o.who.push([no, s.name, a[0], a[1]]);
  }
  const min = $('kdMin').checked ? 10 : 1;
  const list = Object.entries(agg).map(([k, o]) => ({ k, ...o, n: o.c + o.w, p: Math.round((o.c / Math.max(1, o.c + o.w)) * 100) })).filter(o => o.n >= min).sort((a, b) => a.p - b.p);
  const col = p => (p < 50 ? '#ff7a7a' : p < 75 ? '#ffc94d' : '#5fcf9a');
  $('kdList').innerHTML = list.length ? list.map(o => `<button class="kd-row ${KD.sel === o.k ? 'on' : ''}" data-k="${o.k}"><span>${esc(kindName(KD.subj, o.k))}</span><div class="kd-bar"><i style="width:${o.p}%;background:${col(o.p)}"></i></div><b>${o.p}% <small>${o.c}/${o.n}</small></b></button>`).join('')
    : '<p class="muted">아직 기록이 없어요. 학생이 이 과목을 풀면 유형마다 맞음·틀림이 쌓여요. (정답률이 낮은 유형부터 보여 줘요)</p>';
  $('kdList').querySelectorAll('[data-k]').forEach(b => (b.onclick = () => { KD.sel = KD.sel === b.dataset.k ? null : b.dataset.k; drawKinds(); }));
  const o = KD.sel && agg[KD.sel];
  $('kdDetail').innerHTML = o ? `<div class="kd-who"><b>${esc(kindName(KD.subj, KD.sel))}</b> — 학생별 (정답률 낮은 순)<br>` + o.who.map(([no, nm, c, w]) => [no, nm, c, w, Math.round((c / (c + w)) * 100)]).sort((a, b) => a[4] - b[4])
    .map(([no, nm, c, w, p]) => `<span class="${p < 50 ? 'low' : p < 75 ? 'mid' : ''}">${no}번 ${esc(nm)} ${p}% (${c}/${c + w})</span>`).join('') + '</div>' : '';
}

function render() {
  drawKinds();
  const rows = Object.entries(DATA).map(([no, s]) => [no, store.normalize(s), s]).sort((a, b) => a[0] - b[0]);
  const active = rows.filter(([, s]) => s.daily.d === today()).length;
  const tot = k => rows.reduce((a, [, s]) => a + s.stats[k].c + s.stats[k].w, 0);
  $('tSum').innerHTML = `<div>👥 ${rows.length}명</div><div>🟢 오늘 접속 ${active}명</div>` + SUBJECTS.map(sj => `<div>${sj.icon} ${sj.name} ${tot(sj.key)}문제</div>`).join('');
  let h = '<tr><th>번호</th><th>이름</th><th>단계</th><th>🍬</th><th>📒 카드</th><th>🧭 원정</th>' + SUBJECTS.map(sj => `<th>${sj.icon}${sj.name}</th>`).join('') + '<th>오늘 🍬</th><th>⚔️ 전적</th><th>최근</th><th>관리</th></tr>';
  for (const [no, s] of rows) {
    const d = s.daily;
    const todayCandy = d.d === today() ? SUBJECTS.reduce((a, sj) => a + (d[sj.key] || 0), 0) + (d.learn || 0) + (d.game || 0) + (d.wonri || 0) : 0;
    const [wc, wa] = wonriCount(s);
    const note = Object.entries(s.wonri?.u || {}).map(([, u]) => u.note).filter(Boolean).sort((a, b) => (a.d < b.d ? 1 : -1))[0];
    h += `<tr><td>${no}</td><td><b>${esc(s.name)}</b></td>
      <td><select data-lv="${no}">${LEVELS.map(L => `<option value="${L.lv}" ${L.lv === s.level ? 'selected' : ''}>${L.name}</option>`).join('')}</select></td>
      <td>${s.candy}</td><td>${Object.keys(s.seen).length}/${MONS.length}</td>
      <td title="${note ? esc(`${note.d} ✍️ ${note.w}`) : ''}">${wa ? `🏁${wc} / ${wa}${note ? ' ✍️' : ''}` : '<span class="muted">-</span>'}</td>
      ${SUBJECTS.map(sj => `<td>${rateCell(s.stats[sj.key])}</td>`).join('')}
      <td>${todayCandy}</td><td>${s.wins}승 ${s.losses}패</td><td>${ago(s.last)}</td>
      <td>${LINK ? `<button data-key="${no}">섬 열쇠 초기화</button> ` : `<button data-reset="${no}">PIN 초기화</button> `}<button data-del="${no}">삭제</button></td></tr>`;
  }
  if (!rows.length) h += `<tr><td colspan="13" class="muted">아직 들어온 학생이 없어요</td></tr>`;
  $('tTable').innerHTML = h;
  $('tTable').querySelectorAll('[data-lv]').forEach(sel => (sel.onchange = async () => {
    await store.updateStudentField(CODE, sel.dataset.lv, 'level', +sel.value);
    toast(`${sel.dataset.lv}번 단계 → ${LEVELS[+sel.value].name}`);
  }));
  $('tTable').querySelectorAll('[data-reset]').forEach(b => (b.onclick = async () => {
    if (!await AK.confirm(`${b.dataset.reset}번 학생의 비밀 숫자를 초기화할까요?`)) return;
    await store.updateStudentField(CODE, b.dataset.reset, 'pinHash', '');
    await store.resetKey(CODE, b.dataset.reset);
    toast('초기화했어요. 학생이 처음 누른 4자리가 새 비밀 숫자예요');
  }));
  $('tTable').querySelectorAll('[data-key]').forEach(b => (b.onclick = async () => {
    if (!await AK.confirm(`${b.dataset.key}번 학생의 섬 열쇠를 초기화할까요?\n(체크보드에서 비밀번호를 바꿨거나 "섬 열쇠가 맞지 않아요"가 뜰 때) 학생이 다음에 넣는 학급 비밀번호로 새 열쇠가 생겨요.`)) return;
    try { await store.resetKey(CODE, b.dataset.key); toast('섬 열쇠를 초기화했어요'); } catch { toast('초기화가 안 됐어요 (교사 열쇠 확인)'); }
  }));
  $('tTable').querySelectorAll('[data-del]').forEach(b => (b.onclick = async () => {
    if (!await AK.confirm(`${b.dataset.del}번 학생 기록을 모두 지울까요? 되돌릴 수 없어요.`, { danger: true, ok: "지우기" })) return;
    await store.deleteStudent(CODE, b.dataset.del);
    toast('지웠어요'); load();
  }));
}

$('tCsv').onclick = () => {
  const head = ['번호', '이름', '단계', '별사탕', '카드수', '원정완주', '원정시작', ...SUBJECTS.flatMap(sj => [`${sj.name}정답`, `${sj.name}오답`]), '승', '패'];
  const lines = [head.join(',')];
  for (const [no, raw] of Object.entries(DATA).sort((a, b) => a[0] - b[0])) {
    const s = store.normalize(raw);
    lines.push([no, `"${s.name.replace(/"/g, '""')}"`, LEVELS[s.level].name, s.candy, Object.keys(s.seen).length, ...wonriCount(s), ...SUBJECTS.flatMap(sj => [s.stats[sj.key].c, s.stats[sj.key].w]), s.wins, s.losses].join(','));
  }
  const blob = new Blob(['﻿' + lines.join('\n')], { type: 'text/csv' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `MKLWORLD_${CODE}_${today()}.csv`; a.click();
};

// ======================= 🏃 달려라! 원리 원정대 기록 (2026-12-20) =======================
// 달리기 게임(mathrun)은 체크보드로 로그인하고 단원 기록을 체크보드 applog/mathrun/{sid}/{단원} 에 남긴다(엔진 bank-client v1.9).
// 선생님만 읽을 수 있어서, 이 기기가 체크보드 선생님으로 한 번 로그인해야 한다(체크보드 교사 비밀번호 — 기기에 기억됨).
const runOf = (no, uid) => (RUN.logs ? (RUN.logs['s' + String(no).padStart(2, '0')] || {})[uid] : null);
const runBadge = (r) => (!r ? '' : `<span class="pg-run ${r.p ? 'on' : ''}" title="달리기 원정">🏃${r.p ? '★'.repeat(Math.max(1, r.s || 0)) : '…'}</span>`);
async function loadRun() {
  const box = $('runState'); if (!box) return;
  if (!st.online || !LINK) { box.innerHTML = '<span class="muted">🏃 달려라! 원리 원정대 기록은 체크보드(학급 허브)에 연결된 반에서 보여요.</span>'; return; }
  box.innerHTML = '🏃 달리기 원정 기록 불러오는 중…';
  try {
    const B = await loadBankClient();
    const hub = RUN.hub || (RUN.hub = await B.connectHub(LINK, { name: 'mkl-hub-teacher' }));
    if (!hub.appLogs) { box.innerHTML = '⚠️ 엔진(wonri-engine)이 옛것이에요. 잠시 뒤 새로 고침해 주세요.'; return; }
    if (!(await hub.isTeacher())) {
      box.innerHTML = `🏃 달리기 원정 기록은 체크보드 <b>선생님 비밀번호</b>로 한 번 열어요(이 기기에 기억). <input id="runPw" type="password" placeholder="체크보드 교사 비밀번호" style="width:180px"> <button class="btn mini" id="runGo">열기</button>`;
      $('runGo').onclick = async () => {
        const ok = await hub.teacherLogin($('runPw').value.trim());
        if (!ok) return toast('비밀번호가 맞지 않아요');
        loadRun();
      };
      return;
    }
    const [logs, list] = await Promise.all([hub.appLogs('mathrun'), hub.roster().catch(() => [])]);
    if (logs == null) { box.innerHTML = '⚠️ 체크보드 보안 규칙이 옛것이에요 — 체크보드 ⚙️ 설정 → 🔐 규칙 복사 → Firebase 에 게시해 주세요.'; return; }
    RUN.logs = logs; RUN.names = Object.fromEntries((list || []).map(r => [r.sid, r.name]));
    const n = Object.keys(logs).length;
    box.innerHTML = `🏃 달려라! 원리 원정대 — ${n}명 기록 · 칸 아래 <span class="pg-run on">🏃★★</span> = 달리기 통과·별, <span class="pg-run">🏃…</span> = 도전 중 <button class="btn mini" id="runRe">새로 고침</button>`;
    $('runRe').onclick = () => loadRun();
    drawProg();
  } catch (e) { console.warn(e); box.innerHTML = '❌ 체크보드에 연결하지 못했어요(인터넷·연결 코드 확인).'; }
}

// ======================= 💰 MKL 학급 허브 연결 =======================
async function loadHub() {
  if (!st.online) return;
  LINK = await store.getLink(CODE);
  $('hubCode').value = LINK || HUB_DEFAULT;
  $('hubState').innerHTML = LINK ? '🟢 연결됨 — 확인 중…' : '⚪ 아직 연결 안 됨 (학생은 섬 비밀 숫자로 들어와요)';
  render();
  if (LINK) testHub(LINK).then(msg => ($('hubState').innerHTML = '🟢 연결됨 — ' + msg));
  loadRun();
}
// 연결 코드로 체크보드에 붙어 명단·원정 MKL 상한을 읽어 본다
async function testHub(code) {
  try {
    const B = await loadBankClient();
    if (!B.configFromCode(code)) return '❌ 연결 코드 모양이 달라요 (apiKey.projectId.region)';
    const hub = await B.connectHub(code, { name: 'mkl-hub-teacher' });
    const [name, list] = await Promise.all([hub.className().catch(() => ''), hub.roster()]);
    const app = await new Promise(res => { hub.start('_none').then(h => res(h.apps?.wonri || null)); });
    hub.stop();
    const capTxt = app ? (app.on ? `원정 MKL 하루 ${app.cap}` : '⚠️ 체크보드에서 원리 원정 적립이 꺼져 있어요') : '⚠️ 체크보드 💰 MKL 메뉴를 한 번 열어 주세요(기본 상한 만들기)';
    return `${esc(name || '체크보드')} · 명단 ${list.length}명 · ${capTxt}`;
  } catch (e) {
    console.warn(e);
    return '❌ 체크보드에 연결하지 못했어요 (코드·인터넷 확인, 엔진 저장소 Pages 켜짐 확인)';
  }
}
$('hubSave').onclick = async () => {
  const code = $('hubCode').value.trim();
  $('hubState').textContent = '확인 중…';
  const msg = await testHub(code);
  if (msg.startsWith('❌')) { $('hubState').innerHTML = msg; return; }
  if (!await AK.confirm('이 반을 학급 허브에 연결할까요?\n학생은 다음부터 체크보드 이름·비밀번호로 들어와요. (섬 기록은 그대로)')) { $('hubState').textContent = ''; return; }
  await store.setLink(CODE, code);
  LINK = code; render();
  $('hubState').innerHTML = '🟢 연결됨 — ' + msg;
  toast('연결했어요');
};
$('hubCut').onclick = async () => {
  if (!LINK) return toast('연결돼 있지 않아요');
  if (!await AK.confirm('연결을 끊을까요? 학생은 다시 섬 비밀 숫자로 들어와요. (처음이면 새로 만들어요)')) return;
  await store.setLink(CODE, '');
  LINK = ''; render();
  $('hubState').textContent = '⚪ 연결 끊음';
};

// ======================= 🧭 원리 원정 문제은행 검수 =======================
let E = null, CFG = { all: false, ok: {} }, RV = { unit: null, seed: 1 };
async function loadWonri() {
  try { E = await loadEngine(); } catch (e) { $('rvSum').textContent = '❌ 엔진(wonri-engine)을 불러오지 못했어요. 저장소의 GitHub Pages가 켜져 있는지 확인해 주세요.'; return; }
  CFG = await store.getWonriCfg(CODE);
  $('wnAll').checked = CFG.all;
  const sel = $('rvUnit');
  sel.innerHTML = '';
  // 학습 단계(LEVELS)에 있는 학년을 모두 훑어, 교과 단원 지도(문제은행 있음)만 목록에 넣는다. 기초 지도(basic)는 검수할 문항이 없어 뺀다.
  const grades = [...new Set(Object.values(LEVELS).map(l => l.g).filter(Boolean))];
  for (const subject of ['math', 'lit']) for (const g of grades) {
    const L = await E.listUnits(g, { subject }).catch(() => null); if (!L || L.basic) continue;
    const grp = document.createElement('optgroup');
    grp.label = `${L.name} ${subject === 'lit' ? '문해' : '수학'}`;
    for (const [t, us] of Object.entries(L.terms)) for (const u of us) grp.insertAdjacentHTML('beforeend', `<option value="${u.id}">${esc(L.name)} ${t}학기 · ${esc(u.title)}</option>`);
    if (grp.children.length) sel.appendChild(grp);
  }
  // 우리 반 학생들이 가장 많이 있는 학년을 먼저 보여 준다
  const cnt = {}; Object.values(DATA || {}).forEach(s => { const gg = LEVELS[s.level]?.g; if (gg) cnt[gg] = (cnt[gg] || 0) + 1; });
  const top = Object.keys(cnt).sort((a, b) => cnt[b] - cnt[a]).find(gg => sel.querySelector(`option[value^="${gg}-"]`));
  if (top) sel.value = sel.querySelector(`option[value^="${top}-"]`).value;
  RV.unit = sel.value;
  drawReview();
}
$('wnAll').onchange = async e => {
  if (e.target.checked && !await AK.confirm('검수 전 문항도 학생에게 바로 낼까요?\n(AI가 만든 문항이라 가끔 어색할 수 있어요. 승인을 마치면 꺼 주세요)')) { e.target.checked = false; return; }
  await store.setWonriAll(CODE, e.target.checked); CFG.all = e.target.checked;
  toast(CFG.all ? '검수 전 문항도 내요' : '승인한 문항만 내요');
};
$('rvUnit').onchange = () => { RV.unit = $('rvUnit').value; drawReview(); };
$('rvShuffle').onclick = () => { RV.seed++; drawReview(); };
const STEPN = { apply: '② 적용 장면', use: '④ 응용', deep: '⑤ 생각 고난도' };

async function drawReview() {
  if (!E || !RV.unit) return;
  const items = await E.getBank(RV.unit, null, { all: true, seed: 'review|' + RV.seed });
  const okN = items.filter(q => q.reviewed || CFG.ok[q.id]).length;
  $('rvSum').innerHTML = `문항 ${items.length}개 중 <b>${okN}</b>개 승인 · 아직 ${items.length - okN}개`;
  $('rvList').innerHTML = items.map(q => {
    const ok = q.reviewed || CFG.ok[q.id];
    const ways = q.mech ? `<div class="muted">🛠 ${esc(q.mech.title)}</div><ol>${q.mech.steps.map(x => `<li>${x}</li>`).join('')}</ol><div class="muted">💡 ${esc(q.meaning.title)}</div><ol>${q.meaning.steps.map(x => `<li>${x}</li>`).join('')}</ol>` : '';
    const hints = q.hints ? `<ol>${q.hints.map(x => `<li>${x}</li>`).join('')}</ol><div class="muted">✍️ ${q.write || ''}</div>` : (q.hint ? `<div class="muted">💡 ${q.hint}</div>` : '');
    return `<div class="rv-item ${ok ? 'ok' : ''}"><div class="rv-head"><span class="tag step">${STEPN[q.step] || q.step}</span><span class="tag">${esc(q.id)}</span>
      ${q.reviewed ? '<b>✅ 엔진에서 검수됨</b>' : `<label><input type="checkbox" data-ok="${esc(q.id)}" ${ok ? 'checked' : ''}> 승인</label>`}</div>
      <div class="rv-text">${q.text}</div>
      <div>정답 <b>${esc(q.answer)}</b>${q.options ? ` · 보기 ${q.options.map(o => o.html).join(' ')}` : ''}</div>
      ${q.explain ? `<div class="muted">풀이: ${q.explain}</div>` : ''}${ways}${hints}</div>`;
  }).join('') || '<p class="muted">이 단원은 문제은행이 없어요.</p>';
  $('rvList').querySelectorAll('[data-ok]').forEach(c => (c.onchange = async () => {
    await store.setWonriOk(CODE, [c.dataset.ok], c.checked);
    if (c.checked) CFG.ok[c.dataset.ok] = true; else delete CFG.ok[c.dataset.ok];
    c.closest('.rv-item').classList.toggle('ok', c.checked);
    const n = items.filter(q => q.reviewed || CFG.ok[q.id]).length;
    $('rvSum').innerHTML = `문항 ${items.length}개 중 <b>${n}</b>개 승인 · 아직 ${items.length - n}개`;
  }));
}
async function setAll(on) {
  if (!E) return;
  const items = await E.getBank(RV.unit, null, { all: true });
  const ids = items.filter(q => !q.reviewed).map(q => q.id);
  if (!ids.length) return;
  if (!await AK.confirm(on ? `이 단원 ${ids.length}문항을 모두 승인할까요?` : '이 단원 승인을 모두 취소할까요?')) return;
  await store.setWonriOk(CODE, ids, on);
  ids.forEach(id => (on ? (CFG.ok[id] = true) : delete CFG.ok[id]));
  drawReview(); toast(on ? '모두 승인했어요' : '모두 취소했어요');
}
$('rvAllOk').onclick = () => setAll(true);
$('rvAllNo').onclick = () => setAll(false);

// ======================= 📊 원정 학습 현황 =======================
// 학생 × 단원 표: 칸마다 5칸(디딤·적용·드릴·응용·고난도) 통과 표시. 데이터는 students/{no}.wonri.u[단원].p(첫 통과 날짜)·best·note
const WST = [['didim', '디딤'], ['apply', '적용'], ['drill', '드릴'], ['use', '응용'], ['deep', '고난도']];
const PG = { grade: null, term: null, maps: {}, sel: null };
watchFrac($('pgDetail')); watchFrac($('pgNotes')); watchFrac($('rvList'));

async function loadProg() {
  if (!E) return;
  const grades = [...new Set(Object.values(LEVELS).map(l => l.g).filter(Boolean))];
  const opts = [];
  for (const subject of ['math', 'lit']) for (const g of grades) {
    const L = await E.listUnits(g, { subject }).catch(() => null); if (!L) continue;
    const key = `${g}|${subject}`; PG.maps[key] = L;
    opts.push(`<option value="${key}">${esc(L.name)} ${subject === 'lit' ? '문해' : '수학'}</option>`);
  }
  $('pgGrade').innerHTML = opts.join('');
  // 우리 반 학생이 가장 많은 학년의 수학을 먼저
  const cnt = {}; Object.values(DATA || {}).forEach(s => { const g = LEVELS[s.level]?.g; if (g) cnt[g] = (cnt[g] || 0) + 1; });
  const top = Object.keys(cnt).sort((a, b) => cnt[b] - cnt[a])[0];
  if (top && PG.maps[`${top}|math`]) $('pgGrade').value = `${top}|math`;
  PG.grade = $('pgGrade').value; PG.term = null;
  drawProg();
}
$('pgGrade').onchange = () => { PG.grade = $('pgGrade').value; PG.term = null; PG.sel = null; drawProg(); };
$('pgToday').onchange = () => drawNotes();

const unitsOf = () => {
  const L = PG.maps[PG.grade]; if (!L) return [];
  const terms = Object.keys(L.terms).filter(t => L.terms[t].length);
  if (!PG.term || !terms.includes(PG.term)) PG.term = terms[0];
  return L.terms[PG.term] || [];
};
const stuRows = () => {
  const rows = Object.entries(DATA).map(([no, s]) => [no, store.normalize(s)]);
  // 🏃 달리기 원정만 한 학생(섬 기록이 없음)도 줄에 넣는다 — 이름은 체크보드 명단
  for (const sid of Object.keys(RUN.logs || {})) { const no = String(+sid.slice(1)); if (!DATA[no]) rows.push([no, store.normalize({ name: RUN.names[sid] || no + '번' })]); }
  return rows.sort((a, b) => a[0] - b[0]);
};
const passN = (u) => WST.filter(([k]) => u?.p?.[k]).length;

function drawProg() {
  const L = PG.maps[PG.grade]; if (!L) { $('pgTable').innerHTML = ''; return; }
  const units = unitsOf();
  const tn = L.termNames || {};
  $('pgTerms').innerHTML = Object.keys(L.terms).filter(t => L.terms[t].length).map(t => `<button class="btn mini ${t === PG.term ? 'on' : ''}" data-t="${t}">${esc(tn[t] || t + '학기')}</button>`).join(' ');
  $('pgTerms').querySelectorAll('[data-t]').forEach(b => (b.onclick = () => { PG.term = b.dataset.t; PG.sel = null; drawProg(); }));
  const rows = stuRows();
  // 이 학년 학생을 먼저, 다른 학년 학생은 뒤에(흐리게)
  const g = PG.grade.split('|')[0];
  rows.sort((a, b) => ((LEVELS[a[1].level]?.g === g ? 0 : 1) - (LEVELS[b[1].level]?.g === g ? 0 : 1)) || a[0] - b[0]);
  let h = `<tr><th>번호</th><th>이름</th>${units.map((u, i) => `<th class="pg-unit" title="${esc(u.title)}">${i + 1}. ${esc(u.title)}</th>`).join('')}<th>완주</th></tr>`;
  const done = units.map(() => 0), started = units.map(() => 0), runPass = units.map(() => 0);
  for (const [no, s] of rows) {
    const mine = LEVELS[s.level]?.g === g;
    let fin = 0;
    const cells = units.map((u, i) => {
      const x = s.wonri.u[u.id], n = passN(x);
      if (n) started[i]++; if (n === 5) { done[i]++; fin++; }
      const dots = WST.map(([k]) => `<i class="${x?.p?.[k] ? 'on' : ''} ${k === 'deep' ? 'deep' : ''}"></i>`).join('');
      const sel = PG.sel && PG.sel.no === no && PG.sel.uid === u.id;
      const rr = runOf(no, u.id); if (rr?.p) runPass[i]++;
      return `<td class="pg-cell ${n === 5 ? 'pg-done' : ''} ${sel ? 'pg-sel' : ''}" data-no="${no}" data-u="${u.id}" title="${esc(u.title)} · ${n}/5${x?.note ? ' · ✍️' : ''}${rr ? ' · 🏃 ' + (rr.p ? '통과' : '도전 중') + ' ★' + (rr.s || 0) : ''}"><span class="pg-dots">${dots}</span>${x?.note ? ' ✍️' : ''}${runBadge(rr)}</td>`;
    }).join('');
    h += `<tr style="${mine ? '' : 'opacity:.55'}"><td>${no}</td><td class="pg-name"><b>${esc(s.name)}</b><br><span class="muted">${LEVELS[s.level]?.name || ''}</span></td>${cells}<td><b>${fin}</b>/${units.length}</td></tr>`;
  }
  if (!rows.length) h += `<tr><td colspan="${units.length + 3}" class="muted">아직 들어온 학생이 없어요</td></tr>`;
  else {
    h += `<tr class="pg-foot"><td colspan="2">🏁 완주 / 시작</td>${units.map((_, i) => `<td>${done[i]} / ${started[i]}</td>`).join('')}<td></td></tr>`;
    if (RUN.logs) h += `<tr class="pg-foot"><td colspan="2">🏃 달리기 통과</td>${units.map((_, i) => `<td>${runPass[i]}명</td>`).join('')}<td></td></tr>`;
  }
  $('pgTable').innerHTML = h;
  $('pgTable').querySelectorAll('[data-u]').forEach(td => (td.onclick = () => { PG.sel = { no: td.dataset.no, uid: td.dataset.u }; drawProg(); }));
  const inG = rows.filter(([, s]) => LEVELS[s.level]?.g === g);
  const finAll = units.reduce((a, u) => a + inG.filter(([, s]) => passN(s.wonri.u[u.id]) === 5).length, 0);
  const notesN = rows.reduce((a, [, s]) => a + units.filter(u => s.wonri.u[u.id]?.note).length, 0);
  const runN = RUN.logs ? rows.reduce((a, [no]) => a + units.filter(u => runOf(no, u.id)?.p).length, 0) : null;
  $('pgSum').innerHTML = `<div>👥 이 학년 ${inG.length}명</div><div>🏁 완주 칸 ${finAll} / ${units.length * inG.length || 0}</div><div>✍️ 한 줄 설명 ${notesN}개</div>${runN != null ? `<div>🏃 달리기 통과 ${runN}칸</div>` : ''}`;
  drawDetail(); drawNotes();
}

function drawDetail() {
  const box = $('pgDetail');
  const sid0 = PG.sel ? 's' + String(PG.sel.no).padStart(2, '0') : '';
  if (!PG.sel || (!DATA[PG.sel.no] && !(RUN.logs || {})[sid0])) { box.innerHTML = ''; return; }
  const s = store.normalize(DATA[PG.sel.no] || { name: RUN.names[sid0] || PG.sel.no + '번' }), u = unitsOf().find(x => x.id === PG.sel.uid), x = s.wonri.u[PG.sel.uid];
  if (!u) { box.innerHTML = ''; return; }
  const steps = WST.map(([k, n]) => `<span class="tag ${x?.p?.[k] ? 'step' : ''}">${n} ${x?.p?.[k] ? '✅ ' + x.p[k].slice(5) : '–'}</span>`).join(' ');
  const best = x?.best ? `드릴 최고 ${x.best.drill ?? '-'}개 맞힘(10문제 중) · 응용 최고 ${x.best.use ?? '-'}개 맞힘(5문제 중)` : '';
  const note = x?.note ? `<div class="pg-note"><div class="q">${esc(x.note.d)} · 문제: ${esc(x.note.q)}</div><div>답: <b>${esc(x.note.a)}</b></div><div>✍️ ${esc(x.note.w)}</div></div>` : '<p class="muted">고난도 한 줄 설명이 아직 없어요.</p>';
  const rr = runOf(PG.sel.no, PG.sel.uid);
  const run = RUN.logs ? (rr ? `<div class="pg-run-box"><b>🏃 달려라! 원리 원정대</b> ${rr.p ? '✅ 통과' : '도전 중'} · ${'★'.repeat(rr.s || 0)}${'☆'.repeat(3 - (rr.s || 0))} · 최고 ${(rr.b || 0).toLocaleString()}점 · 달린 수 ${rr.n || 0}번 · 최근 판 한 번에 ${rr.ok ?? '-'}/${rr.t ?? 10}${rr.bw ? ` · 🐲 보스 ${rr.bw}번 이김` : ''}${rr.pr ? ' · <span class="tag">연습 모드</span>' : ''} <span class="muted">${esc(rr.d || '')}</span>${rr.w ? `<div class="pg-note"><div class="q">최근 판에서 다시 보면 좋은 문제</div>${rr.w.split(' / ').map(q => `<div>${esc(q)}</div>`).join('')}</div>` : ''}</div>` : '<p class="muted">🏃 달리기 원정 기록이 아직 없어요.</p>') : '';
  box.innerHTML = `<div class="pg-detail"><b>${PG.sel.no}번 ${esc(s.name)}</b> · ${esc(u.title)}<div style="margin:6px 0">${steps}</div><div class="muted">${best}${x?.r?.n ? ` · 오늘 다시 하기 ${x.r.n}번` : ''}</div>${note}${run}</div>`;
}

function drawNotes() {
  const units = unitsOf(), only = $('pgToday').checked, td = today();
  const list = [];
  for (const [no, s] of stuRows()) for (const u of units) { const n = s.wonri.u[u.id]?.note; if (n && (!only || n.d === td)) list.push({ no, name: s.name, unit: u.title, ...n }); }
  list.sort((a, b) => (a.d < b.d ? 1 : a.d > b.d ? -1 : a.no - b.no));
  $('pgNoteSum').textContent = `${list.length}개 (학생·단원마다 가장 최근 것)`;
  $('pgNotes').innerHTML = list.map(n => `<div class="pg-note"><div><b>${n.no}번 ${esc(n.name)}</b> · ${esc(n.unit)} <span class="muted">${esc(n.d)}</span></div><div class="q">${esc(n.q)}</div><div>답 <b>${esc(n.a)}</b> · ✍️ ${esc(n.w)}</div></div>`).join('') || '<p class="muted">아직 없어요. 학생이 고난도를 풀고 한 줄 설명을 쓰면 여기에 모여요.</p>';
}

$('pgCsv').onclick = () => {
  const units = unitsOf(); if (!units.length) return;
  const L = PG.maps[PG.grade];
  const lines = [['번호', '이름', '단계', ...units.map(u => `"${u.title}"`), '완주', ...(RUN.logs ? ['🏃 달리기 통과', '🏃 달리기 별'] : [])].join(',')];
  for (const [no, s] of stuRows()) {
    const ns = units.map(u => passN(s.wonri.u[u.id])), rs = units.map(u => runOf(no, u.id));
    lines.push([no, `"${s.name.replace(/"/g, '""')}"`, LEVELS[s.level]?.name || '', ...ns.map(n => `${n}/5`), ns.filter(n => n === 5).length,
      ...(RUN.logs ? [rs.filter(r => r?.p).length, rs.reduce((a, r) => a + (r?.s || 0), 0)] : [])].join(','));
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(new Blob(['\ufeff' + lines.join('\n')], { type: 'text/csv' }));
  a.download = `원정현황_${CODE}_${L.name}_${PG.term}_${today()}.csv`; a.click();
};
