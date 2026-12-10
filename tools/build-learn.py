# 배움 숲(learn.html) 만들기: python3 tools/build-learn.py
# learn/src 의 원본(Index·Core·Literacy·Gym·Think·Life)을 합치고,
# Apps Script 서버 호출(google.script.run)을 js/learn-bridge.js 로 바꿔 끼운다.
import pathlib, re

ROOT = pathlib.Path(__file__).resolve().parent.parent
SRC = ROOT / 'learn' / 'src'

index = (SRC / 'Index.html').read_text(encoding='utf-8')
head, body = index.split('<body>', 1)
head = head.replace('<base target="_top">\n', '').replace('<base target="_top">', '')
head = head.replace('<head>', '<head>\n<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover, user-scalable=no">\n<title>배움 숲</title>', 1)

SHIM = r'''<script>
/* Apps Script 대신: google.script.run 호출을 learn-bridge.js 로 넘긴다 */
window.__bridgeReady = new Promise(function (r) { window.__bridgeResolve = r; });
(function () {
  function runner(ok, fail) {
    return new Proxy({}, { get: function (_, p) {
      if (p === 'withSuccessHandler') return function (f) { return runner(f, fail); };
      if (p === 'withFailureHandler') return function (f) { return runner(ok, f); };
      return function () {
        var args = Array.prototype.slice.call(arguments);
        window.__bridgeReady.then(function (b) {
          if (!b[p]) throw new Error('여기서는 쓸 수 없는 기능이에요.');
          return b[p].apply(null, args);
        }).then(function (v) { ok && ok(v); }, function (e) { fail && fail(e); });
      };
    } });
  }
  window.google = { script: { run: runner() } };
})();
</script>
'''

BOOT = r'''<button id="mmBack" onclick="window.__mmClose && window.__mmClose()" aria-label="섬으로 돌아가기">🏝️ 섬으로</button>
<style>
#mmBack{position:fixed;right:14px;bottom:calc(14px + env(safe-area-inset-bottom,0px));z-index:9999;font:700 17px/1 'Jua',sans-serif;
  padding:12px 16px;border-radius:18px;border:3px solid #1b1f3b;background:#ffd451;color:#1b1f3b;box-shadow:0 4px 0 #1b1f3b;cursor:pointer}
#mmBack:active{transform:translateY(3px);box-shadow:0 1px 0 #1b1f3b}
</style>
<script type="module" src="js/learn-bridge.js"></script>
<script>
Voice.init();
/* 학습자 고르기 화면 없이 지금 섬에 들어온 친구로 바로 시작 */
(function () {
  var orig = renderStart;
  renderStart = async function () { await orig(); if (App.learners && App.learners.length) chooseLearner(0); };
  renderStart();
})();
</script>
'''

THEME = '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Jua&display=swap">\n<link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/static/pretendard.min.css">\n<link rel="stylesheet" href="learn/theme.css">\n'
head = head.replace('</head>', THEME + '</head>')
BUDDY = '<div id="mmBuddy" hidden><img alt=""><div class="bubble"></div></div><div id="mmGain"></div>\n'
parts = [head, '<body>\n' + BUDDY + '<div id="app"><div class="loading">배움 숲을 여는 중…</div></div>\n', SHIM]
for name in ['Core', 'Literacy', 'Gym', 'Think', 'Life']:
    parts.append((SRC / f'{name}.html').read_text(encoding='utf-8'))
parts.append(BOOT)
parts.append('</body>\n</html>\n')
out = '\n'.join(parts)
out = out.replace('깨봉식 ', '').replace('깨봉', '')
out = out.replace('배움마을을 여는 중', '배움 숲을 여는 중').replace('의 배움마을', '의 배움 숲').replace('<h1>배움마을</h1>', '<h1>배움 숲</h1>')
(ROOT / 'learn.html').write_text(out, encoding='utf-8')
print('learn.html', len(out), 'chars')
