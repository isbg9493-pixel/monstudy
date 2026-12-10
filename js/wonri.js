// 🧭 원리 원정 — wonri-engine 단원을 5칸 계단(디딤 → 적용 장면 → 드릴 → 응용 → 생각 고난도)으로 푸는 화면
// 별사탕은 이 섬(stu.daily.wonri, 하루 WONRI.DAILY), MKL 은 학급 허브(app 'wonri', 허브 상한)로 준다.
// 날마다 다른 문제: daySeed(단원, {sid, round}) — 같은 날·같은 학생·같은 회차면 같은 문제, '새 문제로 다시'는 회차 +1
import { LEVELS, WONRI, today } from './levels.js?v=20261210c';
import { loadEngine } from './engine.js?v=20261210c';
import { watchFrac } from './frac.js?v=20261210c';
import { $, esc, openSheet, closeSheet, toast, sfx, speak, bump, josaRo } from './ui.js?v=20261210c';

export const STEPS = [
  { k: 'didim', n: '디딤', i: '🪜' },
  { k: 'apply', n: '적용 장면', i: '🔍' },
  { k: 'drill', n: '드릴', i: '🔁' },
  { k: 'use', n: '응용', i: '🧩' },
  { k: 'deep', n: '생각 고난도', i: '🧠' },
];
const LADDER = ['왜 어렵지?', '뭐가 쉽지?', '쉬운 걸로 바꾸자'];

let C = null;      // 앱이 넘겨 준 도구: { stu(), save(now), refreshHud(), sidKey(), hub(), cfg() }
let E = null;      // 엔진 모듈
let W = { subj: 'math', grade: null, term: '1', units: null, cfg: { all: false, ok: {} }, unit: null, step: null, widget: null, lines: {}, tools: {}, run: 0 };

export function initWonri(ctx) {
  C = ctx;
  // 원정 화면의 '3/4' 같은 분수 글자를 세로 분수로(문제·보기·힌트·해설 모두)
  watchFrac(document.getElementById('wonriRun'));
}

// ---------- 진도·보상 도우미 ----------
const prog = id => {
  const w = C.stu().wonri || (C.stu().wonri = { u: {} });
  const u = w.u[id] || (w.u[id] = { p: {}, t: { d: '' }, r: { d: '', n: 0 }, best: {} });
  if (u.t.d !== today()) u.t = { d: today() };          // 오늘 받은 보상 표시는 날마다 새로
  if (u.r.d !== today()) u.r = { d: today(), n: 0 };    // 회차도 날마다 0부터
  return u;
};
const passed = (id, k) => !!(C.stu().wonri?.u?.[id]?.p?.[k]);
const openStep = (id, i) => i === 0 || passed(id, STEPS[i - 1].k);
const seed = () => E.daySeed(W.unit.id, { sid: C.sidKey(), round: prog(W.unit.id).r.n });
const bankOpt = () => ({ seed: seed(), all: W.cfg.all, ok: W.cfg.ok });

