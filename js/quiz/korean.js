// 국어 문제 — 한글 깨치기(첫소리·모음·글자 만들기·유창성)부터 소리와 글자, 문장 부호, 띄어쓰기, 마음 말,
// 맞춤법, 속담·사자성어, 글 읽기(지문 + 사실·추론·비판 문항)까지. 새 문항 데이터는 korean-bank.js
import { pick, shuffle, choices } from './util.js?v=20261220a';
import { FLUENT, VOWEL_SOUND, CONS_NAME, SOUND_SPELL, PUNCT, SPACING, FEELING, TALK, CTXWORD, SPELL2, FACT, FIGURE, AGREE, PROVERB2, PASSAGES } from './korean-bank.js?v=20261220a';

const PIC = [ // [낱말, 그림, 첫소리]
  ['고양이', '🐱', 'ㄱ'], ['기차', '🚆', 'ㄱ'], ['나비', '🦋', 'ㄴ'], ['나무', '🌳', 'ㄴ'], ['다람쥐', '🐿️', 'ㄷ'], ['달', '🌙', 'ㄷ'],
  ['라면', '🍜', 'ㄹ'], ['모자', '🧢', 'ㅁ'], ['물고기', '🐟', 'ㅁ'], ['바나나', '🍌', 'ㅂ'], ['비행기', '✈️', 'ㅂ'], ['사과', '🍎', 'ㅅ'],
  ['사자', '🦁', 'ㅅ'], ['오리', '🦆', 'ㅇ'], ['우유', '🥛', 'ㅇ'], ['자동차', '🚗', 'ㅈ'], ['치즈', '🧀', 'ㅊ'], ['코끼리', '🐘', 'ㅋ'],
  ['토끼', '🐰', 'ㅌ'], ['포도', '🍇', 'ㅍ'], ['하마', '🦛', 'ㅎ'], ['호랑이', '🐯', 'ㅎ'], ['거미', '🕷️', 'ㄱ'], ['소', '🐮', 'ㅅ'],
];
const JA = 'ㄱㄴㄷㄹㅁㅂㅅㅇㅈㅊㅋㅌㅍㅎ'.split('');
const CHO = 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ'.split('');
const JUNG = 'ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ'.split('');
const syl = (c, v) => String.fromCharCode(0xac00 + (CHO.indexOf(c) * 21 + JUNG.indexOf(v)) * 28);

