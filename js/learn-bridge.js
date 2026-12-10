// 배움 숲 ↔ 몽몽 카드섬 연결 — Apps Script(Code.gs)의 학습 기록 API를 브라우저에서 그대로 흉내 낸다
// 기록 위치: 온라인 /classes/{반}/students/{번호}/learn, 로컬 localStorage 'mm.learn.{반}.{번호}'
import * as store from './store.js?v=20261210g';
import * as V from './voice.js?v=20261210g';

const qs = new URLSearchParams(location.search);
const CODE = store.cleanCode(qs.get('code') || '');
const NO = String(parseInt(qs.get('no'), 10) || '');
const LOG_MAX = 400, DIAG_MAX = 60;
const LKEY = `mm.learn.${CODE}.${NO}`;

const toParent = msg => { try { window.parent?.postMessage({ src: 'mm-learn', ...msg }, location.origin); } catch {} };
window.__mmClose = () => toParent({ type: 'close' });

// 한국 시간 날짜 문자열
const kst = t => new Date((t || Date.now()) + 9 * 3600e3);
const day = t => kst(t).toISOString().slice(0, 10);
const stamp = t => kst(t).toISOString().slice(0, 16).replace('T', ' ');

let STU = null, LD = null;
const blank = () => ({ stickers: 0, logs: [], diag: [] });

async function loadAll() {
  await store.initStore();
  if (!CODE || !NO) throw new Error('섬에서 다시 들어와 주세요.');
  STU = await store.loadStudent(CODE, NO);
  if (!STU) throw new Error('학생 기록을 찾을 수 없어요.');
  let ld = null;
  if (store.isOnline()) {
    try {
      const fb = store.getFb();
      const s = await fb.api.get(fb.api.ref(fb.db, `classes/${CODE}/students/${NO}/learn`));
      ld = s.exists() ? s.val() : null;
    } catch (e) { console.warn('[learn] 서버 기록을 못 읽어 기기 사본 사용', e); }
  }
  if (!ld) { try { ld = JSON.parse(localStorage.getItem(LKEY)); } catch { ld = null; } }
  LD = { ...blank(), ...(ld || {}) };
  LD.logs = Array.isArray(LD.logs) ? LD.logs : Object.values(LD.logs || {});
  LD.diag = Array.isArray(LD.diag) ? LD.diag : Object.values(LD.diag || {});
}

async function persist() {
  LD.logs = LD.logs.slice(-LOG_MAX); LD.diag = LD.diag.slice(-DIAG_MAX);
  try { localStorage.setItem(LKEY, JSON.stringify(LD)); } catch {}
  if (store.isOnline()) {
    const fb = store.getFb();
    await fb.api.set(fb.api.ref(fb.db, `classes/${CODE}/students/${NO}/learn`), JSON.parse(JSON.stringify(LD)));
  }
}

// ---------- Code.gs apiGetState 이식 ----------
function getState() {
  const logs = LD.logs, now = Date.now(), today = day(now), weekAgo = now - 7 * 864e5;
  const bySkill = {}, recent = {}, lastById = {}, todayN = {};
  for (const r of logs) {
    (bySkill[r.skill] = bySkill[r.skill] || []).push(r);
    if (r.m === '학습' && day(r.t) === today) todayN[r.skill] = (todayN[r.skill] || 0) + 1;
    const id = String(r.id || '');
    if (id.indexOf('|') > 0) {
      lastById[id] = r;
      if (r.t >= weekAgo) { recent[r.skill] = recent[r.skill] || []; if (!recent[r.skill].includes(id)) recent[r.skill].push(id); }
    }
  }
  const skills = {};
  for (const [s, arr] of Object.entries(bySkill)) {
    const last8 = arr.slice(-8), ok = last8.filter(r => r.ok).length, acc = last8.length ? ok / last8.length : 0;
    let level = 0;
    if (last8.length) level = last8.length >= 3 && acc >= 0.8 ? 3 : acc >= 0.5 ? 2 : 1;
    const errors = {};
    for (const r of arr.slice(-20)) if (!r.ok && r.err) errors[r.err] = (errors[r.err] || 0) + 1;
    skills[s] = { n: arr.length, acc: Math.round(acc * 100), level, errors, hist: arr.slice(-12).map(r => ({ t: r.tier || 1, ok: r.ok ? 1 : 0 })) };
  }
  const review = Object.values(lastById)
    .filter(r => !r.ok && r.m === '학습' && day(r.t) < today)
    .sort((a, b) => b.t - a.t).slice(0, 15)
    .map(r => ({ skill: r.skill, id: r.id }));
  const diag = {};
  for (const d of LD.diag) diag[d.skill] = { correct: d.correct, total: d.total, level: d.level, time: stamp(d.t) };
  return { name: STU.name, stickers: LD.stickers || 0, skills, diag, recent, review, total: logs.length, today, todayN, town: {} };
}

// ---------- 공부 보상 → 섬의 별사탕 (섬에서 하루 상한 적용) ----------
function rewardOf(p) {
  let raw = 0;
  for (const a of (p.attempts || []).slice(0, 200)) if (a.ok) raw += p.mode === 'diag' ? 1 : a.dom === 'G' ? 0.5 : 1;
  if ((p.attempts || []).length && Number(p.stickers) > 0) raw += 3; // 끝까지 마친 판
  return Math.floor(raw);
}