function freshDaily() {
  const s = C.stu();
  if (s.daily.d !== today()) s.daily = { d: today(), win: 0, game: 0 };
  s.daily.wonri ||= 0;
}
// 별사탕: 하루 상한 안에서만. 실제로 준 개수를 돌려준다
// 우리 반 학년보다 낮은 학년 단원 → 연습 모드(별사탕·MKL·캡슐 없음). 앱이 canEarn 을 안 주면 제한 없음
const practice = () => !!C.canEarn && !!W.unit && !C.canEarn(W.unit.grade || W.grade);
function giveCandy(n) {
  if (practice()) return 0;
  freshDaily();
  const s = C.stu();
  const got = Math.max(0, Math.min(n, WONRI.DAILY - s.daily.wonri));
  if (!got) return 0;
  s.daily.wonri += got; s.candy += got;
  C.refreshHud(); bump('hudCandy'); sfx('coin');
  return got;
}
// 단원마다 하루 한 번 주는 보상
function onceToday(k, n) {
  const u = prog(W.unit.id);
  if (u.t[k]) return 0;
  u.t[k] = 1;
  return giveCandy(n);
}
function markPass(k) {
  const u = prog(W.unit.id);
  if (!u.p[k]) u.p[k] = today();
  // 🎁 5칸을 처음 모두 통과 → 원리 캡슐 (단원마다 한 번, 노선 속성 몽몽이)
  if (!u.cap && !practice() && STEPS.every(s => u.p[s.k])) {
    u.cap = 1;
    const s = C.stu();
    s.caps = s.caps || [];
    if (s.caps.length < WONRI.CAP_MAX) s.caps.push(W.unit.line);
    C.refreshHud();
    setTimeout(() => { toast(`🎁 <b>원리 캡슐</b>을 받았어요!<br><small>${esc(W.unit.title)} 완주 · 뽑기에서 열면 3★ 이상 몽몽이</small>`, 3600); sfx('win'); speak('원리 캡슐을 받았어요!'); }, 1200);
  }
  C.save(true);
}
// MKL: 허브에 로그인한 반만. 결과 문구를 돌려준다
async function giveMKL(amt, kind) {
  const hub = C.hub();
  if (!hub || !hub.sid) return '';
  if (practice()) return '연습 모드라 MKL은 없어요';
  const r = await hub.earn('wonri', amt, `${W.subj === 'lit' ? '📖' : '🧭'} ${W.unit.title} ${kind === 'use' ? '응용 통과' : '고난도'}`.slice(0, 40), `wonri:${W.unit.id}:${kind}`, { perDay: true });
  C.refreshHud();
  if (r.reason === 'ok') { bump('hudMkl'); return `💰 MKL +${r.got}`; }
  if (r.reason === 'cap') return '오늘 원정 MKL은 다 모았어요';
  if (r.reason === 'dup') return '이 단원 MKL은 오늘 이미 받았어요';
  if (r.reason === 'off') return '';
  return 'MKL 저장이 안 됐어요. 선생님께 말씀드려요';
}

// ---------- 지도 (학년 → 학기 → 단원) ----------
export async function openWonri() {
  openSheet('wonri');
  $('wnMap').innerHTML = '<p class="small">원정 지도를 펼치는 중… 🗺️</p>';
  $('wnTerms').innerHTML = '';
  try {
    E = await loadEngine();
  } catch (e) {
    console.warn('[wonri] 엔진을 못 불러옴', e);
    $('wnMap').innerHTML = '<p class="lead">원정 지도를 못 불러왔어요 😢</p><p class="small">인터넷을 확인하고 다시 열어 주세요. 계속 안 되면 선생님께 말씀드려요.</p>';
    return;
  }
  const [lm, tm, ll, tl, cfg] = await Promise.all([E.lines('math'), E.tools('math'), E.lines('lit'), E.tools('lit'), C.cfg()]);
  W.lines = Object.fromEntries([...lm, ...ll].map(x => [x.id, x]));
  W.tools = Object.fromEntries([...tm, ...tl].map(x => [x.id, x]));
  W.cfg = cfg;
  drawSubj();
  await loadMap();
}
// 과목 고르기: 🔢 수학 원정 / 📖 문해 원정 (같은 5칸 계단·같은 보상)
function drawSubj() {
  $('wnSubj').innerHTML = [['math', '🔢 수학 원정'], ['lit', '📖 문해 원정']].map(([k, n]) => `<button class="btn mini ${k === W.subj ? 'primary' : ''}" data-s="${k}">${n}</button>`).join('');
  $('wnSubj').querySelectorAll('button').forEach(b => (b.onclick = () => { sfx('tap'); W.subj = b.dataset.s; W.grade = null; drawSubj(); loadMap(); }));
}
async function loadMap() {
  $('wnMap').innerHTML = '<p class="small">원정 지도를 펼치는 중… 🗺️</p>'; $('wnTerms').innerHTML = '';
  const my = LEVELS[C.stu().level]?.g || null;
  let g = W.grade || my || WONRI.BASE_GRADE;
  W.units = null;
  const sub = { subject: W.subj };
  try { W.units = await E.listUnits(g, sub); } catch { if (g !== WONRI.BASE_GRADE) { g = WONRI.BASE_GRADE; W.units = await E.listUnits(g, sub).catch(() => null); } }
  W.grade = g;
  if (!W.units) { $('wnMap').innerHTML = '<p class="lead">원정 지도가 아직 없어요.</p>'; return; }
  const note = (my && my !== g ? `<br><b>${LEVELS[C.stu().level].name}</b> 원정은 준비 중이에요. 지금은 ${W.units.name} 원정을 둘러봐요.` : '')
    + (W.units.basic ? '<br>🌱 이 학년은 <b>기초 지도</b>예요. 교과 단원 원정은 곧 늘어나요.' : '');
  $('wnGrade').textContent = W.units.name || '';
  W.note = note;
  if (!W.units.terms[W.term]) W.term = Object.keys(W.units.terms)[0];
  drawMap();
}