// 받침 낱말 [바른 글자, 틀린 글자들, 그림]
const BAT = [
  ['깃발', ['깃빨', '긷발', '깁발'], '🚩'], ['옷', ['옫', '옺', '옻'], '👕'], ['꽃', ['꼿', '꽅', '꼳'], '🌸'], ['밭', ['밧', '받', '밮'], '🥬'],
  ['부엌', ['부억', '부얶', '부엇'], '🍳'], ['낮', ['낫', '낟', '낯'], '☀️'], ['무릎', ['무릅', '무릇', '무르'], '🦵'], ['앞', ['압', '앖', '아프'], '⬆️'],
  ['젓가락', ['젇가락', '접가락', '젔가락'], '🥢'], ['햇볕', ['햇볃', '햇벼', '해볕'], '🌞'], ['닭', ['닥', '달', '닦'], '🐔'], ['읽다', ['익다', '일다', '읽따'], '📖'],
];
// 반대말·흉내말
const OPP = [['크다', '작다'], ['길다', '짧다'], ['높다', '낮다'], ['무겁다', '가볍다'], ['뜨겁다', '차갑다'], ['밝다', '어둡다'], ['넓다', '좁다'], ['빠르다', '느리다'], ['많다', '적다'], ['깊다', '얕다'], ['기쁘다', '슬프다'], ['열다', '닫다']];
const MIM = [ // [상황, 흉내말, 오답]
  ['토끼가 ___ 뛰어요.', '깡충깡충', ['어슬렁어슬렁', '엉금엉금', '둥실둥실']], ['거북이가 ___ 기어가요.', '엉금엉금', ['깡충깡충', '훨훨', '쌩쌩']],
  ['나비가 ___ 날아가요.', '훨훨', ['뒤뚱뒤뚱', '엉금엉금', '쿵쿵']], ['오리가 ___ 걸어요.', '뒤뚱뒤뚱', ['훨훨', '쌩쌩', '반짝반짝']],
  ['별이 ___ 빛나요.', '반짝반짝', ['쿵쾅쿵쾅', '뒤뚱뒤뚱', '꿀꺽꿀꺽']], ['비가 ___ 내려요.', '주룩주룩', ['깡충깡충', '데굴데굴', '살금살금']],
  ['공이 ___ 굴러가요.', '데굴데굴', ['훨훨', '주룩주룩', '엉금엉금']], ['고양이가 ___ 다가와요.', '살금살금', ['쿵쾅쿵쾅', '훨훨', '뒤뚱뒤뚱']],
];
// 맞춤법 [문장, 정답, 오답들, 설명]
const SPELL = [
  ['숙제를 다 하면 놀아도 ___.', '돼', ['되', '대', '데'], "'되어'가 줄면 '돼' — 되어도 → 돼도"],
  ['훌륭한 사람이 ___ 싶어요.', '되고', ['돼고', '대고', '데고'], "'되어고'는 말이 안 되니 '되고'"],
  ['밥을 ___ 먹었어요.', '안', ['않', '않은', '안은'], "'안'은 '아니'의 준말 — 안 먹다"],
  ['나는 울지 ___.', '않았다', ['안았다', '안했다', '않했다'], "'-지 않다'로 쓸 때는 '않'"],
  ['___ 일인지 모르겠어.', '웬', ['왠', '웨', '왜인'], "'어찌 된'이란 뜻은 '웬', '왠지'만 '왠'"],
  ['___지 기분이 좋아.', '왠', ['웬', '외', '왜'], "'왜인지'가 줄어든 말은 '왠지'"],
  ['감기가 빨리 ___.', '나았다', ['낳았다', '났았다', '낫았다'], "병이 좋아지는 건 '낫다 → 나았다'"],
  ['강아지가 새끼를 ___.', '낳았다', ['나았다', '낫았다', '났았다'], "아기를 세상에 내놓는 건 '낳다'"],
  ['문을 ___ 들어가요.', '열고', ['열구', '열거', '얼고'], "'열다'에 '-고'가 붙어 '열고'"],
  ['친구에게 선물을 ___.', '줬다', ['줫다', '쥤다', '줏다'], "'주었다'가 줄면 '줬다'"],
  ['오늘은 날씨가 ___.', '맑다', ['막다', '말다', '맑따'], "겹받침 ㄺ — '맑다'"],
  ['어제 영화를 ___.', '봤다', ['밧다', '봣다', '바따'], "'보았다'가 줄면 '봤다'"],
];
const PROVERB = [
  ['가는 말이 고와야 오는 말이 곱다', '내가 남에게 잘해야 남도 나에게 잘한다', ['말은 빨리 달릴수록 좋은 말이다', '고운 말은 돈을 주고 사야 한다', '말은 많이 할수록 더 좋아진다']],
  ['낮말은 새가 듣고 밤말은 쥐가 듣는다', '아무도 안 듣는 곳에서도 말조심해야 한다', ['동물은 사람보다 귀가 훨씬 밝다', '새와 쥐는 사이좋은 친구이다', '밤에는 조용히 해야 잠을 잔다']],
  ['소 잃고 외양간 고친다', '일이 잘못된 뒤에 손을 써도 소용없다', ['집은 때마다 자주 고쳐야 한다', '소는 정성을 들여 키워야 한다', '부지런한 사람이 성공한다']],
  ['티끌 모아 태산', '작은 것도 모이면 큰 것이 된다', ['먼지는 그때그때 치워야 한다', '높은 산은 오르기 힘들다', '물건을 모으는 일은 어렵다']],
  ['백지장도 맞들면 낫다', '쉬운 일도 함께하면 더 쉽다', ['종이는 가볍다', '혼자 하는 게 낫다', '종이를 아껴 써야 한다']],
  ['세 살 버릇 여든까지 간다', '어릴 때 버릇은 고치기 어렵다', ['나이가 들면 버릇이 생긴다', '세 살은 어리다', '여든까지 살아야 한다']],
  ['원숭이도 나무에서 떨어진다', '잘하는 사람도 실수할 때가 있다', ['원숭이는 나무를 잘 탄다', '나무는 위험하다', '높은 곳에 오르면 안 된다']],
  ['발 없는 말이 천 리 간다', '말은 순식간에 멀리 퍼진다', ['먼 길은 걸어서 가야 한다', '말에게는 발이 필요 없다', '천 리는 아주 먼 거리이다']],
  ['우물 안 개구리', '넓은 세상을 모르는 사람', ['집에만 있는 개구리', '노래를 잘 부르는 사람', '물놀이를 좋아하는 사람']],
  ['등잔 밑이 어둡다', '가까이 있는 것을 오히려 잘 모른다', ['어두운 곳에서는 불을 켜야 한다', '밤이 되면 어디든지 어둡다', '등잔은 아주 오래된 물건이다']],
];
const IDIOM = [ // 사자성어·관용어 [말, 뜻, 오답, 단계]
  ['일석이조', '한 가지 일로 두 가지 이득을 봄', ['새 두 마리를 정성껏 기름', '두 사람이 힘을 하나로 합침', '돌을 두 번 던져야 맞음'], 7],
  ['작심삼일', '결심이 오래가지 못함', ['사흘 동안 열심히 함', '마음이 착함', '세 번 생각함'], 7],
  ['동문서답', '묻는 말에 엉뚱한 대답을 함', ['동쪽 문으로 나가 버림', '질문을 아주 잘함', '대답을 매우 빨리 함'], 7],
  ['유비무환', '미리 준비하면 걱정이 없음', ['준비물이 하나도 없음', '걱정이 많아 잠을 못 잠', '비가 오면 걱정이 생김'], 7],
  ['손이 크다', '씀씀이가 넉넉하고 크다', ['손이 실제로 아주 크다', '누구보다 힘이 세다', '맡은 일을 잘한다'], 7],
  ['발이 넓다', '아는 사람이 많다', ['발이 크다', '걸음이 빠르다', '여행을 많이 한다'], 7],
  ['십중팔구', '거의 대부분', ['열 개 중 하나', '여덟 번 실패함', '아홉 번 도전함'], 8],
  ['어부지리', '둘이 다투는 사이 다른 사람이 이득을 봄', ['어려울 때 서로서로 도와줌', '어부가 물고기를 많이 잡음', '바다에서 열심히 일을 함'], 8],
  ['청출어람', '제자가 스승보다 나음', ['파란색이 가장 좋음', '쪽빛 옷을 입음', '스승을 존경함'], 8],
  ['다다익선', '많으면 많을수록 좋음', ['착한 일을 많이 함', '적으면 적을수록 좋음', '서두르면 일을 그르침'], 8],
  ['입이 무겁다', '말을 함부로 옮기지 않는다', ['음식을 아주 많이 먹는다', '입이 아파 말을 못 한다', '말을 느리게 하는 편이다'], 8],
  ['눈코 뜰 새 없다', '정신없이 바쁘다', ['졸리다', '눈이 아프다', '냄새를 못 맡는다'], 8],
];
const HONOR = [ // 높임
  ['할머니께서 ___.', '주무신다', ['잔다', '자요', '잡니다'], "'자다'의 높임은 '주무시다'"],
  ['(선생님께) 숙제를 다 ___.', '했습니다', ['했어', '했니', '했지'], '웃어른께는 끝맺음도 높여 말해요'],
  ['할머니, 이것 좀 ___.', '드세요', ['먹어', '먹어라', '먹을래'], "'먹다'의 높임은 '드시다'"],
  ['아버지께서 회사에 ___.', '계신다', ['있다', '있어', '있니'], "사람이 '있다'의 높임은 '계시다'"],
  ['할아버지의 ___는 일흔 살이시다.', '연세', ['나이', '살', '나잇살'], "'나이'의 높임은 '연세'"],
  ['선생님, 어머니께서 이 편지를 선생님께 ___ 했어요.', '드리라고', ['주라고', '줘라고', '주래'], "웃어른께 주는 것은 '드리다'"],
  ['할머니께서 몸이 ___ 병원에 가셨다.', '편찮으셔서', ['아파서', '아프고', '아팠어서'], "'아프다'의 높임은 '편찮으시다'"],
  ['교장 선생님 ___ 말씀이 있겠습니다.', '께서', ['이', '가', '한테'], "높일 사람 뒤에는 '께서'"],
  ['아버지께서 진지를 ___.', '잡수신다', ['먹는다', '먹어', '먹니'], "'먹다'의 높임은 '잡수시다·드시다'"],
  ['할아버지, ___ 있으세요?', '댁에', ['집에', '집이', '댁이'], "'집'의 높임은 '댁'"],
  ['선생님, 생신 축하 ___.', '드려요', ['줘요', '해', '줄게요'], "'주다'의 높임은 '드리다'"],
];


