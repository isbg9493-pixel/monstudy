// 저장 계층 — Firebase(온라인)와 localStorage(로컬 모드)를 같은 함수로 다룬다
import { FIREBASE_CONFIG } from './config.js?v=20261211a';
import { RULES, today, SUBJ_KEYS } from './levels.js?v=20261211a';
import { MON, OLD_ID } from './mons.js?v=20261211a';

const FB = 'https://www.gstatic.com/firebasejs/10.12.2/';
let fb = null;          // { db, auth, uid, api:{ref,get,set,update,...} }
let mode = 'local';

const lsGet = k => { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } };
const lsSet = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} };

export const isOnline = () => mode === 'online';
export const getFb = () => fb;

export async function initStore() {
  if (!FIREBASE_CONFIG.apiKey || !FIREBASE_CONFIG.databaseURL) return { online: false, reason: 'noconfig' };
  try {
    const timeout = new Promise((_, rej) => setTimeout(() => rej(new Error('timeout')), 9000));
    const load = (async () => {
      const [{ initializeApp }, A, D] = await Promise.all([
        import(FB + 'firebase-app.js'), import(FB + 'firebase-auth.js'), import(FB + 'firebase-database.js'),
      ]);
      const app = initializeApp(FIREBASE_CONFIG);
      const auth = A.getAuth(app);
      const cred = await A.signInAnonymously(auth);
      const db = D.getDatabase(app);
      fb = { db, auth, uid: cred.user.uid, api: D };
    })();
    await Promise.race([load, timeout]);
    mode = 'online';
    return { online: true };
  } catch (e) {
    console.warn('[store] Firebase 연결 실패 → 로컬 모드', e);
    fb = null; mode = 'local';
    return { online: false, reason: 'error' };
  }
}

// ---------- 해시 (PIN을 평문으로 저장하지 않기) ----------
export async function hash(text) {
  try {
    const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode('mongmong|' + text));
    return [...new Uint8Array(buf)].map(b => b.toString(16).padStart(2, '0')).join('').slice(0, 32);
  } catch { // http 환경 등 subtle 미지원 대비 (약한 해시)
    let h = 5381; for (const c of 'mongmong|' + text) h = ((h << 5) + h + c.charCodeAt(0)) | 0;
    return 'w' + (h >>> 0).toString(16);
  }
}

export const cleanCode = s => String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 12);

// ---------- 경로 도우미 ----------
const R = p => fb.api.ref(fb.db, p);
const localClass = code => lsGet('mm.class.' + code);
const saveLocalClass = (code, c) => lsSet('mm.class.' + code, c);

// ---------- 반 ----------
export async function getClassMeta(code) {
  if (isOnline()) {
    const s = await fb.api.get(R(`classes/${code}/meta`));
    return s.exists() ? s.val() : null;
  }
  return localClass(code)?.meta || null;
}

export async function createClass(code, name, teacherPin) {
  const meta = { name: String(name).slice(0, 30), teacherHash: await hash(code + '|t|' + teacherPin), createdAt: Date.now() };
  if (isOnline()) {
    const res = await fb.api.runTransaction(R(`classes/${code}/meta`), cur => (cur ? undefined : meta));
    if (!res.committed) throw new Error('exists');
    await claimTeacher(code, teacherPin).catch(e => console.warn('[store] 교사 열쇠', e));
  } else {
    if (localClass(code)) throw new Error('exists');
    saveLocalClass(code, { meta, students: {} });
  }
  return meta;
}

// 로컬 모드에서는 반 코드를 처음 쓰면 자동으로 만든다 (교사 PIN 0000)
export async function ensureLocalClass(code) {
  if (isOnline() || localClass(code)) return;
  saveLocalClass(code, { meta: { name: code + ' 반', teacherHash: await hash(code + '|t|0000'), createdAt: Date.now(), local: true }, students: {} });
}

export async function checkTeacher(code, pin) {
  const meta = await getClassMeta(code);
  const ok = !!meta && meta.teacherHash === await hash(code + '|t|' + pin);
  if (ok && isOnline()) TEACHER_KEY_OK = await claimTeacher(code, pin).catch(() => false);
  return ok;
}