function drawInfo() {
  freshDaily();
  const hub = C.hub();
  const mkl = hub?.sid ? ` · 오늘 원정 MKL <b>${hub.today('wonri')}</b>/${hub.cap('wonri')}` : '';
  const prac = C.canEarn && W.grade && !C.canEarn(W.grade) ? `<br>🧪 ${C.practiceMsg?.() || '연습 모드예요'}` : '';
  $('wnInfo').innerHTML = `오늘 원정 별사탕 <b>${C.stu().daily.wonri}</b>/${WONRI.DAILY}${mkl}${W.note || ''}${prac}`;
}

function drawMap() {
  drawInfo();
  const tn = W.units.termNames || {};
  $('wnTerms').innerHTML = Object.keys(W.units.terms).filter(t => W.units.terms[t].length).map(t => `<button class="btn mini ${t === W.term ? 'primary' : ''}" data-t="${t}">${esc(tn[t] || t + '학기')}</button>`).join('');
  $('wnTerms').querySelectorAll('button').forEach(b => (b.onclick = () => { sfx('tap'); W.term = b.dataset.t; drawMap(); }));
  const map = $('wnMap'); map.innerHTML = '';
  W.units.terms[W.term].forEach((u, idx) => {
    const ln = W.lines[u.line] || {};
    const done = STEPS.filter(s => passed(u.id, s.k)).length;
    const b = document.createElement('button');
    b.className = 'wn-unit' + (done === 5 ? ' clear' : '');
    b.style.setProperty('--lc', ln.color || '#ffd451');
    b.innerHTML = `<span class="wn-no">${idx + 1}</span><span class="wn-name"><b>${esc(u.title)}</b><small>${WONRI.LINE_ICON[u.line] || ''} ${esc(ln.name || '')} · 💡 ${esc(W.tools[u.tool]?.name || '')}</small></span>
      <span class="wn-dots">${STEPS.map(s => `<i class="${passed(u.id, s.k) ? 'on' : ''}" title="${s.n}"></i>`).join('')}</span>${done === 5 ? '<span class="wn-flag">🏁</span>' : '<span class="wn-cap" title="5칸 완주하면 원리 캡슐">🎁</span>'}`;
    b.onclick = () => { sfx('tap'); openUnit(u); };
    map.appendChild(b);
  });
}

// ---------- 단원 (5칸 계단) ----------
function openUnit(u) {
  W.unit = u;
  $('wnTitle').textContent = u.title;
  closeSheet('wonri'); openSheet('wonriRun');
  const first = STEPS.findIndex(s => !passed(u.id, s.k));
  go(STEPS[first < 0 ? 0 : first].k);
}

function stopWidget() { if (W.widget) { try { W.widget.destroy(); } catch {} W.widget = null; } }

