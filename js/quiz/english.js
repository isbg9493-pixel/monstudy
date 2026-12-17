// 영어 문제 — 어린 단계는 듣고 그림 고르기, 높은 단계는 문장
import { pick, shuffle, choices } from './util.js?v=20261217b';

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
  // 2026-12-10 더하기 (초등 영어 기본 어휘 중심)
  ['nose', '코', '👃', 2], ['hand', '손', '✋', 2], ['eye', '눈(얼굴)', '👁️', 2], ['ear', '귀', '👂', 2], ['foot', '발', '🦶', 3], ['mouth', '입', '👄', 3],
  ['window', '창문', '🪟', 3], ['bed', '침대', '🛏️', 3], ['box', '상자', '📦', 3], ['key', '열쇠', '🔑', 3], ['cup', '컵', '☕', 3],
  ['potato', '감자', '🥔', 4], ['carrot', '당근', '🥕', 4], ['tomato', '토마토', '🍅', 4], ['candy', '사탕', '🍬', 4], ['juice', '주스', '🧃', 4], ['rice', '밥', '🍚', 4],
  ['jump', '뛰다', '🦘', 4], ['cook', '요리하다', '🧑‍🍳', 5], ['wash', '씻다', '🧼', 5], ['draw', '그리다', '🖍️', 5], ['fly', '날다', '🕊️', 5], ['climb', '오르다', '🧗', 5],
  ['river', '강', '🌊', 5], ['beach', '해변', '🐚', 5], ['farm', '농장', '🚜', 5], ['zoo', '동물원', '🦓', 5], ['museum', '박물관', '🖼️', 6], ['market', '시장', '🛒', 6],
  ['spring', '봄', '🌷', 6], ['summer', '여름', '🍉', 6], ['fall', '가을', '🍂', 6], ['winter', '겨울', '⛄', 6], ['tired', '피곤한', '🥱', 6], ['scared', '무서워하는', '😨', 6],
  ['bored', '지루한', '😑', 7], ['excited', '신이 난', '🤩', 7], ['healthy', '건강한', '💪', 7], ['difficult', '어려운', '🧩', 7], ['interesting', '재미있는', '✨', 7], ['popular', '인기 있는', '🌟', 7],
  ['planet', '행성', '🪐', 8], ['forest', '숲', '🌲', 8], ['recycle', '재활용하다', '♻️', 8], ['protect', '보호하다', '🛡️', 8], ['volunteer', '자원봉사자', '🙋', 8], ['experience', '경험', '🧭', 8],
  ['delicious', '맛있는', '😋', 8], ['dangerous', '위험한', '☠️', 8], ['different', '다른', '🔀', 8], ['important', '중요한', '❗', 8],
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
  ['I ___ a dog.', 'have', ['has', 'am', 'is'], '나는 개가 있어요.', 5],
  ['It ___ a pencil.', 'is', ['am', 'are', 'do'], '그것은 연필이에요.', 5],
  ['___ is your name?', 'What', ['Who', 'Where', 'When'], '이름이 뭐니?', 5],
  ['I like ___.', 'bananas', ['banana is', 'a bananas', 'bananaes'], '나는 바나나를 좋아해요.', 5],
  ['___ are you? — I am eleven.', 'How old', ['How many', 'What time', 'Where'], '몇 살이니? — 열한 살이야.', 6],
  ['There ___ three books on the desk.', 'are', ['is', 'am', 'be'], '책상 위에 책이 세 권 있어요.', 6],
  ['She ___ her teeth every morning.', 'brushes', ['brush', 'brushs', 'brushing'], '그녀는 매일 아침 이를 닦아요.', 7],
  ['He doesn\'t ___ milk.', 'like', ['likes', 'liked', 'liking'], '그는 우유를 좋아하지 않아요.', 7],
  ['They ___ playing basketball now.', 'are', ['is', 'do', 'were'], '그들은 지금 농구를 하고 있어요.', 7],
  ['We ___ at the beach last summer.', 'were', ['are', 'was', 'be'], '우리는 지난여름 해변에 있었어요.', 7],
  ['___ did you go yesterday? — To the zoo.', 'Where', ['What', 'Who', 'How'], '어제 어디 갔니? — 동물원에.', 7],
  ['My sister ___ in Seoul.', 'lives', ['live', 'living', 'is live'], '내 언니는 서울에 살아요.', 7],
  ['I ___ swim when I was five.', "couldn't", ["can't", "don't", "isn't"], '다섯 살 때는 수영을 못 했어요.', 8],
  ['This is the book ___ I bought.', 'that', ['who', 'what', 'where'], '이것이 내가 산 책이에요.', 8],
  ['Thank you for ___ me.', 'helping', ['help', 'helped', 'helps'], '도와줘서 고마워요.', 8],
  ['Let\'s ___ the trash.', 'pick up', ['picks up', 'picking up', 'picked up'], '쓰레기를 줍자.', 8],
  ['I am interested ___ science.', 'in', ['on', 'at', 'for'], '나는 과학에 관심이 있어요.', 8],
  ['He runs ___ than me.', 'faster', ['fast', 'fastest', 'more fast'], '그는 나보다 빨리 달려요.', 8],
];
// 영어 짧은 글 [글, 물음, 정답, 오답들, 단계]
const R = [
  ['I have a cat. Her name is Coco. She is white. She likes milk.', '코코는 무슨 색일까요?', '하얀색', ['검은색', '갈색', '노란색'], 6],
  ['Tom gets up at seven. He eats breakfast and goes to school by bus.', '톰은 학교에 무엇을 타고 가나요?', '버스', ['자전거', '기차', '걸어서'], 6],
  ['It is sunny today. Mina goes to the park. She rides her bike there.', '미나가 공원에서 하는 일은?', '자전거 타기', ['수영하기', '책 읽기', '그림 그리기'], 6],
  ['My birthday is in May. I will have a party. My friends will come to my house.', '글쓴이의 생일은 언제일까요?', '5월', ['3월', '7월', '12월'], 7],
  ['Jiho is tall and he can jump high. He wants to be a basketball player.', '지호의 꿈은?', '농구 선수', ['축구 선수', '의사', '요리사'], 7],
  ['Yesterday I went to the zoo with my dad. I saw a big elephant. It was eating bananas.', '코끼리는 무엇을 먹고 있었나요?', '바나나', ['사과', '풀', '빵'], 7],
  ['Seoyun has a cold. She has a fever and a runny nose. She can\'t go to school today.', '서윤이가 학교에 못 가는 까닭은?', '감기에 걸려서', ['비가 와서', '늦잠을 자서', '방학이라서'], 7],
  ['Please don\'t use plastic bags. Bring your own bag when you go shopping. Let\'s protect the earth!', '이 글이 말하고 싶은 것은?', '장바구니를 써서 지구를 지키자', ['비닐봉지를 많이 쓰자', '쇼핑을 자주 하자', '지구에 대해 공부하자'], 8],
  ['Go straight two blocks and turn left. The library is next to the bank.', '도서관은 어디에 있나요?', '은행 옆', ['은행 뒤', '공원 앞', '학교 안'], 8],
  ['Last weekend Junho visited his grandma in Tongyeong. They ate fresh fish and walked along the sea.', '준호가 할머니와 한 일이 아닌 것은?', '영화 보기', ['생선 먹기', '바닷가 걷기', '할머니 댁 방문하기'], 8],
  ['I usually walk to school, but today it was raining, so my mom drove me.', '오늘 글쓴이는 어떻게 학교에 갔나요?', '엄마 차를 타고', ['걸어서', '버스를 타고', '자전거를 타고'], 8],
];
// 반대말 [낱말, 반대말, 단계]
const OPP = [['big', 'small', 5], ['hot', 'cold', 5], ['happy', 'sad', 5], ['tall', 'short', 5], ['fast', 'slow', 5], ['old', 'new', 6], ['open', 'close', 6], ['up', 'down', 5],
  ['early', 'late', 6], ['long', 'short', 6], ['heavy', 'light', 7], ['easy', 'difficult', 7], ['clean', 'dirty', 6], ['strong', 'weak', 7], ['full', 'hungry', 7], ['buy', 'sell', 8], ['remember', 'forget', 8], ['win', 'lose', 7]];
