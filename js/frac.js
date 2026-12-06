// 글자 속 분수 '3/4'·대분수 '2 3/5' 를 세로 분수(<span class="frac"><b>분자</b><i>분모</i></span>)로 바꾼다.
// 문제·보기·힌트·해설을 innerHTML 로 넣은 뒤 그 상자에 prettyFrac(el) 또는 watchFrac(el) 를 한 번 걸면 된다.
// 건드리지 않는 곳: SVG·입력칸·스크립트·이미 바꾼 분수. 날짜(2026/12)처럼 네 자리 수가 붙은 건 바꾸지 않는다.
const SKIP = new Set(['SCRIPT', 'STYLE', 'TEXTAREA', 'INPUT', 'SELECT', 'OPTION', 'CODE', 'svg', 'SVG']);
const RE = /(^|[^\d/.])(?:(\d{1,3}) )?(\d{1,4})\/(\d{1,4})(?![\d/])/g;
const span = (n, d) => `<span class="frac"><b>${n}</b><i>${d}</i></span>`;
function skip(node) {
  for (let p = node.parentNode; p && p.nodeType === 1; p = p.parentNode) {
    if (SKIP.has(p.tagName) || p.namespaceURI === 'http://www.w3.org/2000/svg' || p.classList?.contains('frac') || p.classList?.contains('nofrac')) return true;
  }
  return false;
}
export function prettyFrac(root) {
  if (!root || typeof document === 'undefined') return;
  const tw = document.createTreeWalker(root, 4 /* NodeFilter.SHOW_TEXT */);
  const hits = [];
  for (let n = tw.nextNode(); n; n = tw.nextNode()) { RE.lastIndex = 0; if (RE.test(n.nodeValue) && !skip(n)) hits.push(n); }
  for (const n of hits) {
    const esc = n.nodeValue.replace(/[&<>]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' })[c]);
    const html = esc.replace(RE, (m, pre, w, a, b) => {
      if (a.length === 4 || b.length === 4 || b === '0') return m; // 날짜·연도 모양은 그대로
      return `${pre}${w ? `<span class="frac-w">${w}</span>` : ''}${span(a, b)}`;
    });
    const t = document.createElement('template'); t.innerHTML = html;
    n.parentNode.replaceChild(t.content, n);
  }
}
// 상자 안 내용이 바뀔 때마다 자동으로 바꾸기(화면 코드를 하나하나 고치지 않아도 되게)
export function watchFrac(root) {
  if (!root || typeof MutationObserver === 'undefined') return null;
  prettyFrac(root);
  let busy = false;
  const mo = new MutationObserver(() => { if (busy) return; busy = true; try { prettyFrac(root); } finally { mo.takeRecords(); busy = false; } });
  mo.observe(root, { childList: true, subtree: true, characterData: true });
  return mo;
}