// 받침 있는 글자 만들기 (초성 + 중성 + 받침)
const JONG = ['', 'ㄱ', 'ㄲ', 'ㄳ', 'ㄴ', 'ㄵ', 'ㄶ', 'ㄷ', 'ㄹ', 'ㄺ', 'ㄻ', 'ㄼ', 'ㄽ', 'ㄾ', 'ㄿ', 'ㅀ', 'ㅁ', 'ㅂ', 'ㅄ', 'ㅅ', 'ㅆ', 'ㅇ', 'ㅈ', 'ㅊ', 'ㅋ', 'ㅌ', 'ㅍ', 'ㅎ'];
const syl3 = (c, v, j) => String.fromCharCode(0xac00 + (CHO.indexOf(c) * 21 + JUNG.indexOf(v)) * 28 + JONG.indexOf(j));
const others = (arr, x, n) => shuffle(arr.filter(y => y !== x)).slice(0, n);

// ---------- 한글 깨치기 ----------
function firstSound() {
  const p = pick(PIC);
  return { text: '이 그림의 이름은 어떤 소리로 시작할까요?', say: p[0], lang: 'ko', big: p[1], ...choices(p[2], JA.filter(x => x !== p[2])), explain: `${p[0]} — 첫소리는 ${p[2]}` };
}
function readPick() {
  const p = pick(PIC);
  const wrong = shuffle(PIC.filter(x => x[0] !== p[0])).slice(0, 5).map(x => x[1]);
  return { text: `'${p[0]}' 그림을 찾아요`, sayAfter: p[0], lang: 'ko', ...choices(p[1], wrong), bigChoices: true, explain: `${p[0]} ${p[1]}` };
}
function vowel() { // 소리를 듣고 모음자 고르기
  const v = pick(VOWEL_SOUND);
  return { text: '들리는 소리의 모음자는?', say: v[0], lang: 'ko', big: '🔊', ...choices(v[1], VOWEL_SOUND.map(x => x[1])), explain: `'${v[0]}'의 모음자는 ${v[1]}` };
}
function consName() { // 자음자 이름
  const c = pick(CONS_NAME);
  const rev = Math.random() < 0.5;
  if (rev) return { text: `자음자 ${c[1]}의 이름은?`, big: c[1], ...choices(c[0], others(CONS_NAME, c, 6).map(x => x[0])), sayAfter: c[0], lang: 'ko', explain: `${c[1]} — ${c[0]}` };
  return { text: `'${c[0]}'은 어떤 자음자일까요?`, say: c[0], lang: 'ko', ...choices(c[1], others(CONS_NAME, c, 6).map(x => x[1])), explain: `${c[0]} — ${c[1]}` };
}
function makeSyl() {
  const c = pick('ㄱㄴㄷㄹㅁㅂㅅㅇㅈㅊㅋㅌㅍㅎ'.split('')), v = pick('ㅏㅑㅓㅕㅗㅛㅜㅠㅡㅣㅐㅔ'.split(''));
  const ans = syl(c, v);
  const wrong = [syl(c, pick('ㅏㅓㅗㅜㅡㅣ'.split('').filter(x => x !== v))), syl(pick('ㄱㄴㄷㅁㅂㅅ'.split('').filter(x => x !== c)), v), syl(c, v === 'ㅑ' ? 'ㅏ' : 'ㅑ'), syl(c, v === 'ㅕ' ? 'ㅓ' : 'ㅕ')];
  return { text: `${c} + ${v} = ?`, sayAfter: ans, lang: 'ko', big: `${c}+${v}`, ...choices(ans, wrong), explain: `${c}과 ${v}를 합치면 '${ans}'` };
}
function batSyl() { // 초성 + 중성 + 받침
  const c = pick('ㄱㄴㄷㅁㅂㅅㅇㅈㅎ'.split('')), v = pick('ㅏㅓㅗㅜㅡㅣ'.split('')), j = pick(['ㄱ', 'ㄴ', 'ㄹ', 'ㅁ', 'ㅂ', 'ㅇ', 'ㅅ']);
  const ans = syl3(c, v, j);
  const jw = pick(['ㄱ', 'ㄴ', 'ㄹ', 'ㅁ', 'ㅂ', 'ㅇ'].filter(x => x !== j));
  const wrong = [syl(c, v), syl3(c, v, jw), syl3(c, pick('ㅏㅓㅗㅜ'.split('').filter(x => x !== v)), j), syl3(pick('ㄱㄴㄷㅁㅂ'.split('').filter(x => x !== c)), v, j)];
  return { text: `${c} + ${v} + 받침 ${j} = ?`, big: `${c}+${v}+${j}`, sayAfter: ans, lang: 'ko', ...choices(ans, wrong), explain: `받침까지 합치면 '${ans}'` };
}
function wordPic() { // 글자를 읽고 그림 찾기 (유창성)
  const w = pick(FLUENT);
  return { text: `'${w[0]}' 그림을 찾아요`, sub: '글자를 소리 내어 읽어 봐요', ...choices(w[1], others(FLUENT, w, 5).map(x => x[1]).filter(x => x !== w[1])), bigChoices: true, sayAfter: w[0], lang: 'ko', explain: `${w[0]} ${w[1]}` };
}
function picWord() { // 그림 보고 바르게 쓴 낱말 (한 글자만 다른 오답)
  const w = pick(FLUENT);
  return { text: '그림의 이름을 바르게 쓴 것은?', big: w[1], ...choices(w[0], w[2]), sayAfter: w[0], lang: 'ko', explain: `바른 글자는 '${w[0]}'` };
}
function batchim() {
  const b = pick(BAT);
  return { text: '그림에 맞게 바르게 쓴 낱말은?', big: b[2], ...choices(b[0], b[1]), sayAfter: b[0], lang: 'ko', explain: `바른 글자는 '${b[0]}'` };
}

