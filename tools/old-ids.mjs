// 예전 몽몽이 카드 번호 → 그림판 판 번호 표 만들기 (한 번 쓰고 mons.js OLD_ID 에 붙여 넣음)
// 사용: node tools/old-ids.mjs /home/claude/work/oldmons.json
import fs from 'fs';
const { MONS } = await import('../js/mons.js');
const { old, OLD_ID: first } = JSON.parse(fs.readFileSync(process.argv[2], 'utf8'));
const lines = {};
for (const m of MONS) if (m.stage <= 1) (lines[m.el + ':' + m.r] ||= []).push(m.line);
const seen = {}, map = {};
const oldLines = [...new Set(old.map(([id, el, r]) => id.split('_')[0] + '|' + el + '|' + r))];
const lineMap = {};
for (const k of oldLines) {
  const [base, el, r] = k.split('|');
  const cand = lines[el + ':' + r] || lines[el + ':' + (r == 6 ? 6 : Math.min(5, +r))];
  const i = (seen[el + r] = (seen[el + r] ?? -1) + 1);
  lineMap[base] = cand[i % cand.length];
}
for (const [id, el, r, stage] of old) {
  const base = id.split('_')[0], nl = lineMap[base];
  map[id] = r == 6 ? nl : stage <= 1 ? nl : `${nl}_${stage}`;
}
for (const [a, b] of Object.entries(first)) map[a] = map[b];
const ids = new Set(MONS.map(m => m.id));
const bad = Object.entries(map).filter(([, v]) => !ids.has(v));
if (bad.length) { console.error('bad', bad); process.exit(1); }
console.log(JSON.stringify(map));