function go(k) {
  stopWidget();
  W.step = k; W.run++;
  const id = W.unit.id;
  $('wnSteps').innerHTML = STEPS.map((s, i) => `<button class="${s.k === k ? 'on' : ''} ${passed(id, s.k) ? 'done' : ''}" data-k="${s.k}" ${openStep(id, i) ? '' : 'disabled'}><i>${passed(id, s.k) ? '✅' : openStep(id, i) ? s.i : '🔒'}</i>${s.n}</button>`).join('');
  $('wnSteps').querySelectorAll('button').forEach(b => (b.onclick = () => { sfx('tap'); go(b.dataset.k); }));
  $('wnBody').innerHTML = '<p class="small">준비 중…</p>';
  $('wnBody').scrollTop = 0;
  ({ didim, apply, drill: () => quiz('drill'), use: () => quiz('use'), deep })[k]();
}
const nextStep = k => { const i = STEPS.findIndex(s => s.k === k); return STEPS[i + 1]?.k || null; };
const stale = run => run !== W.run;   // 기다리는 사이 다른 칸으로 옮겼으면 그만

// ① 디딤: 슬라이드 + 조작 위젯
function didim() {
  const slides = W.unit.didim?.slides || [];
  let i = 0;
  const show = async () => {
    const run = W.run;
    stopWidget();
    const sl = slides[i];
    const last = i === slides.length - 1;
    $('wnBody').innerHTML = `<div class="wn-card wq"><div class="wn-prog">디딤 ${i + 1} / ${slides.length}</div>
      <h3 class="wn-h">${sl.title}</h3><div class="wn-text">${sl.text}</div><div id="wnWz" class="wn-wz"></div>
      <div class="row"><button class="btn mini" id="wnSay">🔊 듣기</button></div>
      <div class="row wn-nav"><button class="btn" id="wnPrev" ${i ? '' : 'disabled'}>◀ 이전</button><button class="btn primary" id="wnNext">${last ? '디딤 끝! ▶' : '다음 ▶'}</button></div></div>`;
    $('wnSay').onclick = () => speak(`${sl.title}. ${sl.text.replace(/<[^>]+>/g, '')}`);
    $('wnPrev').onclick = () => { sfx('tap'); i--; show(); };
    $('wnNext').onclick = () => {
      sfx('tap');
      if (!last) { i++; return show(); }
      markPass('didim');
      const got = onceToday('didim', WONRI.DIDIM);
      C.save(true);
      toast(`🪜 디딤 끝!${got ? ` +${got}🍬` : ''}`);
      go('apply');
    };
    if (sl.widget) {
      $('wnNext').disabled = true;
      const tip = document.createElement('p'); tip.className = 'small'; tip.textContent = '👆 직접 해 보면 다음 버튼이 열려요';
      $('wnWz').after(tip);
      try {
        const wz = await E.mountWidget(sl.widget, $('wnWz'), sl.params || {}, { speak: t => speak(String(t).replace(/<[^>]+>/g, '')), onDone: () => { if (!stale(run)) { $('wnNext').disabled = false; tip.textContent = '🎉 잘했어요! 다음으로 가요'; sfx('ok'); } } });
        if (stale(run)) wz.destroy(); else W.widget = wz;
      } catch (e) { console.warn('[wonri] 위젯', e); $('wnNext').disabled = false; tip.remove(); }
    }
  };
  if (!slides.length) { markPass('didim'); return go('apply'); }
  show();
}

// 보기 단추 그리기 + 정답 확인 (틀리면 그 단추만 흐리게, 다시 고를 수 있음)
function bindChoices(box, q, onPick) {
  box.className = 'choices wn-choices' + ((q.options || []).some(o => String(o.label ?? o.v).length > 10) ? ' long' : '');
  box.innerHTML = '';
  (q.options || []).forEach(o => {
    const b = document.createElement('button');
    b.innerHTML = o.html || esc(o.label ?? o.v);
    b.dataset.v = o.v;
    b.onclick = () => {
      const ok = E.checkAnswer(q, o.v);
      if (ok) { [...box.children].forEach(c => (c.disabled = true)); b.classList.add('right'); sfx('ok'); }
      else { b.classList.add('wrong'); b.disabled = true; sfx('no'); }
      onPick(ok, b);
    };
    box.appendChild(b);
  });
}
const sayOf = q => String(q.say || q.text || '').replace(/<[^>]+>/g, '');