// ---------- 낱말과 문장 ----------
function opposite() {
  const o = pick(OPP), rev = Math.random() < 0.5, q = rev ? o[1] : o[0], a = rev ? o[0] : o[1];
  const wrong = shuffle(OPP.filter(x => x !== o)).slice(0, 4).map(x => x[Math.random() < 0.5 ? 0 : 1]);
  return { text: `'${q}'의 반대말은?`, ...choices(a, wrong), explain: `${q} ↔ ${a}` };
}
function mimic() {
  const m = pick(MIM);
  return { text: m[0], sub: '빈칸에 알맞은 흉내 내는 말은?', ...choices(m[1], m[2]), sayAfter: m[0].replace('___', m[1]), lang: 'ko', explain: m[0].replace('___', m[1]) };
}
function soundSpell(lv) { // 소리 나는 대로 vs 바르게 쓰기
  const max = lv <= 3 ? 3 : lv === 4 ? 4 : 5;
  const s = pick(SOUND_SPELL.filter(x => x[3] <= max && x[3] >= max - 1));
  return Math.random() < 0.6
    ? { text: `[${s[1]}]처럼 소리 나는 낱말을 바르게 쓴 것은?`, ...choices(s[0], s[2]), explain: `소리는 [${s[1]}], 글자는 '${s[0]}'` }
    : { text: `'${s[0]}'은 어떻게 소리 날까요?`, ...choices(`[${s[1]}]`, [`[${s[0]}]`, ...s[2].filter(x => x !== s[1]).map(x => `[${x}]`)]), explain: `'${s[0]}'은 [${s[1]}]로 소리 나요` };
}
function punct() {
  const p = pick(PUNCT);
  const name = { '.': '마침표 (.)', '?': '물음표 (?)', '!': '느낌표 (!)', ',': '쉼표 (,)' };
  return { text: p[0], sub: '___에 들어갈 문장 부호는?', ...choices(name[p[1]], Object.values(name)), explain: p[2] };
}
function spacing() { // 바르게 띄어 쓴 문장 고르기
  const s = pick(SPACING), w = s.split(' ');
  const wrong = new Set();
  for (let i = 0; i < w.length - 1; i++) wrong.add([...w.slice(0, i), w[i] + w[i + 1], ...w.slice(i + 2)].join(' ')); // 붙여 씀
  w.forEach((x, i) => { const m = x.match(/^(.+?)(에서|에게|께서|은|는|이|가|을|를|에|와|과|도|의)([.?!]?)$/); if (m && m[1].length >= 1 && !/다\.$/.test(x)) wrong.add([...w.slice(0, i), m[1] + ' ' + m[2] + m[3], ...w.slice(i + 1)].join(' ')); }); // 조사를 띄어 씀
  const list = [...wrong].filter(x => x !== s);
  return { text: '바르게 띄어 쓴 문장은?', ...choices(s, list), long: true, explain: `'${s}' — 낱말은 띄어 쓰고, 은·는·이·가·을·를 같은 말은 앞말에 붙여 써요` };
}
function feeling() {
  const f = pick(FEELING);
  return { text: f[0], sub: '이때 마음을 나타내는 말로 알맞은 것은?', ...choices(f[1], f[2]), explain: `${f[0]} → ${f[1]}` };
}
function talk() {
  const t = pick(TALK);
  return { text: t[0], sub: '존중하며 말하거나 행동한 것은?', ...choices(t[1], t[2]), long: true, explain: '상대의 마음을 생각하며 말하고 행동해요' };
}
function ctxWord(lv) { // 문장 속 낱말의 뜻
  const c = pick(CTXWORD.filter(x => x[3] <= lv && x[3] >= lv - 3));
  const word = c[0].match(/‹(.+?)›/)[1];
  return { text: `밑줄 친 '${word}'의 뜻으로 알맞은 것은?`, passage: c[0], ...choices(c[1], c[2]), long: true, explain: `${word} — ${c[1]}` };
}
function spell(lv) {
  if (lv >= 5 && Math.random() < 0.7) {
    const s = pick(SPELL2.filter(x => x[4] <= lv));
    return { text: s[0], sub: '빈칸에 바르게 쓴 말은?', ...choices(s[1], s[2]), explain: s[3] };
  }
  const s = pick(SPELL);
  return { text: s[0], sub: '빈칸에 바르게 쓴 말은?', ...choices(s[1], s[2]), explain: s[3] };
}
function proverb(lv) {
  const pool = [...PROVERB.map(p => [...p, 5]), ...PROVERB2.filter(p => p[3] <= lv && !/^[가-힣]{4}$/.test(p[0]))];
  const p = pick(pool);
  return { text: `'${p[0]}'의 뜻은?`, ...choices(p[1], p[2]), explain: `${p[0]} — ${p[1]}` };
}
function idiom(lv) {
  const pool = [...IDIOM.filter(x => x[3] <= lv), ...PROVERB2.filter(p => p[3] <= lv && p[3] >= 7)];
  const p = pick(pool);
  if (Math.random() < 0.35) { // 거꾸로: 뜻 → 말
    const wrong = pool.filter(x => x !== p).map(x => x[0]);
    return { text: `'${p[1]}'을(를) 뜻하는 말은?`, ...choices(p[0], shuffle(wrong).slice(0, 6)), explain: `${p[0]} — ${p[1]}` };
  }
  return { text: `'${p[0]}'의 뜻은?`, ...choices(p[1], p[2]), explain: `${p[0]} — ${p[1]}` };
}
function honor() {
  const h = pick(HONOR);
  return { text: h[0], sub: '높임 표현으로 알맞은 말은?', ...choices(h[1], h[2]), explain: h[3] };
}
function factOpinion() {
  const f = pick(FACT);
  return { text: f[0], sub: '이 문장은 사실일까요, 의견일까요?', choices: ['사실', '의견'], answer: f[1] === '사실' ? 0 : 1,
    explain: f[1] === '사실' ? '확인할 수 있는 내용이라 사실이에요' : '사람마다 생각이 다를 수 있어 의견이에요' };
}
function figure() {
  const f = pick(FIGURE);
  return { text: f[0], sub: '이 문장에서 무엇을 무엇에 빗대었나요?', ...choices(f[1], f[2]), long: true, explain: f[1] };
}
function agree() {
  const a = pick(AGREE);
  const glue = s => /^[면서지고기니]/.test(s) ? a[0] + s : a[0] + ' ' + s; // '-면', '-지만'은 앞말에 붙여 씀
  return { text: '문장의 호응이 알맞은 것은?', ...choices(glue(a[1]) + '.', a[2].map(x => glue(x) + '.')), long: true, explain: a[3] };
}

