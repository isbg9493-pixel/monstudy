// 목소리 — 자연 음성(Google Chirp 3 HD, Apps Script 서버) 우선, 안 되면 기기 음성
// speak([[문장, 'ko'|'en'], …]) 은 차례로 읽고, 새로 부르면 앞의 소리는 멈춘다.
import { TTS } from './config.js?v=20261210b';

const SILENT = 'data:audio/wav;base64,UklGRiQAAABXQVZFZm10IBAAAAABAAEAQB8AAEAfAAABAAgAZGF0YQAAAAA=';
const cfgVoice = () => { try { return localStorage.getItem('mm.voice') || TTS?.voice || 'Aoede'; } catch { return 'Aoede'; } };
let cloudOK = !!TTS?.url;        // 서버가 없거나 한도를 넘으면 false
let soundOn = true;
export const setVoiceSound = v => { soundOn = v; if (!v) stop(); };
export const hasCloud = () => !!TTS?.url && cloudOK;
export const VOICES = ['Aoede', 'Kore', 'Leda', 'Zephyr', 'Despina', 'Puck', 'Charon', 'Fenrir'];
export const getVoice = cfgVoice;
export function setVoice(v) { try { localStorage.setItem('mm.voice', v); } catch {} mem.clear(); }

// ---------- 읽기 전 다듬기 ----------
export function clean(t, lang) {
  t = String(t || '').trim();
  if (lang === 'en') return t.replace(/___/g, 'blank');
  return t.replace(/___/g, '빈칸').replace(/□/g, '네모').replace(/(\d+)\/(\d+)/g, '$2분의 $1')
    .replace(/×/g, ' 곱하기 ').replace(/÷/g, ' 나누기 ').replace(/−/g, ' 빼기 ').replace(/\+/g, ' 더하기 ').replace(/=\s*\?/g, '는?').replace(/=/g, ' 는 ')
    .replace(/[⭐🍬🔊💡✨🎉🔥💧🌿]/gu, '').replace(/\s+/g, ' ').trim();
}

// ---------- 저장소: 메모리 + IndexedDB ----------
const mem = new Map(), pend = new Map();
const K = (lang, t) => `${cfgVoice()}|${lang}|${t}`;
let dbP = null;
function db() {
  if (dbP) return dbP;
  dbP = new Promise(res => {
    try {
      const r = indexedDB.open('mm-tts', 1);
      r.onupgradeneeded = () => r.result.createObjectStore('a');
      r.onsuccess = () => res(r.result); r.onerror = () => res(null);
    } catch { res(null); }
  });
  return dbP;
}
async function dbGet(k) { const d = await db(); if (!d) return null; return new Promise(res => { try { const q = d.transaction('a').objectStore('a').get(k); q.onsuccess = () => res(q.result || null); q.onerror = () => res(null); } catch { res(null); } }); }
async function dbPut(k, v) { const d = await db(); if (!d) return; try { d.transaction('a', 'readwrite').objectStore('a').put(v, k); } catch {} }
function remember(k, b64) { mem.set(k, b64); if (mem.size > 400) mem.delete(mem.keys().next().value); }

// 여러 문장을 미리 받아 두기
export function prefetch(list) {
  if (!hasCloud()) return Promise.resolve();
  const items = norm(list);
  return Promise.all(items.map(async ([t, l]) => {
    const k = K(l, t);
    if (mem.has(k) || pend.has(k)) return pend.get(k);
    const fromDb = await dbGet(k);
    if (fromDb) { remember(k, fromDb); return; }
    return null;
  })).then(() => {
    const need = items.filter(([t, l]) => !mem.has(K(l, t)) && !pend.has(K(l, t)));
    const ps = [];
    for (let i = 0; i < need.length; i += 8) ps.push(fetchChunk(need.slice(i, i + 8)));
    return Promise.all([...ps, ...items.map(([t, l]) => pend.get(K(l, t))).filter(Boolean)]);
  });
}
function fetchChunk(chunk) {
  const voice = cfgVoice();
  const q = JSON.stringify(chunk.map(([t, l]) => [l, t]));
  const url = `${TTS.url}?v=${encodeURIComponent(voice)}&k=${encodeURIComponent(TTS.token || '')}&q=${encodeURIComponent(q)}`;
  const p = fetch(url, { redirect: 'follow' }).then(r => r.json()).then(r => {
    if (!r || r.ok === false) { if (r?.error === 'no key' || r?.error === 'bad token') cloudOK = false; return; }
    if (r.error === 'daily limit') cloudOK = false;
    for (const [lt, b64] of Object.entries(r.audio || {})) {
      const l = lt.slice(0, 2), t = lt.slice(3), k = `${voice}|${l}|${t}`;
      remember(k, b64); dbPut(k, b64);
    }
  }).catch(e => console.warn('[voice] 자연 음성 서버 연결 실패', e))
    .finally(() => chunk.forEach(([t, l]) => pend.delete(`${voice}|${l}|${t}`)));
  chunk.forEach(([t, l]) => pend.set(`${voice}|${l}|${t}`, p));
  return p;
}
const norm = list => (Array.isArray(list) ? list : [[list, 'ko']])
  .map(x => (Array.isArray(x) ? x : [x, 'ko']))
  .map(([t, l]) => { const lang = l === 'en' ? 'en' : 'ko'; return [clean(t, lang), lang]; })
  .filter(([t]) => t);