// ② 적용 장면: 같은 문제를 '순서대로(기계식)'와 '원리로' 두 번 풀어 보기
async function apply() {
  const run = W.run;
  if (W.unit.apply?.from === 'none') return skipStep('apply', '🔍 적용 장면', '이 단원은 적용 장면이 아직 없어요. 바로 드릴로 가요!', 'drill');
  const items = await E.applySet(W.unit.id, bankOpt()).catch(() => []);
  if (stale(run)) return;
  if (!items.length) {
    $('wnBody').innerHTML = `<div class="wn-card"><h3 class="wn-h">🔍 적용 장면</h3><p class="lead">선생님이 이 단원의 적용 장면 문제를 확인하고 있어요.</p><p class="small">확인이 끝나면 여기에 나와요. 지금은 드릴로 가요!</p><div class="row wn-nav"><button class="btn primary" id="wnGo">드릴로 ▶</button></div></div>`;
    $('wnGo').onclick = () => { sfx('tap'); markPass('apply'); go('drill'); };
    return;
  }
  let i = 0;
  const show = () => {
    const q = items[i];
    const T = W.tools[q.tool];
    $('wnBody').innerHTML = `<div class="wn-card wq"><div class="wn-prog">적용 장면 ${i + 1} / ${items.length}${T ? ` · 💡 ${esc(T.name)}` : ''}</div>
      <div class="wn-text">${q.text}</div>${q.visual ? `<div class="wn-vis">${q.visual}</div>` : ''}
      <div class="wn-two">
        <div class="wn-way mech"><h4>🛠 ${q.mech?.title || '순서대로 풀기'}</h4><ol>${(q.mech?.steps || []).map(s => `<li>${s}</li>`).join('')}</ol></div>
        <div class="wn-way meaning"><h4>💡 ${q.meaning?.title || '원리로 풀기'}</h4><ol>${(q.meaning?.steps || []).map(s => `<li>${s}</li>`).join('')}</ol></div>
      </div>
      <p class="wn-ask">원리 풀이를 따라가면 답은?</p><div id="wnCh"></div><p class="wn-hint" id="wnHint"></p>
      <div class="row wn-nav"><button class="btn primary" id="wnNext" hidden>${i < items.length - 1 ? '다음 장면 ▶' : '적용 장면 끝! ▶'}</button></div></div>`;
    bindChoices($('wnCh'), q, ok => {
      $('wnHint').innerHTML = ok ? '맞아요! 다음엔 <b>원리 풀이</b>로 먼저 생각해 봐요.' : '💡 오른쪽 원리 풀이 칸을 한 줄씩 다시 따라가 봐요.';
      if (ok) $('wnNext').hidden = false;
    });
    $('wnNext').onclick = () => {
      sfx('tap');
      if (++i < items.length) return show();
      markPass('apply');
      const got = onceToday('apply', WONRI.APPLY);
      C.save(true);
      toast(`🔍 적용 장면 끝!${got ? ` +${got}🍬` : ''}`);
      go('drill');
    };
  };
  show();
}

