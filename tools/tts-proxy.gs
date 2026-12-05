/**
 * 몽몽 카드섬 · 자연 음성 서버 (Google Apps Script)
 * ------------------------------------------------------------
 * Google Cloud Text-to-Speech(Chirp 3 HD)로 한국어·영어 음성을 만들어 돌려준다.
 * API 키는 이 스크립트 안에만 있고, 앱(GitHub Pages)에는 드러나지 않는다.
 *
 * [설치]
 * 1) script.google.com → 새 프로젝트 → 이 파일 내용을 Code.gs에 통째로 붙여 넣기
 * 2) 프로젝트 설정(톱니) → 스크립트 속성 추가
 *      TTS_API_KEY  : Google Cloud TTS API 키 (배움마을에서 쓰던 키 그대로)
 *      MM_TOKEN     : 아무 영문·숫자 (앱 config.js의 TTS.token과 같게)  ※ 선택
 *      DAILY_LIMIT  : 하루 최대 글자 수 (없으면 30000)                   ※ 선택
 * 3) 편집기에서 setup 함수를 한 번 실행 → 권한 허용
 * 4) 배포 → 새 배포 → 유형: 웹 앱 → 실행: 나 / 액세스: 모든 사용자 → 배포
 * 5) 나온 웹 앱 주소(…/exec)를 앱 js/config.js 의 TTS.url 에 넣기
 *
 * [요금] 같은 문장은 한 번만 만들고 캐시(6시간)+드라이브(영구)에 저장해 다시 쓴다.
 *        Chirp 3 HD는 매달 100만 글자까지 무료, 그 뒤 100만 글자당 약 30달러.
 *        DAILY_LIMIT을 넘으면 그날은 앱이 기기 기본 음성으로 바뀐다.
 */
const VOICES = ['Aoede', 'Kore', 'Leda', 'Zephyr', 'Callirrhoe', 'Despina', 'Sulafat', 'Puck', 'Charon', 'Fenrir', 'Orus'];
const DEFAULT_VOICE = 'Aoede';
const LANGS = { ko: 'ko-KR', en: 'en-US' };

function setup() {
  folder_();
  Logger.log(PropertiesService.getScriptProperties().getProperty('TTS_API_KEY') ? 'TTS_API_KEY 확인됨' : 'TTS_API_KEY를 스크립트 속성에 넣어 주세요');
}

/** GET ?q=[["ko","안녕"],["en","apple"]]&v=Aoede&k=토큰  →  {ok, audio:{"ko|안녕":"base64…"}, error} */
function doGet(e) {
  const p = (e && e.parameter) || {};
  let out;
  try { out = handle_(p); } catch (err) { out = { ok: false, audio: {}, error: String(err && err.message || err) }; }
  return ContentService.createTextOutput(JSON.stringify(out)).setMimeType(ContentService.MimeType.JSON);
}

function handle_(p) {
  const props = PropertiesService.getScriptProperties();
  const key = props.getProperty('TTS_API_KEY');
  if (!key) return { ok: false, audio: {}, error: 'no key' };
  const token = props.getProperty('MM_TOKEN');
  if (token && p.k !== token) return { ok: false, audio: {}, error: 'bad token' };
  if (!p.q) return { ok: true, audio: {}, voices: VOICES };
  const voice = VOICES.indexOf(p.v) >= 0 ? p.v : DEFAULT_VOICE;
  let list = [];
  try { list = JSON.parse(p.q); } catch (err) { return { ok: false, audio: {}, error: 'bad q' }; }
  const seen = {};
  list = (Array.isArray(list) ? list : [])
    .map(function (x) { return [LANGS[x && x[0]] ? x[0] : 'ko', String(x && x[1] || '').trim()]; })
    .filter(function (x) { const k = x[0] + '|' + x[1]; if (!x[1] || x[1].length > 300 || seen[k]) return false; seen[k] = 1; return true; })
    .slice(0, 15);
  return synth_(list, voice, key, props);
}