/** 이 기기가 이미 그 반의 교사로 인정돼 있는가 (전에 교사 PIN 으로 들어온 기기 — thosts 열쇠가 맞으면 tcheck 가 읽힌다).
 *  체크보드 교사 화면의 바로가기로 들어올 때 PIN 을 다시 묻지 않으려고 쓴다 */
export async function teacherDevice(code) {
  if (!isOnline() || !code) return false;
  return fb.api.get(R(`classes/${code}/tcheck`)).then(() => true, () => false);
}

// ---------- 쓰기 열쇠 (보안 규칙이 확인) ----------
// 섬 규칙은 교사 PIN·학생 PIN 을 직접 볼 수 없다 → 'PIN 으로 만든 열쇠'를 아무도 못 읽는 칸에 한 번 넣어 두고,
// 기기마다 같은 열쇠를 binds/{uid}(학생)·thosts/{uid}(교사)에 써서 규칙이 둘을 비교하게 한다 (classcheck bind 와 같은 방식).
// 열쇠 = hash('…key|반|번호|PIN') — 학생 기록의 pinHash 와 소금이 달라서 pinHash 를 베껴도 열쇠가 안 된다.
export let TEACHER_KEY_OK = null;   // 교사 열쇠가 맞는가 (false = 다른 열쇠가 먼저 들어가 있음)
const teacherKey = (code, pin) => hash('tkey|' + code + '|' + pin);
export const studentKey = (code, no, pin) => hash('skey|' + code + '|' + no + '|' + pin);

// 교사: 이 기기에 열쇠 쓰기 + (처음이면) 반 열쇠 정하기 → 교사 쓰기가 통과하는지 돌려준다
export async function claimTeacher(code, pin) {
  const k = await teacherKey(code, pin);
  await fb.api.set(R(`classes/${code}/thosts/${fb.uid}`), k);
  try { await fb.api.set(R(`classes/${code}/tkey`), k); } catch { /* 이미 있음 — 같으면 그대로 통과 */ }
  return fb.api.get(R(`classes/${code}/tcheck`)).then(() => true, () => false);
}

// 학생: 이 기기를 그 번호로 묶기. 열쇠가 아직 없으면(처음·초기화 뒤) 같이 정한다
// → 'ok' | 'mismatch'(다른 열쇠가 이미 있음 — 선생님이 섬 열쇠 초기화) | 'local'
export async function bindStudent(code, no, pin) {
  if (!isOnline()) return 'local';
  const k = await studentKey(code, no, pin);
  const b = { no: String(no), k };
  try { await fb.api.set(R(`classes/${code}/binds/${fb.uid}`), b); return 'ok'; } catch {}
  try { await fb.api.update(R(`classes/${code}`), { [`keys/${no}`]: k, [`binds/${fb.uid}`]: b }); return 'ok'; } catch {}
  return 'mismatch';
}
// 이 기기가 그 번호로 아직 유효하게 묶여 있나 (열쇠가 초기화되면 false)
export async function checkBind(code, no) {
  if (!isOnline()) return true;
  return fb.api.get(R(`classes/${code}/probe/${no}`)).then(() => true, () => false);
}
export async function unbind(code) {
  if (isOnline()) await fb.api.remove(R(`classes/${code}/binds/${fb.uid}`)).catch(() => {});
}
// 교사: 학생 열쇠 지우기 → 그 학생이 다음에 넣는 PIN 으로 새 열쇠
export async function resetKey(code, no) {
  if (isOnline()) return fb.api.remove(R(`classes/${code}/keys/${no}`));
}

// 번호 → {name, level} 목록 (로그인 화면용)
// 온라인에서는 학생 전체(배움 숲 기록 포함, 1명당 ~100KB)를 받지 않고 필요한 칸만 조금씩 받는다
const MAX_NO = 40;
async function pickFields(code, fields, nos) {
  nos = nos || Array.from({ length: MAX_NO }, (_, i) => i + 1);
  const names = await Promise.all(nos.map(n => fb.api.get(R(`classes/${code}/students/${n}/name`)).catch(() => null)));
  const have = nos.filter((n, i) => names[i]?.exists());
  const rows = await Promise.all(have.map(n => Promise.all(fields.map(f => fb.api.get(R(`classes/${code}/students/${n}/${f}`)).then(x => x.val()).catch(() => null)))));
  const out = {};
  have.forEach((n, i) => { out[n] = { name: names[nos.indexOf(n)].val() }; fields.forEach((f, k) => { out[n][f] = rows[i][k]; }); });
  return out;
}