// ③ 드릴 · ④ 응용: 한 문제씩, 힌트 사다리(1번 틀림 → 힌트, 2번 → 더 큰 힌트, 3번 → 정답 보여 주기)
async function quiz(kind) {
  const run = W.run;
  const u = W.unit;
  const qs = kind === 'drill' ? await E.drillSet(u.id, { seed: seed() }).catch(() => []) : await E.useSet(u.id, bankOpt()).catch(() => []);
  if (stale(run)) return;
  if (!qs.length) { $('wnBody').innerHTML = '<div class="wn-card"><p class="lead">문제를 만들지 못했어요. 다시 열어 주세요.</p></div>'; return; }
  const need = kind === 'drill' ? u.drill.pass : u.use.pass;
  let i = 0, right = 0, candy = 0;
  const show = () => {
    if (stale(run)) return;
    if (i >= qs.length) return finish();
    const q = qs[i];
    let tries = 0, done = false;
    const T = W.tools[q.tool];
    $('wnBody').innerHTML = `<div class="wn-card wq"><div class="wn-prog">${kind === 'drill' ? '🔁 드릴' : '🧩 응용'} ${i + 1} / ${qs.length} · 맞힘 ${right}${T ? ` · 💡 ${esc(T.name)}` : ''}</div>
      <div class="wn-bar"><i style="width:${(i / qs.length) * 100}%"></i></div>
      <div class="wn-text">${q.text}</div>${q.visual ? `<div class="wn-vis">${q.visual}</div>` : ''}
      <div class="row"><button class="btn mini" id="wnSay">🔊 듣기</button></div>
      <div id="wnCh"></div><div class="wn-hint" id="wnHint"></div>
      <div class="row wn-nav"><button class="btn primary" id="wnNext" hidden>다음 ▶</button></div></div>`;
    $('wnSay').onclick = () => speak(sayOf(q));
    if (document.body.dataset.theme === 'young') setTimeout(() => !stale(run) && speak(sayOf(q)), 300); // 어린 학년은 문제를 읽어 줌
    const finishQ = (msg) => {
      done = true;
      $('wnHint').innerHTML = msg;
      $('wnNext').hidden = false;
    };
    bindChoices($('wnCh'), q, ok => {
      if (done) return;
      tries++;
      if (ok) {
        let got = 0;
        if (tries === 1) { right++; got = giveCandy(WONRI.RIGHT); candy += got; }
        finishQ(`✅ ${tries === 1 ? '정답!' : '맞았어요!'}${got ? ` +${got}🍬` : ''} ${q.sentence || q.explain || ''}`);
        setTimeout(() => { if (!stale(run) && done && $('wnNext') && !$('wnNext').hidden && tries === 1) $('wnNext').click(); }, 1600);
        return;
      }
      if (tries === 1) $('wnHint').innerHTML = `💡 ${q.hintText || '천천히 다시 생각해 볼까요?'}${q.hintVisual ? `<div class="wn-vis">${q.hintVisual}</div>` : ''}`;
      else if (tries === 2) $('wnHint').innerHTML = `💡💡 ${q.hint3Text || q.hintText || '남은 보기 중에서 골라 봐요.'}`;
      else {
        [...$('wnCh').children].forEach(b => { b.disabled = true; if (E.checkAnswer(q, b.dataset.v)) b.classList.add('right'); });
        finishQ(`🙌 같이 보자! 답은 <b>${esc(q.answer)}</b>. ${q.sentence || q.explain || ''}`);
      }
    });
    $('wnNext').onclick = () => { sfx('tap'); i++; show(); };
  };
  const finish = async () => {
    const ok = right >= need;
    const p = prog(u.id);
    p.best[kind] = Math.max(p.best[kind] || 0, right);
    let mkl = '';
    if (ok) { markPass(kind); if (kind === 'use') mkl = await giveMKL(WONRI.MKL_USE, 'use'); }
    C.save(true);
    if (stale(run)) return;
    const nx = nextStep(kind);
    $('wnBody').innerHTML = `<div class="wn-card center"><div class="big-emoji">${ok ? (right === qs.length ? '🏆' : '🎉') : '💪'}</div>
      <h3 class="wn-h">${qs.length}문제 중 ${right}개 첫 번에 맞혔어요</h3>
      <p class="lead">${ok ? '통과! 🎉' : `통과까지 ${need - right}개 더! 힌트를 보며 다시 해 봐요.`}</p>
      <p>별사탕 +${candy}🍬${mkl ? ` · ${mkl}` : ''}</p>
      <div class="row wn-nav"><button class="btn" id="wnAgain">🔄 새 문제로 다시</button>${ok && nx ? `<button class="btn primary" id="wnNx">${josaRo(STEPS.find(s => s.k === nx).n)} ▶</button>` : ''}</div></div>`;
    sfx(ok ? 'win' : 'pop');
    $('wnAgain').onclick = () => { sfx('tap'); prog(u.id).r.n++; C.save(); go(kind); };
    if ($('wnNx')) $('wnNx').onclick = () => { sfx('tap'); go(nx); };
    drawInfo();
  };
  show();
}

