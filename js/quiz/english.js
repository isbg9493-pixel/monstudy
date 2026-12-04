// 영어 문제 — 어린 단계는 듣고 그림 고르기, 높은 단계는 문장
import { pick, shuffle, choices } from './util.js';

// [영어, 뜻, 그림, 처음 나오는 단계]
const W = [
  ['cat', '고양이', '🐱', 0], ['dog', '개', '🐶', 0], ['fish', '물고기', '🐟', 0], ['bird', '새', '🐦', 0], ['apple', '사과', '🍎', 0],
  ['banana', '바나나', '🍌', 0], ['car', '자동차', '🚗', 0], ['ball', '공', '⚽', 0], ['sun', '해', '☀️', 0], ['milk', '우유', '🥛', 0],
  ['egg', '달걀', '🥚', 0], ['cake', '케이크', '🎂', 0], ['bus', '버스', '🚌', 1], ['duck', '오리', '🦆', 1], ['pig', '돼지', '🐷', 1],
  ['cow', '소', '🐮', 1], ['bear', '곰', '🐻', 1], ['moon', '달', '🌙', 1], ['star', '별', '⭐', 1], ['tree', '나무', '🌳', 1],
  ['flower', '꽃', '🌸', 1], ['hat', '모자', '🎩', 1], ['book', '책', '📕', 1], ['shoe', '신발', '👟', 1], ['rabbit', '토끼', '🐰', 2],
  ['lion', '사자', '🦁', 2], ['tiger', '호랑이', '🐯', 2], ['monkey', '원숭이', '🐵', 2], ['frog', '개구리', '🐸', 2], ['grape', '포도', '🍇', 2],
  ['orange', '오렌지', '🍊', 2], ['pizza', '피자', '🍕', 2], ['bread', '빵', '🍞', 2], ['house', '집', '🏠', 2], ['rain', '비', '🌧️', 2],
  ['snow', '눈', '❄️', 3], ['water', '물', '💧', 3], ['horse', '말', '🐴', 3], ['snake', '뱀', '🐍', 3], ['whale', '고래', '🐋', 3],
  ['train', '기차', '🚆', 3], ['bike', '자전거', '🚲', 3], ['door', '문', '🚪', 3], ['chair', '의자', '🪑', 3], ['bag', '가방', '🎒', 3],
  ['pencil', '연필', '✏️', 3], ['clock', '시계', '🕐', 3], ['phone', '전화기', '📱', 3], ['school', '학교', '🏫', 4], ['teacher', '선생님', '🧑‍🏫', 4],
  ['doctor', '의사', '🧑‍⚕️', 4], ['family', '가족', '👪', 4], ['baby', '아기', '👶', 4], ['happy', '행복한', '😄', 4], ['sad', '슬픈', '😢', 4],
  ['angry', '화난', '😠', 4], ['hungry', '배고픈', '🤤', 4], ['sleepy', '졸린', '😪', 4], ['hot', '더운', '🥵', 4], ['cold', '추운', '🥶', 4],
  ['big', '큰', '🐘', 4], ['small', '작은', '🐜', 4], ['run', '달리다', '🏃', 4], ['swim', '수영하다', '🏊', 4], ['sing', '노래하다', '🎤', 4],
  ['dance', '춤추다', '💃', 5], ['read', '읽다', '📖', 5], ['write', '쓰다', '✍️', 5], ['sleep', '자다', '😴', 5], ['eat', '먹다', '🍽️', 5],
  ['library', '도서관', '📚', 5], ['hospital', '병원', '🏥', 5], ['park', '공원', '🏞️', 5], ['island', '섬', '🏝️', 5], ['mountain', '산', '⛰️', 5],
  ['weather', '날씨', '🌤️', 6], ['breakfast', '아침밥', '🍳', 6], ['science', '과학', '🔬', 6], ['music', '음악', '🎵', 6], ['history', '역사', '🏛️', 6],
  ['birthday', '생일', '🎉', 6], ['vacation', '방학', '🏖️', 6], ['brave', '용감한', '🦸', 7], ['careful', '조심하는', '⚠️', 7], ['favorite', '가장 좋아하는', '💖', 7],
  ['future', '미래', '🚀', 7], ['dream', '꿈', '💭', 7], ['environment', '환경', '🌍', 8], ['culture', '문화', '🎎', 8], ['invent', '발명하다', '💡', 8],
];

