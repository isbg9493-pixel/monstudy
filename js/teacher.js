// 교사 현황판 — 반 학생 기록 보기, 단계 바꾸기, 비밀 숫자 초기화
// + MKL 학급 허브(체크보드) 연결 · 🧭 원리 원정 문제은행 검수
import * as store from './store.js';
import { LEVELS, SUBJECTS, today } from './levels.js';
import { MONS } from './mons.js';
import { HUB_DEFAULT } from './config.js';
import { loadEngine, loadBankClient } from './engine.js';
import { $, esc, toast } from './ui.js';

let CODE = null, DATA = {}, LINK = '';
const st = await store.initStore();
$('tMode').textContent = st.online ? '🌐 온라인 모드 — 서버에 저장된 반 기록을 봐요.' : '💾 로컬 모드 — 이 기기에서 플레이한 기록만 보여요. (로컬 반의 교사 PIN은 0000)';
$('tCode').value = store.remember.get('code') || '';

$('tGo').onclick = async () => {
  const code = store.cleanCode($('tCode').value), pin = $('tPin').value.trim();
  if (!code || !pin) return toast('반 코드와 PIN을 넣어요');
  if (!(await store.checkTeacher(code, pin))) return toast('반 코드나 PIN이 맞지 않아요');
  CODE = code;
  const meta = await store.getClassMeta(code);
  $('tTitle').textContent = `${meta?.name || code} (${code})`;
  $('loginBox').hidden = true; $('board').hidden = false;
  if (st.online && store.TEACHER_KEY_OK === false) {
    $('tKeyWarn').hidden = false; // 다른 열쇠가 먼저 들어가 있음 → 교사 쓰기(단계·초기화·연결·승인)가 막힘
  }
  $('hubBox').hidden = !st.online; $('wonriBox').hidden = false;
  load().finally(loadWonri);   // 학생 학년을 알아야 검수 목록에서 우리 반 학년을 먼저 보여 줌
  loadHub();
};
$('tRefresh').onclick = load;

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

function render() {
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
    if (!confirm(`${b.dataset.reset}번 학생의 비밀 숫자를 초기화할까요?`)) return;
    await store.updateStudentField(CODE, b.dataset.reset, 'pinHash', '');
    await store.resetKey(CODE, b.dataset.reset);
    toast('초기화했어요. 학생이 처음 누른 4자리가 새 비밀 숫자예요');
  }));
  $('tTable').querySelectorAll('[data-key]').forEach(b => (b.onclick = async () => {
    if (!confirm(`${b.dataset.key}번 학생의 섬 열쇠를 초기화할까요?\n(체크보드에서 비밀번호를 바꿨거나 "섬 열쇠가 맞지 않아요"가 뜰 때) 학생이 다음에 넣는 학급 비밀번호로 새 열쇠가 생겨요.`)) return;
    try { await store.resetKey(CODE, b.dataset.key); toast('섬 열쇠를 초기화했어요'); } catch { toast('초기화가 안 됐어요 (교사 열쇠 확인)'); }
  }));
  $('tTable').querySelectorAll('[data-del]').forEach(b => (b.onclick = async () => {
    if (!confirm(`${b.dataset.del}번 학생 기록을 모두 지울까요? 되돌릴 수 없어요.`)) return;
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

// ======================= 💰 MKL 학급 허브 연결 =======================
async function loadHub() {
  if (!st.online) return;
  LINK = await store.getLink(CODE);
  $('hubCode').value = LINK || HUB_DEFAULT;
  $('hubState').innerHTML = LINK ? '🟢 연결됨 — 확인 중…' : '⚪ 아직 연결 안 됨 (학생은 섬 비밀 숫자로 들어와요)';
  render();
  if (LINK) testHub(LINK).then(msg => ($('hubState').innerHTML = '🟢 연결됨 — ' + msg));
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
  if (!confirm('이 반을 학급 허브에 연결할까요?\n학생은 다음부터 체크보드 이름·비밀번호로 들어와요. (섬 기록은 그대로)')) { $('hubState').textContent = ''; return; }
  await store.setLink(CODE, code);
  LINK = code; render();
  $('hubState').innerHTML = '🟢 연결됨 — ' + msg;
  toast('연결했어요');
};
$('hubCut').onclick = async () => {
  if (!LINK) return toast('연결돼 있지 않아요');
  if (!confirm('연결을 끊을까요? 학생은 다시 섬 비밀 숫자로 들어와요. (처음이면 새로 만들어요)')) return;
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
  if (e.target.checked && !confirm('검수 전 문항도 학생에게 바로 낼까요?\n(AI가 만든 문항이라 가끔 어색할 수 있어요. 승인을 마치면 꺼 주세요)')) { e.target.checked = false; return; }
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
  if (!confirm(on ? `이 단원 ${ids.length}문항을 모두 승인할까요?` : '이 단원 승인을 모두 취소할까요?')) return;
  await store.setWonriOk(CODE, ids, on);
  ids.forEach(id => (on ? (CFG.ok[id] = true) : delete CFG.ok[id]));
  drawReview(); toast(on ? '모두 승인했어요' : '모두 취소했어요');
}
$('rvAllOk').onclick = () => setAll(true);
$('rvAllNo').onclick = () => setAll(false);