// ⑤ 생각 고난도: 세 번 묻기 힌트 + 답 쓰기 + 한 줄 설명
async function deep() {
  const run = W.run;
  if (W.unit.deep?.from === 'none') return skipStep('deep', '🧠 생각 고난도', '이 단원은 생각 고난도가 아직 없어요. 드릴과 응용을 통과했으니 이 단원은 완주!', null);
  const items = await E.deepSet(W.unit.id, bankOpt()).catch(() => []);
  if (stale(run)) return;
  if (!items.length) {
    $('wnBody').innerHTML = `<div class="wn-card"><h3 class="wn-h">🧠 생각 고난도</h3><p class="lead">선생님이 고난도 문제를 확인하고 있어요.</p><p class="small">확인이 끝나면 여기서 도전할 수 있어요!</p><div class="row wn-nav"><button class="btn primary" id="wnGo">원정 지도로</button></div></div>`;
    $('wnGo').onclick = backToMap;
    return;
  }
  const q = items[0];
  const u = prog(W.unit.id);
  const already = !!u.t.deep;
  let solved = false;
  $('wnBody').innerHTML = `<div class="wn-card wq"><div class="wn-prog">🧠 생각 고난도 · 막히면 사다리를 하나씩 올라가요</div>
    <div class="wn-text">${q.text}</div>${q.visual ? `<div class="wn-vis">${q.visual}</div>` : ''}
    <div class="row"><button class="btn mini" id="wnSay">🔊 듣기</button></div>
    <div class="wn-ladder">${LADDER.map((t, k) => `<button class="btn mini" data-k="${k}" ${k ? 'disabled' : ''}>${k + 1}. ${t}</button>`).join('')}</div>
    <div class="wn-hint" id="wnHint"></div>
    ${q.options ? '<div id="wnCh"></div>' : '<div class="wn-ans"><input id="wnAns" class="big-input" autocomplete="off" placeholder="답 (예: 12, 3/4, 1 1/2)"><button class="btn primary" id="wnChk">확인</button></div>'}
    <div class="wn-hint" id="wnRes"></div>
    <div id="wnWrite" hidden><p class="wn-ask">✍️ ${q.write || '어떻게 생각했는지 한 줄로 써 봐요.'}</p>
      <textarea id="wnW" class="wn-w" maxlength="200" placeholder="한 줄로 설명해 봐요"></textarea>
      <div class="row wn-nav"><button class="btn primary" id="wnDone">다 썼어요 ✍️</button></div></div></div>`;
  $('wnSay').onclick = () => speak(sayOf(q));
  $('wnBody').querySelectorAll('.wn-ladder button').forEach(b => (b.onclick = () => {
    sfx('tap');
    const k = +b.dataset.k;
    $('wnHint').innerHTML = `💡 ${(q.hints || [])[k] || ''}`;
    const nb = $('wnBody').querySelector(`.wn-ladder button[data-k="${k + 1}"]`); if (nb) nb.disabled = false;
  }));
  let tries = 0, picked = '';
  // 보기형 고난도(문해 등): 고르면 바로 확인, 3번 틀리면 같이 보기
  if (q.options) {
    bindChoices($('wnCh'), q, (ok, b) => {
      if (solved) return;
      tries++; picked = b.dataset.v;
      if (ok) { solved = true; $('wnRes').innerHTML = `✅ 정답! ${q.explain || ''}`; $('wnWrite').hidden = false; $('wnW').focus(); return; }
      if (tries < 3) $('wnRes').innerHTML = '아직이에요. 사다리 힌트를 하나 더 올라가 봐요 🪜';
      else {
        [...$('wnCh').children].forEach(c => { c.disabled = true; if (E.checkAnswer(q, c.dataset.v)) c.classList.add('right'); });
        $('wnRes').innerHTML = `🙌 같이 보자! 답은 <b>${esc(q.answer)}</b>. ${q.explain || ''}<br><small>내일 새 문제로 다시 도전해요!</small>`;
        $('wnWrite').hidden = false;
      }
    });
  }
  const check = () => {
    if (solved) return;
    const v = $('wnAns').value.trim();
    if (!v) return toast('답을 먼저 써요');
    tries++;
    if (E.checkAnswer(q, v)) {
      solved = true; sfx('ok');
      $('wnAns').disabled = $('wnChk').disabled = true;
      $('wnRes').innerHTML = `✅ 정답! ${q.explain || ''}`;
      $('wnWrite').hidden = false; $('wnW').focus();
    } else {
      sfx('no');
      $('wnRes').innerHTML = tries < 3 ? '아직이에요. 사다리 힌트를 하나 더 올라가 봐요 🪜' : `🙌 같이 보자! 답은 <b>${esc(q.answer)}</b>. ${q.explain || ''}<br><small>내일 새 문제로 다시 도전해요!</small>`;
      if (tries >= 3) { $('wnAns').disabled = $('wnChk').disabled = true; $('wnWrite').hidden = false; }
    }
  };
  if (!q.options) {
    $('wnChk').onclick = check;
    $('wnAns').addEventListener('keydown', e => { if (e.key === 'Enter') check(); });
  }
  $('wnDone').onclick = async () => {
    const w = $('wnW').value.trim().replace(/[<>]/g, '');
    if (w.length < WONRI.WRITE_MIN) return toast(`조금만 더 길게 써 봐요 (${WONRI.WRITE_MIN}글자 이상)`);
    $('wnDone').disabled = true;
    u.note = { d: today(), q: String(q.say || q.text || '').replace(/<[^>]+>/g, '').slice(0, 200), a: (q.options ? picked : $('wnAns').value.trim()).slice(0, 30), w: w.slice(0, 200) };
    let msg = '✍️ 생각을 남겼어요!';
    if (solved) {
      markPass('deep');
      const got = already ? 0 : onceToday('deep', WONRI.DEEP);
      const mkl = await giveMKL(WONRI.MKL_DEEP, 'deep');
      msg = `고난도 통과!${got ? ` +${got}🍬` : ''}${mkl ? ` · ${mkl}` : ''}`;
      sfx('win');
    }
    C.save(true);
    if (stale(run)) return;
    $('wnBody').innerHTML = `<div class="wn-card center"><div class="big-emoji">${solved ? '🏁' : '🌱'}</div><h3 class="wn-h">${msg}</h3>
      <p class="small">${solved ? '원리로 생각하는 힘이 한 칸 자랐어요.' : '내일은 날마다 다른 새 문제가 나와요.'}</p>
      <div class="row wn-nav"><button class="btn" id="wnAgain">🔄 새 문제로 다시</button><button class="btn primary" id="wnGo">원정 지도로</button></div></div>`;
    $('wnAgain').onclick = () => { sfx('tap'); prog(W.unit.id).r.n++; C.save(); go('deep'); };
    $('wnGo').onclick = backToMap;
  };
}

// 아직 없는 칸(기초 지도 단원): 안내하고 통과로 친다(별사탕 없음)
function skipStep(k, head, msg, next) {
  $('wnBody').innerHTML = `<div class="wn-card"><h3 class="wn-h">${head}</h3><p class="lead">${msg}</p><div class="row wn-nav"><button class="btn primary" id="wnGo">${next ? josaRo(STEPS.find(s => s.k === next).n) + ' ▶' : '원정 지도로'}</button></div></div>`;
  $('wnGo').onclick = () => { sfx('tap'); markPass(k); next ? go(next) : backToMap(); };
}

function backToMap() {
  sfx('tap'); stopWidget(); W.run++;
  closeSheet('wonriRun'); openSheet('wonri');
  if (W.units) drawMap();
}
export function closeWonri() { stopWidget(); W.run++; closeSheet('wonriRun'); closeSheet('wonri'); }

$('wnBack').onclick = backToMap;
