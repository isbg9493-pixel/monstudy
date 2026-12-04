// 공용 UI 도구 — 시트, 토스트, 음성, 효과음, 카드 DOM, 숫자패드
import { MON } from './mons.js';
import { ELEMENTS, RARITY } from './levels.js';
import { cardAtk } from './battle.js';

export const $ = id => document.getElementById(id);
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const stack = [];
export function openSheet(id) {
  const el = $(id); if (!el) return;
  el.classList.add('open');
  if (!stack.includes(id)) stack.push(id);
}
export function closeSheet(id) {
  const el = $(id); if (!el) return;
  el.classList.remove('open');
  const i = stack.indexOf(id); if (i >= 0) stack.splice(i, 1);
}
export const anyOpen = () => stack.length > 0;
document.addEventListener('click', e => {
  const c = e.target.closest('[data-close]');
  if (c) { const s = c.closest('.sheet'); if (s) closeSheet(s.id); sfx('tap'); }
});

let toastT = null;
export function toast(msg, ms = 1800) {
  const t = $('toast'); t.innerHTML = msg; t.classList.add('on');
  clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), ms);
}

// ---------- 소리 ----------
let soundOn = true, actx = null;
export const setSound = v => { soundOn = v; if (!v) try { speechSynthesis.cancel(); } catch {} };
export const getSound = () => soundOn;
function ctx() {
  if (!actx) { try { actx = new (window.AudioContext || window.webkitAudioContext)(); } catch { actx = null; } }
  if (actx?.state === 'suspended') actx.resume();
  return actx;
}
const TONES = {
  tap: [[660, 0.05]], ok: [[660, 0.09], [880, 0.09], [1320, 0.14]], no: [[300, 0.12], [220, 0.18]],
  coin: [[988, 0.07], [1319, 0.12]], pop: [[520, 0.06], [780, 0.06], [1040, 0.1]], win: [[523, .12], [659, .12], [784, .12], [1047, .3]], lose: [[392, .15], [330, .15], [262, .3]],
  crank: [[200, 0.05], [240, 0.05], [200, 0.05], [240, 0.05]],
};
export function sfx(name) {
  if (!soundOn) return;
  const c = ctx(); if (!c) return;
  let t = c.currentTime;
  for (const [f, d] of TONES[name] || []) {
    const o = c.createOscillator(), g = c.createGain();
    o.type = 'triangle'; o.frequency.value = f;
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.18, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + d);
    o.connect(g).connect(c.destination); o.start(t); o.stop(t + d + 0.02); t += d * 0.9;
  }
}
export const canSpeak = () => 'speechSynthesis' in window;
let voices = [];
if (canSpeak()) { const lv = () => { voices = speechSynthesis.getVoices(); }; lv(); speechSynthesis.onvoiceschanged = lv; }
// speak('안녕') 또는 speak([['고양이를 골라요','ko'],['cat','en']]) — 이어서 읽기
export function speak(text, lang = 'ko') {
  if (!soundOn || !canSpeak() || !text) return;
  const list = Array.isArray(text) ? text : [[text, lang]];
  try {
    speechSynthesis.cancel();
    for (const [t, l] of list) {
      if (!t) continue;
      const u = new SpeechSynthesisUtterance(String(t).replace(/___/g, '빈칸').replace(/□/g, '네모').replace(/(\d+)\/(\d+)/g, '$2분의 $1').replace(/×/g, ' 곱하기 ').replace(/÷/g, ' 나누기 ').replace(/−/g, ' 빼기 '));
      u.lang = l === 'en' ? 'en-US' : 'ko-KR';
      const v = voices.find(v => v.lang?.startsWith(l === 'en' ? 'en' : 'ko'));
      if (v) u.voice = v;
      u.rate = l === 'en' ? 0.8 : 0.95;
      speechSynthesis.speak(u);
    }
  } catch {}
}

// ---------- 카드 ----------
export function cardHTML(id, lv = 1, { size = '', unknown = false, gone = false, thumb = '' } = {}) {
  const m = MON[id]; if (!m) return '';
  const el = ELEMENTS[m.el], rr = RARITY[m.r];
  const img = thumb === 'lazy' ? `<img data-mid="${id}" alt="" draggable="false">` : thumb ? `<img src="${thumb}" alt="" draggable="false">` : '';
  if (unknown) return `<div class="card unknown ${size}" style="--c:#b8bccb;--rc:#9aa3b5"><div class="c-top"><span>?</span><span></span></div><div class="c-img">${img || '?'}</div><div class="c-name">???</div><div class="c-stat"><span>${rr.stars}</span></div></div>`;
  const stg = m.stage >= 2 ? ` · ${m.stage}단계` : '';
  return `<div class="card r${m.r} ${size}${gone ? ' gone' : ''}" style="--c:${el.color};--rc:${rr.color}">
    <div class="c-top"><span>${el.icon} ${el.name}${stg}</span><span>${rr.stars}</span></div>
    <div class="c-img">${img}</div>
    <div class="c-name">${esc(m.name)}</div>${gone ? '<span class="gone-tag">진화함 🌟</span>' : ''}
    <div class="c-stat"><span>⚔️ <b>${cardAtk(id, lv)}</b></span><span class="c-lv">Lv${lv}</span></div></div>`;
}

// ---------- 숫자패드 ----------
export function numpad(el, { onKey }) {
  el.innerHTML = '';
  for (const k of ['1', '2', '3', '4', '5', '6', '7', '8', '9', '지움', '0', '←']) {
    const b = document.createElement('button'); b.textContent = k; b.type = 'button';
    if (k === '지움' || k === '←') b.style.fontSize = '20px';
    b.onclick = () => { sfx('tap'); onKey(k); };
    el.appendChild(b);
  }
}

export function bump(id) { const e = $(id)?.closest('.pill') || $(id); if (!e) return; e.classList.remove('bump'); void e.offsetWidth; e.classList.add('bump'); }
export const wait = ms => new Promise(r => setTimeout(r, ms));

// 한글 낱말 뒤 조사: josa('방울몽','이','가') → '방울몽이'
export function josa(word, withB, withoutB) {
  const c = String(word).charCodeAt(String(word).length - 1);
  const has = c >= 0xac00 && c <= 0xd7a3 ? (c - 0xac00) % 28 > 0 : false;
  return word + (has ? withB : withoutB);
}

// '으로/로': 받침 있으면 '으로', 없거나 ㄹ 받침이면 '로'
export function josaRo(word) {
  const c = String(word).charCodeAt(String(word).length - 1);
  const b = c >= 0xac00 && c <= 0xd7a3 ? (c - 0xac00) % 28 : 0;
  return word + (b && b !== 8 ? '으로' : '로');
}
