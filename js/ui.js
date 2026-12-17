// 공용 UI 도구 — 시트, 토스트, 음성, 효과음, 카드 DOM, 숫자패드
import { MON } from './mons.js?v=20261217a';
import { ELEMENTS, RARITY } from './levels.js?v=20261217a';
import { cardAtk } from './battle.js?v=20261217a';
import * as V from './voice.js?v=20261217a';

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
export const setSound = v => { soundOn = v; V.setVoiceSound(v); };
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
  step: [[880, 0.04]], merge: [[660, 0.05], [990, 0.05], [1320, 0.09]], fall: [[523, 0.1], [392, 0.1], [294, 0.12], [196, 0.25]],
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
export const canSpeak = () => 'speechSynthesis' in window || V.hasCloud();
// speak('안녕') 또는 speak([['고양이를 골라요','ko'],['cat','en']]) — 이어서 읽기 (자연 음성 → 기기 음성)
export function speak(text, lang = 'ko') {
  if (!soundOn || !text) return;
  V.speak(Array.isArray(text) ? text : [[text, lang]]);
}
export const prefetchSpeech = list => V.prefetch(list);
export const stopSpeech = () => V.stop();

// ---------- 카드 ----------
export function cardHTML(id, lv = 1, { size = '', unknown = false, gone = false, thumb = '' } = {}) {
  const m = MON[id]; if (!m) return '';
  const el = ELEMENTS[m.el], rr = RARITY[m.r];
  // 그림: 그림판에서 자른 그림(m.img). 'lazy' = 화면에 보일 때 불러오기 (도감 600장)
  const src = thumb && thumb !== 'lazy' ? thumb : m.img;
  const img = src ? `<img src="${src}" alt=""${thumb === 'lazy' ? ' loading="lazy"' : ''} draggable="false">` : '';
  // 못 만난 카드: 그림자(실루엣)만 보여 줌 — 어떤 친구일지 궁금하게
  if (unknown) return `<div class="card unknown ${size}" style="--c:${el.color};--rc:#9aa3b5"><div class="c-top"><span>${el.icon}</span><span>${rr.stars}</span></div><div class="c-img sil">${img || '?'}</div><div class="c-name">???</div><div class="c-stat"><span>${rr.stars}</span></div></div>`;
  const stg = m.stage >= 2 ? (m.r === 6 ? (m.stage === 2 ? ' · 각성' : ' · 초월') : ` · ${m.stage}단계`) : '';
  // 단계 꾸미기: 2단계 ✨ 반짝이, 3단계 👑 왕관, 레전드는 금빛 배경
  const deco = m.stage === 3 ? '<i class="c-deco">👑</i>' : m.stage === 2 ? '<i class="c-deco">✨</i>' : '';   // 레전드는 성급 칸에 👑 이 있어서 따로 안 붙임
  return `<div class="card r${m.r} st${m.r === 6 ? 0 : m.stage} ${size}${gone ? ' gone' : ''}" style="--c:${el.color};--rc:${rr.color}">
    <div class="c-top"><span>${el.icon} ${el.name}${stg}</span><span>${rr.stars}</span></div>
    <div class="c-img">${img}${deco}</div>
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