// 친구 마을 구경용: 이름·마을·도감만
export async function getTowns(code) {
  if (!isOnline()) return getAllStudents(code);
  return pickFields(code, ['town', 'dex', 'level']);
}

export async function getRoster(code) {
  if (isOnline()) {
    const all = await pickFields(code, ['level', 'pinHash']);
    const out = {};
    for (const [no, s] of Object.entries(all)) out[no] = { name: s.name, level: s.level, reset: !s.pinHash };
    return out;
  }
  const all = await getAllStudents(code);
  const out = {};
  for (const [no, s] of Object.entries(all || {})) out[no] = { name: s.name, level: s.level, reset: !s.pinHash };
  return out;
}

export async function getAllStudents(code) {
  if (isOnline()) {
    const s = await fb.api.get(R(`classes/${code}/students`));
    return s.exists() ? s.val() : {};
  }
  return localClass(code)?.students || {};
}

// ---------- 학생 ----------
export function newStudent(name, level, pinHash) {
  return normalize({ name, level, pinHash, candy: RULES.START_CANDY, dex: {}, created: Date.now() });
}

export function normalize(s) {
  s = s && typeof s === 'object' ? s : {};
  const n = v => (Number.isFinite(+v) ? +v : 0);
  const out = {
    name: String(s.name || '친구').slice(0, 10),
    pinHash: s.pinHash || '',
    level: Math.min(8, Math.max(0, n(s.level))),
    candy: Math.max(0, n(s.candy)),
    dust: Math.max(0, n(s.dust)),
    dex: {},
    deck: Array.isArray(s.deck) ? s.deck.filter(Boolean).slice(0, 3) : [],
    stats: {},
    daily: s.daily && s.daily.d === today() ? { ...s.daily } : { d: today(), win: 0, game: 0 },
    seen: {},
    wins: n(s.wins), losses: n(s.losses),
    town: normTown(s.town),
    wonri: normWonri(s.wonri),
    // 🏅 놀이 최고 기록 {놀이 키: 숫자}
    gbest: Object.fromEntries(Object.entries(s.gbest && typeof s.gbest === 'object' ? s.gbest : {}).filter(([k, v]) => /^[a-z]{2,10}$/.test(k) && Number.isFinite(+v) && +v >= 0).map(([k, v]) => [k, Math.min(1e6, Math.round(+v))])),
    // 📊 유형별 기록 {과목: {유형: [맞음, 틀림]}}
    ts: Object.fromEntries(Object.entries(s.ts && typeof s.ts === 'object' ? s.ts : {}).filter(([k]) => /^[a-z]{2,6}$/.test(k)).map(([k, v]) => [k, Object.fromEntries(Object.entries(v && typeof v === 'object' ? v : {}).filter(([kk]) => /^[A-Za-z0-9]{1,24}$/.test(kk)).map(([kk, a]) => [kk, [n(a && a[0]), n(a && a[1])]]))])),
    caps: (Array.isArray(s.caps) ? s.caps : Object.values(s.caps || {})).filter(x => typeof x === 'string' && /^[a-z]{2,12}$/.test(x)).slice(0, 20),
    created: s.created || Date.now(), last: s.last || Date.now(),
  };
  for (const k of SUBJ_KEYS) {
    const st = (s.stats && s.stats[k]) || {};
    out.stats[k] = { c: n(st.c), w: n(st.w) };
    out.daily[k] = n(out.daily[k]);
  }
  out.daily.win = n(out.daily.win); out.daily.game = n(out.daily.game); out.daily.learn = n(out.daily.learn); out.daily.wonri = n(out.daily.wonri);
  for (let [id, d] of Object.entries(s.dex || {})) {
    id = OLD_ID[id] || id; // 첫 버전 카드 번호 옮기기
    if (!MON[id] || !d || n(d.n) <= 0) continue;
    const prev = out.dex[id];
    out.dex[id] = { n: n(d.n) + (prev ? prev.n : 0), lv: Math.min(RULES.MAX_CARD_LV, Math.max(1, n(d.lv) || 1, prev ? prev.lv : 1)) };
  }
  for (const id of Object.keys(s.seen || {})) if (MON[OLD_ID[id] || id]) out.seen[OLD_ID[id] || id] = 1;
  for (const id of Object.keys(out.dex)) out.seen[id] = 1;
  out.deck = [...new Set(out.deck.map(id => OLD_ID[id] || id))].filter(id => out.dex[id]);
  return out;
}

