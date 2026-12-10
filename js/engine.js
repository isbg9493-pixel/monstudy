// wonri-engine(수학·문해 엔진)과 MKL 허브 연결 도구를 불러오는 입구
// 엔진은 다른 저장소(같은 GitHub Pages 출처)에 있다 → 주소 후보를 차례로 시도한다
import { ENGINE_URLS } from './config.js?v=20261211b';

let base = null, engineP = null, bankP = null;

async function findBase() {
  if (base) return base;
  let last = null;
  for (const u of ENGINE_URLS) {
    try { await import(u + 'index.js'); base = u; return base; } catch (e) { last = e; console.warn('[engine] 못 불러옴', u, e); }
  }
  throw last || new Error('ENGINE_LOAD');
}

// 엔진 본체 (문제·단원·위젯). 처음 부를 때 init() 과 CSS 까지 준비
export function loadEngine() {
  if (!engineP) engineP = (async () => {
    const b = await findBase();
    const E = await import(b + 'index.js');
    await E.init();
    for (const css of ['widgets/widgets.css', 'render/q.css']) {
      if (document.querySelector(`link[data-eng="${css}"]`)) continue;
      const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = b + css; l.dataset.eng = css;
      document.head.appendChild(l);
    }
    return E;
  })().catch((e) => { engineP = null; throw e; });
  return engineP;
}

// MKL 은행 연결 도구 (v1/bank-client.js)
export function loadBankClient() {
  if (!bankP) bankP = findBase().then((b) => import(b + 'bank-client.js')).catch((e) => { bankP = null; throw e; });
  return bankP;
}