// ---------- 글 읽기 (지문 + 문항) ----------
function passage(lv) {
  const pool = PASSAGES.filter(p => lv >= p.lv[0] && lv <= p.lv[1]);
  const p = pick(pool.length ? pool : PASSAGES);
  const q = pick(p.qs);
  const out = { text: q[0], passage: p.t, ...choices(q[1], q[2]), long: true, explain: q[3] };
  if (lv <= 4) out.speak = p.t.replace(/[‹›㉠]/g, '') + ' ' + q[0]; // 1·2학년은 지문도 읽어 줌
  return out;
}

// 단계별 문제 묶음 — 같은 함수를 여러 번 넣어 비율을 맞춤
const POOL = [
  [firstSound, firstSound, vowel, readPick],
  [firstSound, vowel, readPick, consName, wordPic],
  [makeSyl, makeSyl, batSyl, wordPic, picWord, consName, vowel],
  [batSyl, picWord, picWord, batchim, mimic, punct, soundSpell, soundSpell, passage, passage, wordPic],
  [batchim, opposite, mimic, punct, soundSpell, soundSpell, spacing, feeling, passage, passage, passage, talk, ctxWord],
  [spell, spell, soundSpell, spacing, feeling, passage, passage, passage, ctxWord, ctxWord, proverb, talk, opposite],
  [spell, spell, proverb, passage, passage, passage, ctxWord, ctxWord, factOpinion, spacing, honor, soundSpell],
  [idiom, idiom, spell, spell, passage, passage, passage, ctxWord, factOpinion, figure, agree, proverb],
  [idiom, idiom, honor, spell, spell, passage, passage, passage, ctxWord, agree, figure, factOpinion],
];

export function korQuestion(lv) {
  lv = Math.max(0, Math.min(8, lv | 0));
  const fn = pick(POOL[lv]), q = fn(lv);
  if (q) q.kind = fn.name;   // 유형 이름 (교사 현황판 유형별 정답률)
  return q;
}