const S = (v, n) => String(v ?? '').slice(0, n);
const API = {
  async apiInit() { return { learners: [{ name: STU.name, stickers: LD.stickers || 0 }], tts: V.hasCloud() }; },
  async apiAddLearner() { throw new Error('이름은 섬에서 정해요.'); },
  async apiGetState() { return getState(); },
  async apiSaveSession(p) {
    if (!p) throw new Error('저장할 정보가 없어요.');
    const now = Date.now(), mode = p.mode === 'diag' ? '진단' : '학습';
    for (const a of (p.attempts || []).slice(0, 200)) {
      LD.logs.push({ t: now, m: mode, dom: S(a.dom, 2), skill: S(a.skill, 10), tier: Number(a.tier) || 1, id: S(a.id, 150), ok: !!a.ok, err: a.ok ? '' : S(a.err, 30), resp: S(a.resp, 40), ans: S(a.ans, 40), sec: Number(a.sec) || 0, focus: S(a.focus, 30) });
    }
    for (const d of (p.diag || []).slice(0, 20)) LD.diag.push({ t: now, dom: S(d.dom, 2), skill: S(d.skill, 10), correct: Number(d.correct) || 0, total: Number(d.total) || 0, level: S(d.level, 10) });
    LD.stickers = (LD.stickers || 0) + Math.max(0, Math.min(5, Number(p.stickers) || 0));
    await persist();
    const n = rewardOf(p);
    if (n > 0) toParent({ type: 'reward', n });
    return getState();
  },
  async apiParentReport(name, pin) {
    if (STU.pinHash !== await store.hash(`${CODE}|${NO}|${pin}`)) throw new Error('비밀 숫자가 맞지 않아요. (섬에 들어올 때 쓰는 4자리)');
    const state = getState();
    const cnt = {};
    for (const r of LD.logs.filter(r => !r.ok && r.err).slice(-150)) { const k = r.skill + '|' + r.err; cnt[k] = (cnt[k] || 0) + 1; }
    const errors = Object.keys(cnt).sort((a, b) => cnt[b] - cnt[a]).slice(0, 8).map(k => { const [skill, code] = k.split('|'); return { skill, code, count: cnt[k] }; });
    const days = {};
    for (const r of LD.logs) {
      const d = day(r.t); days[d] = days[d] || { date: d, n: 0, ok: 0, diag: 0 };
      days[d].n++; if (r.ok) days[d].ok++; if (r.m === '진단') days[d].diag++;
    }
    const daily = Object.keys(days).sort().reverse().slice(0, 14).map(k => days[k]);
    return { state, errors, daily, tts: { enabled: V.hasCloud(), voice: V.getVoice(), voices: V.VOICES }, usage: null };
  },
  async apiTts(texts) { return V.synthKo(texts); },
  async apiSetVoice(pin, short) {
    if (STU.pinHash !== await store.hash(`${CODE}|${NO}|${pin}`)) throw new Error('비밀 숫자가 맞지 않아요.');
    if (!V.VOICES.includes(short)) throw new Error('없는 목소리예요.');
    V.setVoice(short); return short;
  },
  async apiTtsPreview(pin, short) {
    if (!V.hasCloud()) throw new Error('자연 음성 서버가 연결되지 않았어요.');
    const old = V.getVoice(); V.setVoice(short);
    const text = '안녕! 나랑 같이 글자 놀이 할까? 사과가 세 개 있어요.';
    const r = await V.synthKo([text]);
    V.setVoice(old);
    if (!r.audio[text]) throw new Error('음성을 만들지 못했어요.');
    return r.audio[text];
  },
};

// ---------- 몽몽 짝꿍 (섬에서 받은 카드 그림 + 별사탕) ----------
const HUD = { name: '', candy: 0, today: 0, cap: 40 };
function drawBuddy() {
  const b = document.getElementById('mmBuddy'); if (!b) return;
  b.querySelector('.bubble').innerHTML = `🍬 ${HUD.candy}<small>오늘 배움 숲 ${HUD.today}/${HUD.cap}</small>`;
}
function cheer() {
  const b = document.getElementById('mmBuddy'); if (!b || b.hidden) return;
  b.classList.remove('cheer'); void b.offsetWidth; b.classList.add('cheer');
}
function gain(n) {
  const g = document.getElementById('mmGain'); if (!g || !n) return;
  g.textContent = `+${n} 🍬`; g.classList.add('on'); cheer();
  setTimeout(() => g.classList.remove('on'), 1400);
}
window.addEventListener('message', e => {
  if (e.origin !== location.origin || e.data?.src !== 'mm-island') return;
  const d = e.data;
  if (d.type === 'hello') {
    Object.assign(HUD, { name: d.name, candy: d.candy, today: d.today, cap: d.cap });
    const b = document.getElementById('mmBuddy');
    if (b && d.buddy) { b.querySelector('img').src = d.buddy; b.hidden = false; }
    drawBuddy();
  }
  if (d.type === 'candy') {
    Object.assign(HUD, { candy: d.candy, today: d.today });
    drawBuddy();
    if (d.got) gain(d.got);
    else if (typeof toast === 'function') toast('오늘 배움 숲 별사탕은 다 모았어요 🌳');
  }
});
// 정답이면 짝꿍이 폴짝
window.addEventListener('load', () => {
  if (typeof window.handleAnswer === 'function') {
    const orig = window.handleAnswer;
    window.handleAnswer = function (ok) { if (ok) cheer(); return orig.apply(this, arguments); };
  }
  toParent({ type: 'ready' });
});

loadAll().then(() => window.__bridgeResolve(API), e => {
  console.error('[learn]', e);
  window.__bridgeResolve(new Proxy({}, { get: () => () => Promise.reject(e) }));
});