const COLORS = [['red', '빨강', '🔴'], ['blue', '파랑', '🔵'], ['yellow', '노랑', '🟡'], ['green', '초록', '🟢'], ['purple', '보라', '🟣'], ['black', '검정', '⚫']];
const NUMS = ['one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten'];

// 문장 빈칸 [문장, 정답, 오답들, 뜻, 단계]
const S = [
  ['I ___ a student.', 'am', ['is', 'are', 'be'], '나는 학생이에요.', 6],
  ['She ___ my sister.', 'is', ['am', 'are', 'do'], '그녀는 내 여동생이에요.', 6],
  ['They ___ my friends.', 'are', ['is', 'am', 'has'], '그들은 내 친구들이에요.', 6],
  ['This is ___ apple.', 'an', ['a', 'the two', 'many'], '이것은 사과예요.', 6],
  ['I have two ___.', 'cats', ['cat', 'a cat', 'cates'], '나는 고양이 두 마리가 있어요.', 6],
  ['___ you like pizza?', 'Do', ['Does', 'Are', 'Is'], '피자 좋아하니?', 6],
  ['He ___ soccer every day.', 'plays', ['play', 'playing', 'is play'], '그는 매일 축구를 해요.', 6],
  ['I can ___ fast.', 'run', ['runs', 'running', 'ran'], '나는 빨리 달릴 수 있어요.', 6],
  ['The book is ___ the desk.', 'on', ['at', 'of', 'to'], '책이 책상 위에 있어요.', 6],
  ['I ___ to the park yesterday.', 'went', ['go', 'goes', 'going'], '나는 어제 공원에 갔어요.', 7],
  ['She ___ a cake last Sunday.', 'made', ['make', 'makes', 'making'], '그녀는 지난 일요일에 케이크를 만들었어요.', 7],
  ['What ___ you doing now?', 'are', ['do', 'is', 'did'], '지금 뭐 하고 있니?', 7],
  ['I am ___ than my brother.', 'taller', ['tall', 'tallest', 'more tall'], '나는 형보다 키가 커요.', 7],
  ['It is the ___ mountain in Korea.', 'highest', ['high', 'higher', 'most high'], '그것은 한국에서 가장 높은 산이에요.', 7],
  ['I will ___ my homework.', 'do', ['did', 'does', 'doing'], '나는 숙제를 할 거예요.', 7],
  ['How ___ is this pencil?', 'much', ['many', 'old', 'long time'], '이 연필은 얼마예요?', 7],
  ['You ___ wear a helmet.', 'should', ['shoulds', 'are', 'was'], '헬멧을 써야 해요.', 8],
  ['I want ___ a teacher.', 'to be', ['be', 'being', 'am'], '나는 선생님이 되고 싶어요.', 8],
  ['If it rains, I ___ stay home.', 'will', ['was', 'did', 'am'], '비가 오면 집에 있을 거예요.', 8],
  ['I have ___ been to Jeju.', 'never', ['ever not', 'no', 'none'], '나는 제주에 가 본 적이 없어요.', 8],
  ['This bag is ___ than that one.', 'cheaper', ['cheap', 'cheapest', 'more cheap'], '이 가방이 저것보다 싸요.', 8],
  ['The movie was very ___.', 'exciting', ['excited', 'excite', 'excites'], '그 영화는 정말 신났어요.', 8],
];
// 대화 응답 [질문, 정답, 오답들, 단계]
const D = [
  ['How are you?', "I'm fine, thank you.", ['I am ten.', "It's sunny.", 'Yes, I do.'], 7],
  ['What time is it?', "It's three o'clock.", ["It's Monday.", "I'm happy.", 'It is red.'], 7],
  ["What's the weather like?", "It's rainy.", ["It's 5 dollars.", 'I like cats.', 'No, thanks.'], 7],
  ['Can you help me?', 'Sure, I can.', ['I am fine.', "It's mine.", 'See you.'], 8],
  ['Where is the library?', "It's next to the park.", ["It's two.", "I'm sleepy.", 'Me too.'], 8],
  ['What do you want to be?', 'I want to be a pilot.', ['I want pizza.', 'I was a pilot.', 'Yes, I want.'], 8],
  ['Why are you late?', 'Because I missed the bus.', ['So I am fine.', 'At 9 o’clock.', 'With my mom.'], 8],
];

const wordsUpTo = lv => W.filter(w => w[3] <= lv);