function hash_(s) {
  return Utilities.computeDigest(Utilities.DigestAlgorithm.MD5, s, Utilities.Charset.UTF_8)
    .map(function (b) { return ('0' + (b & 0xFF).toString(16)).slice(-2); }).join('');
}
function folder_() {
  const props = PropertiesService.getScriptProperties();
  const id = props.getProperty('TTS_FOLDER_ID');
  if (id) { try { return DriveApp.getFolderById(id); } catch (e) { } }
  const f = DriveApp.createFolder('몽몽카드섬_음성');
  props.setProperty('TTS_FOLDER_ID', f.getId());
  return f;
}
// 한국어 Chirp 음성은 쉼표 쉼이 약해서 마침표로 바꿔 또박또박 읽게 함
function prep_(lang, t) {
  t = String(t).replace(/\s+/g, ' ').trim();
  return lang === 'ko' ? t.replace(/,\s*/g, '. ') : t;
}

function synth_(list, voice, key, props) {
  const out = {};
  if (!list.length) return { ok: true, audio: out };
  const cache = CacheService.getScriptCache();
  const id = {};
  list.forEach(function (x) { id[x[0] + '|' + x[1]] = hash_(voice + '|' + x[0] + '|' + x[1]); });
  const keys = Object.keys(id);

  // 1) 캐시
  const got = cache.getAll(keys.map(function (k) { return id[k]; }));
  let miss = keys.filter(function (k) { const v = got[id[k]]; if (v) { out[k] = v; return false; } return true; });
  if (!miss.length) return { ok: true, audio: out };

  // 2) 드라이브
  const folder = folder_(), toCache = {};
  const found = {};
  try {
    const it = folder.searchFiles(miss.map(function (k) { return 'title = "' + id[k] + '.mp3"'; }).join(' or '));
    while (it.hasNext()) { const f = it.next(); found[f.getName()] = f; }
  } catch (e) { }
  miss = miss.filter(function (k) {
    const f = found[id[k] + '.mp3']; if (!f) return true;
    const b64 = Utilities.base64Encode(f.getBlob().getBytes());
    out[k] = b64; if (b64.length < 95000) toCache[id[k]] = b64;
    return false;
  });

  // 3) 하루 한도 확인 후 API
  let error = '';
  if (miss.length) {
    const limit = Number(props.getProperty('DAILY_LIMIT')) || 30000;
    const today = Utilities.formatDate(new Date(), 'Asia/Seoul', 'yyyy-MM-dd');
    const used = JSON.parse(props.getProperty('USAGE') || '{}');
    const need = miss.reduce(function (a, k) { return a + k.length; }, 0);
    if ((used[today] || 0) + need > limit) {
      error = 'daily limit';
    } else {
      const reqs = miss.map(function (k) {
        const lang = k.slice(0, 2), text = k.slice(3);
        return {
          url: 'https://texttospeech.googleapis.com/v1/text:synthesize?key=' + encodeURIComponent(key),
          method: 'post', contentType: 'application/json', muteHttpExceptions: true,
          payload: JSON.stringify({
            input: { text: prep_(lang, text) },
            voice: { languageCode: LANGS[lang], name: LANGS[lang] + '-Chirp3-HD-' + voice },
            audioConfig: { audioEncoding: 'MP3' }
          })
        };
      });
      let billed = 0;
      UrlFetchApp.fetchAll(reqs).forEach(function (r, i) {
        const k = miss[i];
        if (r.getResponseCode() !== 200) { error = 'TTS ' + r.getResponseCode() + ': ' + r.getContentText().slice(0, 160); return; }
        const b64 = JSON.parse(r.getContentText()).audioContent; if (!b64) return;
        billed += k.length - 3;
        out[k] = b64; if (b64.length < 95000) toCache[id[k]] = b64;
        try { folder.createFile(Utilities.newBlob(Utilities.base64Decode(b64), 'audio/mpeg', id[k] + '.mp3')); } catch (e) { }
      });
      const lock = LockService.getScriptLock();
      if (billed && lock.tryLock(3000)) {
        try {
          const u = JSON.parse(props.getProperty('USAGE') || '{}');
          u[today] = (u[today] || 0) + billed;
          Object.keys(u).sort().slice(0, -40).forEach(function (d) { delete u[d]; });
          props.setProperty('USAGE', JSON.stringify(u));
        } finally { lock.releaseLock(); }
      }
    }
  }
  if (Object.keys(toCache).length) { try { cache.putAll(toCache, 21600); } catch (e) { } }
  return { ok: true, audio: out, error: error };
}