// 불규칙 과거형 [원형, 과거형, 틀린 꼴]
const PAST = [['go', 'went', ['goed', 'gone', 'goes']], ['eat', 'ate', ['eated', 'eaten', 'eats']], ['see', 'saw', ['seed', 'seen', 'sees']], ['make', 'made', ['maked', 'makes', 'making']],
  ['have', 'had', ['haved', 'has', 'having']], ['come', 'came', ['comed', 'comes', 'coming']], ['buy', 'bought', ['buyed', 'buys', 'brought']], ['run', 'ran', ['runned', 'runs', 'run']],
  ['swim', 'swam', ['swimmed', 'swims', 'swum']], ['write', 'wrote', ['writed', 'writes', 'written']], ['take', 'took', ['taked', 'takes', 'taken']], ['play', 'played', ['plaied', 'plays', 'playd']],
  ['study', 'studied', ['studyed', 'studies', 'studys']], ['stop', 'stopped', ['stoped', 'stops', 'stopping']], ['get', 'got', ['getted', 'gets', 'gotten']], ['sleep', 'slept', ['sleeped', 'sleeps', 'slep']]];
// 대화 응답 [질문, 정답, 오답들, 단계]
const D = [
  ['How are you?', "I'm fine, thank you.", ['I am ten.', "It's sunny.", 'Yes, I do.'], 7],
  ['What time is it?', "It's three o'clock.", ["It's Monday.", "I'm happy.", 'It is red.'], 7],
  ["What's the weather like?", "It's rainy.", ["It's 5 dollars.", 'I like cats.', 'No, thanks.'], 7],
  ['Can you help me?', 'Sure, I can.', ['I am fine.', "It's mine.", 'See you.'], 8],
  ['Where is the library?', "It's next to the park.", ["It's two.", "I'm sleepy.", 'Me too.'], 8],
  ['What do you want to be?', 'I want to be a pilot.', ['I want pizza.', 'I was a pilot.', 'Yes, I want.'], 8],
  ['Why are you late?', 'Because I missed the bus.', ['So I am fine.', 'At 9 o’clock.', 'With my mom.'], 8],
  ['What is this?', "It's a ruler.", ["I'm a student.", 'Yes, it is.', "It's Tuesday."], 6],
  ['Do you like apples?', 'Yes, I do.', ['Yes, I am.', 'No, it is.', "I'm eleven."], 6],
  ['How many pens do you have?', 'I have three.', ["It's blue.", 'I like pens.', "It's 3 o'clock."], 6],
  ['What day is it today?', "It's Friday.", ["It's sunny.", "It's 10 o'clock.", "It's my pen."], 7],
  ['May I come in?', 'Sure. Come in.', ["You're welcome.", 'I am fine.', 'It is a door.'], 7],
  ['How much is this cap?', "It's ten dollars.", ["It's red.", "It's mine.", 'I like caps.'], 7],
  ['What did you do last weekend?', 'I visited my uncle.', ['I will visit my uncle.', 'I visit my uncle.', 'My uncle is tall.'], 8],
  ["What's wrong?", 'I have a headache.', ["I'm a doctor.", 'That sounds great.', 'Here you are.'], 8],
  ['Can I borrow your eraser?', 'Of course. Here you are.', ['No, I am not.', "It's an eraser.", 'Nice to meet you.'], 8],
  ['How often do you exercise?', 'Three times a week.', ['For two hours.', 'At the gym.', 'With my friend.'], 8],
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
  const s = pick(S.filter(x => x[4] <= lv && x[4] >= lv - 2));
  return { text: s[0], sub: s[3], ...choices(s[1], s[2]), sayAfter: s[0].replace('___', s[1]), lang: 'en', explain: `${s[0].replace('___', s[1])} — ${s[3]}` };
}
function dialog(lv) {
  const d = pick(D.filter(x => x[3] <= lv));
  return { text: `"${d[0]}" 에 알맞은 대답은?`, say: d[0], lang: 'en', ...choices(d[1], d[2]), explain: `${d[0]} → ${d[1]}` };
}