// 원리 원정 진도: { u: { 단원id: { p:{칸:'첫 통과 날짜'}, t:{d:'오늘', 칸:1 (오늘 보상 받음)}, r:{d, n:회차}, best:{drill,use}, note:{d, q, a, w} } } }
const WSTEPS = ['didim', 'apply', 'drill', 'use', 'deep'];
function normWonri(w) {
  const out = { u: {} };
  const u = w && typeof w === 'object' && w.u && typeof w.u === 'object' ? w.u : {};
  for (const [id, x] of Object.entries(u)) {
    if (!/^[a-z0-9-]{2,30}$/.test(id) || !x || typeof x !== 'object') continue;
    const o = { p: {}, t: { d: '' }, r: { d: '', n: 0 }, best: {} };
    for (const k of WSTEPS) if (x.p && typeof x.p[k] === 'string') o.p[k] = x.p[k].slice(0, 10);
    if (x.t && typeof x.t.d === 'string') { o.t.d = x.t.d.slice(0, 10); for (const k of WSTEPS) if (x.t[k]) o.t[k] = 1; }
    if (x.r && typeof x.r.d === 'string') o.r = { d: x.r.d.slice(0, 10), n: Math.max(0, +x.r.n | 0) };
    for (const k of ['drill', 'use']) if (Number.isFinite(+x.best?.[k])) o.best[k] = +x.best[k];
    if (x.cap) o.cap = 1;
    if (x.note && typeof x.note === 'object') o.note = { d: String(x.note.d || '').slice(0, 10), q: String(x.note.q || '').slice(0, 200), a: String(x.note.a || '').slice(0, 30), w: String(x.note.w || '').slice(0, 200) };
    out.u[id] = o;
  }
  return out;
}

// 마을: { plots: { 번호: { h:집종류|'', wall, roof, items:[[물건, 칸x, 칸z, 방향]] } } }
function normTown(t) {
  const out = { plots: {} };
  const plots = t && typeof t === 'object' ? t.plots || {} : {};
  for (const [k, p] of Object.entries(plots)) {
    if (!/^\d{1,2}$/.test(k) || !p || typeof p !== 'object') continue;
    const items = (Array.isArray(p.items) ? p.items : Object.values(p.items || {}))
      .filter(a => Array.isArray(a) && typeof a[0] === 'string').slice(0, 40)
      .map(a => [a[0].slice(0, 20), +a[1] | 0, +a[2] | 0, (+a[3] | 0) % 4]);
    out.plots[k] = { h: typeof p.h === 'string' ? p.h.slice(0, 20) : '', wall: String(p.wall || '#fff6e3').slice(0, 9), roof: String(p.roof || '#ff8aa8').slice(0, 9), items };
  }
  return out;
}

export async function loadStudent(code, no) {
  const cacheKey = `mm.stu.${code}.${no}`;
  if (isOnline()) {
    try {
      const s = await fb.api.get(R(`classes/${code}/students/${no}`));
      if (s.exists()) { const v = normalize(s.val()); lsSet(cacheKey, v); return v; }
      return null;
    } catch (e) {
      console.warn('[store] 불러오기 실패, 기기 사본 사용', e);
      const c = lsGet(cacheKey); return c ? normalize(c) : null;
    }
  }
  const s = localClass(code)?.students?.[no];
  return s ? normalize(s) : null;
}

