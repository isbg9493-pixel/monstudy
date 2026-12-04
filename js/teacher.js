// 교사 현황판 — 반 학생 기록 보기, 단계 바꾸기, 비밀 숫자 초기화
import * as store from './store.js';
import { LEVELS, SUBJECTS, today } from './levels.js';
import { MONS } from './mons.js';
import { $, esc, toast } from './ui.js';

let CODE = null, DATA = {};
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
  load();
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

function render() {
  const rows = Object.entries(DATA).map(([no, s]) => [no, store.normalize(s), s]).sort((a, b) => a[0] - b[0]);
  const active = rows.filter(([, s]) => s.daily.d === today()).length;
  const tot = k => rows.reduce((a, [, s]) => a + s.stats[k].c + s.stats[k].w, 0);
  $('tSum').innerHTML = `<div>👥 ${rows.length}명</div><div>🟢 오늘 접속 ${active}명</div>` + SUBJECTS.map(sj => `<div>${sj.icon} ${sj.name} ${tot(sj.key)}문제</div>`).join('');
  let h = '<tr><th>번호</th><th>이름</th><th>단계</th><th>🍬</th><th>📒 카드</th>' + SUBJECTS.map(sj => `<th>${sj.icon}${sj.name}</th>`).join('') + '<th>오늘 🍬</th><th>⚔️ 전적</th><th>최근</th><th>관리</th></tr>';
  for (const [no, s] of rows) {
    const todayCandy = s.daily.d === today() ? s.daily.math + s.daily.eng + s.daily.kor : 0;
    h += `<tr><td>${no}</td><td><b>${esc(s.name)}</b></td>
      <td><select data-lv="${no}">${LEVELS.map(L => `<option value="${L.lv}" ${L.lv === s.level ? 'selected' : ''}>${L.name}</option>`).join('')}</select></td>
      <td>${s.candy}</td><td>${Object.keys(s.seen).length}/${MONS.length}</td>
      ${SUBJECTS.map(sj => `<td>${rateCell(s.stats[sj.key])}</td>`).join('')}
      <td>${todayCandy}</td><td>${s.wins}승 ${s.losses}패</td><td>${ago(s.last)}</td>
      <td><button data-reset="${no}">PIN 초기화</button> <button data-del="${no}">삭제</button></td></tr>`;
  }
  if (!rows.length) h += `<tr><td colspan="12" class="muted">아직 들어온 학생이 없어요</td></tr>`;
  $('tTable').innerHTML = h;
  $('tTable').querySelectorAll('[data-lv]').forEach(sel => (sel.onchange = async () => {
    await store.updateStudentField(CODE, sel.dataset.lv, 'level', +sel.value);
    toast(`${sel.dataset.lv}번 단계 → ${LEVELS[+sel.value].name}`);
  }));
  $('tTable').querySelectorAll('[data-reset]').forEach(b => (b.onclick = async () => {
    if (!confirm(`${b.dataset.reset}번 학생의 비밀 숫자를 초기화할까요?`)) return;
    await store.updateStudentField(CODE, b.dataset.reset, 'pinHash', '');
    toast('초기화했어요. 학생이 처음 누른 4자리가 새 비밀 숫자예요');
  }));
  $('tTable').querySelectorAll('[data-del]').forEach(b => (b.onclick = async () => {
    if (!confirm(`${b.dataset.del}번 학생 기록을 모두 지울까요? 되돌릴 수 없어요.`)) return;
    await store.deleteStudent(CODE, b.dataset.del);
    toast('지웠어요'); load();
  }));
}

$('tCsv').onclick = () => {
  const head = ['번호', '이름', '단계', '별사탕', '카드수', ...SUBJECTS.flatMap(sj => [`${sj.name}정답`, `${sj.name}오답`]), '승', '패'];
  const lines = [head.join(',')];
  for (const [no, raw] of Object.entries(DATA).sort((a, b) => a[0] - b[0])) {
    const s = store.normalize(raw);
    lines.push([no, `"${s.name.replace(/"/g, '""')}"`, LEVELS[s.level].name, s.candy, Object.keys(s.seen).length, ...SUBJECTS.flatMap(sj => [s.stats[sj.key].c, s.stats[sj.key].w]), s.wins, s.losses].join(','));
  }
  const blob = new Blob(['﻿' + lines.join('\n')], { type: 'text/csv' });
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `몽몽카드섬_${CODE}_${today()}.csv`; a.click();
};