function spellMiss(lv) { // 빠진 글자 채우기
  const pool = wordsUpTo(lv).filter(x => x[0].length >= 4 && x[3] >= lv - 3 && /^[a-z]+$/.test(x[0]));
  const w = pick(pool), i = 1 + Math.floor(Math.random() * (w[0].length - 2));
  const L = w[0][i], shown = w[0].slice(0, i) + '_' + w[0].slice(i + 1);
  // 그 글자를 넣어도 낱말이 되는 보기는 뺀다 (ho_se: house·horse — 2026-12-17)
  const real = new Set(wordsUpTo(8).map(x => x[0]));
  const wrong = shuffle('aeioubcdlmnrst'.split('').filter(x => x !== L && !real.has(w[0].slice(0, i) + x + w[0].slice(i + 1)))).slice(0, 5);
  return { text: `${shown}  — 빈칸에 들어갈 글자는?`, sub: `${w[2]} ${w[1]}`, ...choices(L, wrong), sayAfter: w[0], lang: 'en', explain: `${w[0]} = ${w[1]}` };
}
function opposite(lv) {
  const o = pick(OPP.filter(x => x[2] <= lv)), rev = Math.random() < 0.5, q = rev ? o[1] : o[0], a = rev ? o[0] : o[1];
  const partners = new Set(OPP.filter(x => x[0] === q || x[1] === q).flatMap(x => [x[0], x[1]])); // short ↔ tall·long 처럼 반대말이 둘인 낱말 막기
  const wrong = shuffle(OPP.flatMap(x => [x[0], x[1]]).filter(x => !partners.has(x))).slice(0, 5);
  return { text: `${q} 의 반대말은?`, say: q, lang: 'en', ...choices(a, wrong), explain: `${q} ↔ ${a}` };
}
function pastForm() {
  const p = pick(PAST);
  return { text: `${p[0]} 의 과거형은?`, say: p[0], lang: 'en', ...choices(p[1], p[2]), explain: `${p[0]} → ${p[1]}` };
}
function wordOrder(lv) { // 낱말 순서 맞추기 — 바른 문장 고르기
  const s = pick(S.filter(x => x[4] <= lv && x[4] >= lv - 2));
  const full = s[0].replace('___', s[1]).replace(/ — .*/, '');
  const w = full.replace(/[.?!]$/, '').split(' '), end = full.slice(-1).match(/[.?!]/) ? full.slice(-1) : '';
  if (w.length < 4) return sentence(lv);
  const wrong = new Set();
  for (let k = 0; k < 12 && wrong.size < 5; k++) {
    const a = Math.floor(Math.random() * w.length), b = Math.floor(Math.random() * w.length);
    if (a === b) continue;
    const t = [...w]; [t[a], t[b]] = [t[b], t[a]];
    const str = t.join(' ') + end;
    if (str.toLowerCase() !== full.toLowerCase()) wrong.add(str);
  }
  return { text: '낱말 순서가 바른 문장은?', sub: s[3].replace(/ — .*/, ''), ...choices(full, [...wrong]), long: true, sayAfter: full, lang: 'en', explain: full };
}
function readEn(lv) {
  const r = pick(R.filter(x => x[4] <= lv && x[4] >= lv - 2));
  return { text: r[1], passage: r[0], ...choices(r[2], r[3]), long: true, speak: r[0], explain: `${r[0]} → ${r[2]}` };
}

export function engQuestion(lv) {
  lv = Math.max(0, Math.min(8, lv | 0));
  const P = [
    [listenPick],
    [listenPick, colorNum],
    [listenPick, firstLetter, colorNum],
    [picToWord, listenPick, firstLetter, koToEn],
    [picToWord, koToEn, enToKo, spellMiss, listenPick],
    [koToEn, enToKo, picToWord, spellMiss, sentence, opposite],
    [sentence, sentence, enToKo, koToEn, spellMiss, dialog, opposite, readEn, wordOrder],
    [sentence, sentence, dialog, enToKo, pastForm, wordOrder, readEn, readEn, opposite, spellMiss],
    [sentence, sentence, dialog, dialog, pastForm, wordOrder, readEn, readEn, enToKo, opposite],
  ][lv];
  const fn = pick(P), q = fn(lv);
  if (q) q.kind = q.kind || fn.name;
  return q;
}
export const ENG_WORDS = W;