let saveTimer = null, pending = null;
export function saveStudent(code, no, data, immediate = false) {
  data.last = Date.now();
  lsSet(`mm.stu.${code}.${no}`, data); // 기기 사본은 항상 즉시
  if (!isOnline()) {
    const c = localClass(code) || { meta: {}, students: {} };
    c.students = c.students || {}; c.students[no] = { ...(c.students[no] || {}), ...data }; saveLocalClass(code, c);
    return Promise.resolve();
  }
  pending = { code, no, data: JSON.parse(JSON.stringify(data)) };
  clearTimeout(saveTimer);
  const flush = () => {
    const p = pending; pending = null;
    if (!p) return Promise.resolve();
    // update: 배움 숲 기록(learn)처럼 여기서 다루지 않는 칸은 그대로 둔다
    return fb.api.update(R(`classes/${p.code}/students/${p.no}`), p.data).catch(e => console.warn('[store] 저장 실패', e));
  };
  if (immediate) return flush();
  saveTimer = setTimeout(flush, 800);
  return Promise.resolve();
}
window.addEventListener('pagehide', () => { if (pending && isOnline()) fb.api.update(R(`classes/${pending.code}/students/${pending.no}`), pending.data); });

export async function updateStudentField(code, no, field, value) {
  if (isOnline()) return fb.api.set(R(`classes/${code}/students/${no}/${field}`), value);
  const c = localClass(code); if (!c?.students?.[no]) return;
  c.students[no][field] = value; saveLocalClass(code, c);
}

export async function deleteStudent(code, no) {
  if (isOnline()) return fb.api.update(R(`classes/${code}`), { [`students/${no}`]: null, [`keys/${no}`]: null });
  const c = localClass(code); if (!c?.students) return;
  delete c.students[no]; saveLocalClass(code, c);
}

// ---------- MKL 허브 연결 · 원리 원정 설정 (반마다, 교사 현황판이 씀) ----------
// classes/{code}/link/hub = classcheck 연결 코드 'apiKey.projectId.region'
export async function getLink(code) {
  if (isOnline()) { const s = await fb.api.get(R(`classes/${code}/link/hub`)).catch(() => null); return s && s.exists() ? String(s.val()) : ''; }
  return localClass(code)?.link?.hub || '';
}
export async function setLink(code, hub) {
  if (isOnline()) return hub ? fb.api.set(R(`classes/${code}/link/hub`), hub) : fb.api.remove(R(`classes/${code}/link/hub`));
  const c = localClass(code); if (!c) return; c.link = hub ? { hub } : {}; saveLocalClass(code, c);
}
// classes/{code}/wonri = { all: 검수 전 문제도 내기, ok: { 문항id: true } 선생님 승인 }
export async function getWonriCfg(code) {
  let v = null;
  if (isOnline()) { const s = await fb.api.get(R(`classes/${code}/wonri`)).catch(() => null); v = s && s.exists() ? s.val() : null; }
  else v = localClass(code)?.wonri || null;
  return { all: !!v?.all, ok: v?.ok && typeof v.ok === 'object' ? v.ok : {} };
}
export async function setWonriAll(code, on) {
  if (isOnline()) return fb.api.set(R(`classes/${code}/wonri/all`), !!on);
  const c = localClass(code); if (!c) return; c.wonri = { ...(c.wonri || {}), all: !!on }; saveLocalClass(code, c);
}
// ids 여러 개를 한 번에 승인(true)/취소(false)
export async function setWonriOk(code, ids, on) {
  if (isOnline()) {
    const up = {}; ids.forEach(id => (up[id] = on ? true : null));
    return fb.api.update(R(`classes/${code}/wonri/ok`), up);
  }
  const c = localClass(code); if (!c) return;
  const ok = { ...(c.wonri?.ok || {}) }; ids.forEach(id => (on ? (ok[id] = true) : delete ok[id]));
  c.wonri = { ...(c.wonri || {}), ok }; saveLocalClass(code, c);
}

// 기기 기억 (마지막 반 코드)
export const remember = { get: k => lsGet('mm.r.' + k), set: (k, v) => lsSet('mm.r.' + k, v) };