// ---------- 재생 ----------
const audio = typeof Audio !== 'undefined' ? new Audio() : null;
let token = 0, curFin = null;
const keep = []; // 사파리에서 읽기 도중 사라지는 문제 막기 (참조 붙잡기)

export function stop() {
  token++;
  if (curFin) { const f = curFin; curFin = null; f(); }
  try { audio?.pause(); } catch {}
  try { speechSynthesis.cancel(); } catch {}
}

function playB64(b64, my) {
  return new Promise(res => {
    if (!audio) return res(false);
    let done = false;
    const fin = ok => { if (done) return; done = true; audio.onended = audio.onerror = null; if (curFin === fin) curFin = null; res(ok !== false); };
    curFin = () => fin(true);
    audio.onended = () => fin(true); audio.onerror = () => fin(false);
    audio.src = 'data:audio/mpeg;base64,' + b64;
    const p = audio.play(); if (p?.catch) p.catch(() => fin(false));
    setTimeout(() => fin(true), 20000);
  });
}

// 기기 음성: 가장 자연스러운 목소리 고르기
let voices = [];
function loadVoices() { try { voices = speechSynthesis.getVoices() || []; } catch { voices = []; } }
if (typeof speechSynthesis !== 'undefined') { loadVoices(); speechSynthesis.onvoiceschanged = loadVoices; }
function bestVoice(lang) {
  const pre = lang === 'en' ? /^en[-_](US|GB|AU)/i : /^ko/i;
  const list = voices.filter(v => pre.test(v.lang));
  const score = v => {
    const n = v.name;
    let s = 0;
    if (/premium|프리미엄/i.test(n)) s += 50;
    if (/enhanced|향상|고품질/i.test(n)) s += 40;
    if (/natural|neural|online/i.test(n)) s += 35;
    if (/google/i.test(n)) s += 20;
    if (lang === 'ko' && /yuna|유나|sora|jian|heami/i.test(n)) s += 15;
    if (lang === 'en' && /samantha|ava|allison|aria|jenny|google us english/i.test(n)) s += 15;
    if (/eloquence|compact|grandma|grandpa|rocko|shelley|flo|reed|sandy|bad news|bells|boing|bubbles|cellos|wobble|zarvox|trinoids|whisper|jester|organ|superstar|albert|fred|junior|ralph|kathy/i.test(n)) s -= 60;
    if (v.localService) s += 3;
    return s;
  };
  return list.sort((a, b) => score(b) - score(a))[0] || null;
}
function webSay(text, lang, my) {
  return new Promise(res => {
    if (typeof speechSynthesis === 'undefined') return res();
    let done = false;
    const fin = () => { if (done) return; done = true; if (curFin === fin) curFin = null; res(); };
    curFin = fin;
    const u = new SpeechSynthesisUtterance(text);
    u.lang = lang === 'en' ? 'en-US' : 'ko-KR';
    const v = bestVoice(lang); if (v) u.voice = v;
    u.rate = lang === 'en' ? 0.82 : 0.95; u.pitch = 1.05;
    u.onend = fin; u.onerror = fin;
    keep.push(u); if (keep.length > 20) keep.shift();
    // 취소 직후 바로 말하면 사파리·크롬이 가끔 소리를 삼켜서 살짝 늦춤
    setTimeout(() => { if (my === token) { try { speechSynthesis.resume(); speechSynthesis.speak(u); } catch { fin(); } } else fin(); }, 80);
    setTimeout(fin, 2500 + text.length * 260);
  });
}

export async function speak(list) {
  if (!soundOn) return;
  const items = norm(list);
  if (!items.length) return;
  stop();
  const my = token;
  if (hasCloud()) prefetch(items);
  for (const [t, l] of items) {
    if (my !== token) return;
    const k = K(l, t);
    if (hasCloud() && !mem.has(k)) {
      const fromDb = await dbGet(k);
      if (fromDb) remember(k, fromDb);
      else if (pend.has(k)) await Promise.race([pend.get(k), new Promise(r => setTimeout(r, 6000))]);
      if (my !== token) return;
    }
    const b64 = mem.get(k);
    if (b64 && await playB64(b64, my)) continue;
    if (my !== token) return;
    await webSay(t, l, my);
  }
}

// 아이패드: 첫 터치 안에서 한 번 재생해 두어야 이후 자동 재생이 된다
let unlocked = false;
export function unlock() {
  if (unlocked) return; unlocked = true;
  try { if (audio) { audio.src = SILENT; const p = audio.play(); p?.catch?.(() => {}); } } catch {}
  try { const u = new SpeechSynthesisUtterance(' '); u.volume = 0; speechSynthesis.speak(u); } catch {}
}
if (typeof window !== 'undefined') {
  window.addEventListener('pointerdown', unlock, { once: false, capture: true });
}

// 배움 숲(apiTts) 용: 한국어 여러 문장을 base64로
export async function synthKo(texts) {
  if (!hasCloud()) return { enabled: false, audio: {} };
  const list = (texts || []).map(t => String(t || '').trim()).filter(Boolean);
  await prefetch(list.map(t => [t, 'ko']));
  const audio = {};
  for (const t of list) { const b = mem.get(K('ko', clean(t, 'ko'))); if (b) audio[t] = b; }
  return { enabled: hasCloud(), audio };
}