function listenPick(lv) { // 듣고 그림 고르기
  const pool = wordsUpTo(Math.max(lv, 1));
  const w = pick(pool.filter(x => x[3] >= Math.max(0, lv - 1)));
  const wrong = shuffle(pool.filter(x => x[0] !== w[0])).slice(0, 6).map(x => x[2]);
  return { text: '잘 듣고 그림을 골라요', say: w[0], lang: 'en', ...choices(w[2], wrong), big: '🔊', bigChoices: true,
    explain: `${w[0]} = ${w[1]} ${w[2]}` };
}
function colorNum() {
  if (Math.random() < 0.5) {
    const c = pick(COLORS), wrong = COLORS.filter(x => x !== c).map(x => x[2]);
    return { text: '잘 듣고 색을 골라요', say: c[0], lang: 'en', ...choices(c[2], wrong), big: '🔊', bigChoices: true, explain: `${c[0]} = ${c[1]}` };
  }
  const n = Math.floor(Math.random() * 10);
  return { text: '잘 듣고 숫자를 골라요', say: NUMS[n], lang: 'en', ...choices(n + 1, [n, n + 2, n + 3, n - 1].filter(x => x > 0)), big: '🔊', bigChoices: true, explain: `${NUMS[n]} = ${n + 1}` };
}
function firstLetter() {
  const w = pick(wordsUpTo(2));
  const L = w[0][0];
  const wrong = shuffle('abcdefghijklmnoprstuwy'.split('').filter(x => x !== L)).slice(0, 5);
  return { text: '이 그림의 영어 단어는 어떤 글자로 시작할까요?', say: w[0], lang: 'en', ...choices(L, wrong), big: w[2], explain: `${w[0]} → ${L.toUpperCase()} ${L}` };
}
function picToWord(lv) {
  const pool = wordsUpTo(lv), w = pick(pool.filter(x => x[3] >= lv - 2));
  const wrong = shuffle(pool.filter(x => x[0] !== w[0])).slice(0, 6).map(x => x[0]);
  return { text: '그림에 맞는 영어 단어는?', big: w[2], ...choices(w[0], wrong), sayAfter: w[0], lang: 'en', explain: `${w[2]} ${w[1]} = ${w[0]}` };
}
function koToEn(lv) {
  const pool = wordsUpTo(lv), w = pick(pool.filter(x => x[3] >= lv - 3));
  const wrong = shuffle(pool.filter(x => x[0] !== w[0])).slice(0, 6).map(x => x[0]);
  return { text: `'${w[1]}'을(를) 영어로?`, ...choices(w[0], wrong), sayAfter: w[0], lang: 'en', explain: `${w[1]} = ${w[0]} ${w[2]}` };
}
function enToKo(lv) {
  const pool = wordsUpTo(lv), w = pick(pool.filter(x => x[3] >= lv - 3));
  const wrong = shuffle(pool.filter(x => x[1] !== w[1])).slice(0, 6).map(x => x[1]);
  return { text: `${w[0]} 의 뜻은?`, say: w[0], lang: 'en', ...choices(w[1], wrong), explain: `${w[0]} = ${w[1]} ${w[2]}` };
}
function sentence(lv) {
  const s = pick(S.filter(x => x[4] <= lv && x[4] >= lv - 1));
  return { text: s[0], sub: s[3], ...choices(s[1], s[2]), sayAfter: s[0].replace('___', s[1]), lang: 'en', explain: `${s[0].replace('___', s[1])} — ${s[3]}` };
}
function dialog(lv) {
  const d = pick(D.filter(x => x[3] <= lv));
  return { text: `"${d[0]}" 에 알맞은 대답은?`, say: d[0], lang: 'en', ...choices(d[1], d[2]), explain: `${d[0]} → ${d[1]}` };
}

export function engQuestion(lv) {
  switch (Math.max(0, Math.min(8, lv))) {
    case 0: return listenPick(0);
    case 1: return pick([listenPick, colorNum])(1);
    case 2: return pick([listenPick, firstLetter, colorNum])(2);
    case 3: return pick([picToWord, listenPick])(3);
    case 4: return pick([picToWord, koToEn, enToKo])(4);
    case 5: return pick([koToEn, enToKo, picToWord])(5);
    case 6: return pick([sentence, enToKo, koToEn])(6);
    case 7: return pick([sentence, sentence, dialog, enToKo])(7);
    default: return pick([sentence, dialog, enToKo])(8);
  }
}
export const ENG_WORDS = W;
