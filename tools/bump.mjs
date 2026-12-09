// 버전 올리기: node tools/bump.mjs [버전]
// GitHub Pages 는 파일을 10분쯤 기억해서, 고친 파일과 옛 파일이 섞여 열리면 오류가 난다.
// → html 의 css·js 주소와 js 안의 모든 상대 import 뒤에 같은 ?v=버전 을 붙여, 고치면 한꺼번에 새 주소가 되게 한다.
// 버전을 안 주면 오늘 날짜 + 글자(a, b, c…)로 저절로 올린다. 푸시 전에 한 번 돌리면 끝.
import { readFileSync, writeFileSync, readdirSync, statSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');
const HTML = ['index.html', 'teacher.html', 'setup.html'];
const walk = d => readdirSync(d).flatMap(f => { const p = join(d, f); return statSync(p).isDirectory() ? walk(p) : p.endsWith('.js') ? [p] : []; });

const cur = (readFileSync(join(ROOT, 'index.html'), 'utf8').match(/js\/app\.js\?v=([0-9a-z]+)/) || [])[1] || '';
const d = new Date(), day = `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, '0')}${String(d.getDate()).padStart(2, '0')}`;
const next = process.argv[2] || (cur.startsWith(day) ? day + String.fromCharCode(Math.min(122, (cur.charCodeAt(8) || 96) + 1)) : day + 'a');

let n = 0;
const tag = spec => spec.replace(/\?v=[0-9a-z]+$/, '') + '?v=' + next;
for (const f of walk(join(ROOT, 'js'))) {
  const s = readFileSync(f, 'utf8');
  // from './x.js' · import './x.js' · import('./x.js') — 상대 주소(./ ../)만
  const t = s.replace(/(\bfrom\s*|\bimport\s*\(?\s*)(['"])(\.{1,2}\/[^'"]+?\.js)(\?v=[0-9a-z]+)?\2/g, (m, a, q, spec) => `${a}${q}${tag(spec)}${q}`);
  if (t !== s) { writeFileSync(f, t); n++; }
}
for (const h of HTML) {
  const p = join(ROOT, h), s = readFileSync(p, 'utf8');
  const t = s
    .replace(/(src|href)="((?:js|css)\/[^"?]+\.(?:js|css))(\?v=[0-9a-z]+)?"/g, (m, a, u) => `${a}="${u}?v=${next}"`)
    .replace(/(\bfrom\s*|\bimport\s*\(?\s*)(['"])(\.\/js\/[^'"]+?\.js)(\?v=[0-9a-z]+)?\2/g, (m, a, q, spec) => `${a}${q}${tag(spec)}${q}`);
  if (t !== s) { writeFileSync(p, t); n++; }
}
console.log(`버전 ${cur || '(없음)'} → ${next} · 파일 ${n}개 고침`);
