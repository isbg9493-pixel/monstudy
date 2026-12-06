// 🧭 원리 원정 화면 시뮬레이션 (jsdom) — 디딤→적용→드릴→응용→고난도를 끝까지 풀고 별사탕·MKL·진도 저장 확인
// 준비: wonri-engine 저장소를 옆 폴더에 두고 `npm i jsdom` (node_modules는 커밋하지 않음). 실행: node tools/check-wonri.mjs
import { createRequire } from 'module';
const require = createRequire(import.meta.url);
const { JSDOM } = require('jsdom');
const fs = await import('fs');
const html = fs.readFileSync(new URL('../index.html', import.meta.url),'utf8').replace(/<script[\s\S]*?<\/script>/g,'');
const dom = new JSDOM(html, { url: new URL('../index.html', import.meta.url).href, pretendToBeVisual: true });
const g = globalThis;
for (const k of ['window','document','HTMLElement','Node','localStorage','navigator','CustomEvent','Event','getComputedStyle','requestAnimationFrame','SVGElement']) { try { g[k] = dom.window[k]; } catch {} }
g.speechSynthesis = { getVoices: () => [], speak(){}, cancel(){} };
g.SpeechSynthesisUtterance = class { constructor(t){ this.text = t; } };
const { initWonri, openWonri } = await import('../js/wonri.js');
const { normalize } = await import('../js/store.js');
const stu = normalize({ name: '민준', level: 7, candy: 0 });
let earned = [];
const hub = { sid: 's07', today: () => 0, cap: () => 10, earn: async (...a) => { earned.push(a); return { reason: 'ok', got: a[1] }; } };
let saves = 0;
initWonri({ stu: () => stu, save: () => { saves++; }, refreshHud(){}, sidKey: () => 's07', hub: () => hub, cfg: async () => ({ all: true, ok: {} }) });
const $ = id => document.getElementById(id);
const sleep = ms => new Promise(r => setTimeout(r, ms));
await openWonri();
console.log('info:', $('wnInfo').textContent);
console.log('units:', [...document.querySelectorAll('.wn-unit b')].map(b=>b.textContent).join(' | '));
document.querySelector('.wn-unit').click(); await sleep(300);
console.log('steps:', $('wnSteps').textContent);
// didim
for (let i=0;i<8;i++){ const n=$('wnNext'); if(!n) break; n.disabled=false; const t=n.textContent; n.click(); await sleep(200); if(t.includes('끝')) break; }
await sleep(300);
console.log('after didim candy', stu.candy, 'pass', JSON.stringify(stu.wonri.u['e5-mix'].p));
// apply: click until right, next
async function solveCh(){ const bs=[...$('wnCh').children]; for(const b of bs){ if(b.disabled) continue; b.click(); await sleep(20); if(!$('wnNext').hidden) return; } }
for (let i=0;i<3 && $('wnCh') && document.querySelector('.wn-steps .on').dataset.k==='apply';i++){ await solveCh(); if($('wnNext').hidden) break; $('wnNext').click(); await sleep(200); }
console.log('step now', document.querySelector('.wn-steps .on')?.textContent, 'candy', stu.candy);
// drill/use
const E0 = await import(new URL('../../wonri-engine/v1/index.js', import.meta.url).href);
for (const kind of ['drill','use']) {
  const sd = E0.daySeed('e5-mix',{sid:'s07',round:0});
  const qs = kind==='drill' ? await E0.drillSet('e5-mix',{seed:sd}) : await E0.useSet('e5-mix',{seed:sd, all:true});
  for (let i=0;i<12;i++){ if(!$('wnCh')) break; const q=qs[i]; const b=[...$('wnCh').children].find(b=>E0.checkAnswer(q,b.dataset.v)); b.click(); await sleep(20); $('wnNext').click(); await sleep(150); }
  await sleep(300);
  console.log(kind, 'result:', $('wnBody').textContent.replace(/\s+/g,' ').slice(0,120));
  $('wnNx')?.click(); await sleep(400);
}
// deep
const ansBox = $('wnAns'); console.log('deep has input', !!ansBox);
// find answer from engine
const E = await import(new URL('../../wonri-engine/v1/index.js', import.meta.url).href);
const [q] = await E.deepSet('e5-mix',{all:true, seed:E.daySeed('e5-mix',{sid:'s07',round:0})});
ansBox.value = q.answer; $('wnChk').click(); await sleep(50);
$('wnW').value = '큰 두 수를 곱해야 가장 커지니까'; $('wnDone').click(); await sleep(300);
console.log('deep:', $('wnBody').textContent.replace(/\s+/g,' ').slice(0,100));
console.log('earned', JSON.stringify(earned.map(a=>[a[1],a[3]])), 'candy', stu.candy, 'daily', stu.daily.wonri);
console.log('progress', JSON.stringify(stu.wonri.u['e5-mix']));
console.log('caps', JSON.stringify(stu.caps), 'capflag', stu.wonri.u['e5-mix'].cap);
console.log('normalize roundtrip', JSON.stringify(normalize(JSON.parse(JSON.stringify(stu))).wonri.u['e5-mix'].p), JSON.stringify(normalize(JSON.parse(JSON.stringify(stu))).caps));
// ---------- 📖 문해 원정 (보기형 고난도) ----------
$('wnBack').click(); await sleep(200);
[...$('wnSubj').children].find(b => b.dataset.s === 'lit').click(); await sleep(400);
console.log('lit units:', [...document.querySelectorAll('.wn-unit b')].map(b=>b.textContent).join(' | '));
document.querySelector('.wn-unit').click(); await sleep(300);
for (let i=0;i<8;i++){ const n=$('wnNext'); if(!n) break; n.disabled=false; const t=n.textContent; n.click(); await sleep(200); if(t.includes('끝')) break; }
await sleep(300);
const LU='k5-word', sd2=E0.daySeed(LU,{sid:'s07',round:0});
const ap = await E0.applySet(LU,{seed:sd2, all:true});
for (const q of ap){ const b=[...$('wnCh').children].find(b=>E0.checkAnswer(q,b.dataset.v)); b.click(); await sleep(20); $('wnNext').click(); await sleep(200); }
for (const kind of ['drill','use']) {
  const qs = kind==='drill' ? await E0.drillSet(LU,{seed:sd2}) : await E0.useSet(LU,{seed:sd2, all:true});
  for (let i=0;i<qs.length;i++){ const q=qs[i]; const b=[...$('wnCh').children].find(b=>E0.checkAnswer(q,b.dataset.v)); b.click(); await sleep(20); $('wnNext').click(); await sleep(150); }
  await sleep(300);
  console.log('lit', kind, ':', $('wnBody').textContent.replace(/\s+/g,' ').slice(0,90));
  $('wnNx')?.click(); await sleep(400);
}
const [dq] = await E0.deepSet(LU,{seed:sd2, all:true});
[...$('wnCh').children].find(b=>E0.checkAnswer(dq,b.dataset.v)).click(); await sleep(50);
$('wnW').value = '무인 가게는 사람이 없는 가게라는 뜻이야'; $('wnDone').click(); await sleep(300);
console.log('lit deep:', $('wnBody').textContent.replace(/\s+/g,' ').slice(0,80));
console.log('earned', JSON.stringify(earned.map(a=>[a[1],a[2],a[3]])), 'caps', JSON.stringify(stu.caps));
// ---------- 1학년 기초 지도 (적용·고난도 없는 단원) ----------
$('wnBack').click(); await sleep(200);
stu.level = 3;
[...$('wnSubj').children].find(b => b.dataset.s === 'math').click(); await sleep(500);
console.log('e1 terms:', $('wnTerms').textContent, '| units:', [...document.querySelectorAll('.wn-unit b')].map(b=>b.textContent).join(' | '), '| note:', $('wnInfo').textContent.slice(-30));
document.querySelector('.wn-unit').click(); await sleep(300);
for (let i=0;i<4;i++){ const n=$('wnNext'); if(!n) break; n.disabled=false; const t=n.textContent; n.click(); await sleep(200); if(t.includes('끝')) break; }
await sleep(300);
console.log('e1 apply:', $('wnBody').textContent.replace(/\s+/g,' ').slice(0,60));
process.exit();
