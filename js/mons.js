// 몽몽이 100종 — 30개 진화 계열(3단계) + 전설 10종. 모두 오리지널.
// 뽑기에서는 1단계와 전설만 나오고, 2·3단계는 진화로만 만날 수 있다.
// body: round | tall | blob | long    ears/tail/pattern/eyes: three/monster.js 부품 이름
const STAGE_ATK = [0, 7, 16];        // 단계별 공격력 추가
const STAGE_SCALE = [1, 1.12, 1.25]; // 단계별 몸 크기

// [계열id, 속성, 희귀도, 기본공격력, 몸, 귀, 꼬리, 색1, 색2, [이름1,이름2,이름3], 설명, {pattern, eyes}]
const LINES = [
  // 🔥 불
  ['f1', 'fire', 1, 10, 'round', 'flame', 'none', '#ff8a5c', '#ffe0b8', ['불콩이', '불콩돌이', '불콩대장'], '콩알만 한 불씨에서 태어났어요. 기분이 좋으면 머리 불꽃이 커져요.'],
  ['f2', 'fire', 1, 11, 'blob', 'round', 'ball', '#e8633d', '#ffd2a1', ['모닥곰', '화롯곰', '용광곰'], '모닥불 옆에서 낮잠 자는 걸 제일 좋아해요.'],
  ['f3', 'fire', 1, 12, 'tall', 'sprout', 'none', '#ff4f4f', '#7bd16a', ['고추뿡', '고추뿡뿡', '매운뿡왕'], '매운 걸 먹으면 뿡! 하고 불꽃을 뿜어요.', { eyes: 'sleepy' }],
  ['f4', 'fire', 2, 15, 'round', 'cat', 'flame', '#ff9f43', '#fff1d6', ['불꼬리냥', '화염냥', '태양냥'], '꼬리 끝 불꽃으로 밤길을 밝혀 줘요.'],
  ['f5', 'fire', 2, 16, 'long', 'horn', 'flame', '#c2410c', '#fdba74', ['용암뿔', '마그마뿔', '화산뿔룡'], '뿔이 따뜻해서 겨울에 인기 만점이에요.', { pattern: 'spots' }],
  ['f6', 'fire', 2, 15, 'tall', 'fin', 'flame', '#ff6b6b', '#ffe066', ['성냥새', '불씨새', '불새몽'], '성냥개비만 한 꼬마 새. 날갯짓에 불티가 반짝여요.'],
  ['f7', 'fire', 1, 11, 'blob', 'none', 'none', '#4a4458', '#ff9b5c', ['숯검댕', '숯돌이', '흑요석몽'], '까맣지만 속은 뜨끈뜨끈, 친구를 데워 줘요.', { pattern: 'spots', eyes: 'big' }],
  ['f8', 'fire', 3, 20, 'round', 'mane', 'flame', '#ffb020', '#fff3c4', ['꼬마사자', '불갈기', '해님사자'], '아침마다 섬에 해를 불러오는 대장이 될 거예요.'],
  // 💧 물
  ['w1', 'water', 1, 10, 'tall', 'drop', 'none', '#5cc8ff', '#e2f6ff', ['방울몽', '물보라몽', '폭포몽'], '빗방울에서 태어났어요. 톡 건드리면 출렁.'],
  ['w2', 'water', 1, 11, 'long', 'fin', 'fin', '#3fa9f5', '#d6f0ff', ['퐁당어', '첨벙어', '파도어'], '퐁당퐁당 물수제비를 제일 잘 떠요.', { pattern: 'stripes' }],
  ['w3', 'water', 1, 12, 'blob', 'shell', 'none', '#ffb3c7', '#fff0f4', ['조개찡', '진주찡', '보석조개'], '부끄러우면 껍데기 모자 속에 숨어요.', { eyes: 'big' }],
  ['w4', 'water', 2, 15, 'round', 'bunny', 'ball', '#6ad0e8', '#f0fdff', ['물결토끼', '파도토끼', '해일토끼'], '귀를 흔들면 작은 물결이 일어나요.'],
  ['w5', 'water', 2, 16, 'tall', 'horn', 'none', '#a5e4ff', '#ffffff', ['얼음뿔', '눈꽃뿔', '빙하뿔'], '뿔로 여름에도 시원한 바람을 만들어요.', { eyes: 'sleepy' }],
  ['w6', 'water', 3, 20, 'long', 'spout', 'fin', '#2f7de1', '#cfe6ff', ['꼬마고래', '물뿜고래', '파도고래'], '등에서 무지개 물줄기를 뿜는 바다의 친구.'],
  ['w7', 'water', 1, 11, 'round', 'jelly', 'none', '#c9a7ff', '#f3eaff', ['해파링', '별해파링', '오로라해파링'], '둥실둥실 떠다니며 밤바다를 밝혀요.', { pattern: 'spots' }],
  ['w8', 'water', 2, 15, 'blob', 'antenna', 'none', '#ff8f6b', '#ffe3d6', ['문어뽀', '먹물뽀', '심해문어왕'], '여덟 개 다리로 그림을 그리는 화가예요.', { pattern: 'spots', eyes: 'big' }],
  // 🌿 풀
  ['l1', 'leaf', 1, 10, 'round', 'sprout', 'none', '#7fd45f', '#efffdf', ['새싹콩', '잎새콩', '나무콩'], '물만 주면 하루에 한 뼘씩 쑥쑥 자라요.'],
  ['l2', 'leaf', 1, 11, 'tall', 'acorn', 'none', '#c58a4a', '#f5deb8', ['도토링', '알밤링', '참나무링'], '도토리 모자를 절대 벗지 않아요.'],
  ['l3', 'leaf', 1, 12, 'blob', 'none', 'leaf', '#4fae5a', '#c9f2b0', ['이끼몽', '풀숲몽', '정글몽'], '포근한 이끼 이불을 덮고 다녀요.', { eyes: 'sleepy' }],
  ['l4', 'leaf', 2, 15, 'round', 'flower', 'leaf', '#f9a8d4', '#fff0f8', ['꽃잎냥', '꽃다발냥', '꽃여왕냥'], '지나간 자리에 꽃향기가 남아요.'],
  ['l5', 'leaf', 2, 16, 'tall', 'mushroom', 'none', '#ef5b5b', '#fff5e8', ['버섯뿔', '알록버섯', '버섯대왕'], '비 오는 날이면 키가 쑥 자라요.'],
  ['l6', 'leaf', 3, 20, 'long', 'tree', 'leaf', '#3e9b4f', '#b6e59e', ['꼬마거북', '이끼거북', '숲거북'], '등에 작은 숲을 지고 천천히 걸어요.', { pattern: 'spots' }],
  ['l7', 'leaf', 1, 11, 'round', 'antenna', 'none', '#ff5a5a', '#ffe9e9', ['무당몽', '점박이몽', '칠성몽'], '등의 점이 늘어날수록 행운이 커져요.', { pattern: 'spots' }],
  ['l8', 'leaf', 2, 15, 'tall', 'spikes', 'none', '#5dbb63', '#ffe17a', ['선인장콕', '가시콕', '사막왕콕'], '가시는 부드러워요. 안아 줘도 괜찮아요!', { pattern: 'stripes' }],
  // ⭐ 별
  ['s1', 'star', 1, 11, 'round', 'star', 'none', '#ffe066', '#fffbe0', ['반짝이', '별똥이', '은하별'], '밤하늘에서 굴러떨어진 작은 별이에요.'],
  ['s2', 'star', 1, 12, 'blob', 'cloud', 'ball', '#e9e4ff', '#ffffff', ['구름솜', '뭉게솜', '무지개솜'], '폭신폭신, 안으면 잠이 솔솔 와요.', { eyes: 'sleepy' }],
  ['s3', 'star', 2, 16, 'tall', 'bunny', 'ball', '#fff4d6', '#ffd96a', ['달토끼', '반달토끼', '보름달토끼'], '보름달이 뜨면 떡방아를 찧어요.'],
  ['s4', 'star', 2, 17, 'round', 'antenna', 'star', '#b48cff', '#ffd6f5', ['무지개몽', '오로라몽', '빛무리몽'], '비 온 뒤에만 나타나는 수줍은 친구예요.'],
  ['s5', 'star', 3, 21, 'long', 'horn', 'star', '#5b4bd6', '#bfb3ff', ['꼬마룡', '별빛룡', '은하수룡'], '꼬리에 은하수가 흐르는 용이에요.'],
  ['s6', 'star', 2, 15, 'round', 'cat', 'none', '#8a6bd1', '#f1e6ff', ['부엉별', '밤부엉', '달빛부엉'], '밤새 별을 세다가 낮에는 꾸벅꾸벅 졸아요.', { eyes: 'big' }],
];

// 전설 10종 (진화 없음)
const LEGENDS = [
  ['x1', 'star', 28, 'round', 'crown', 'star', '#ffd23f', '#fff7d1', '별빛왕관', '모든 몽몽이가 존경하는 섬의 수호자.'],
  ['x2', 'fire', 29, 'long', 'horn', 'flame', '#e0301e', '#ffcf5c', '화산황제', '화산 깊은 곳에서 섬을 따뜻하게 지켜요.'],
  ['x3', 'water', 28, 'tall', 'crown', 'fin', '#2bb6c9', '#e8fdff', '바다여왕', '파도를 노래로 잠재우는 바다의 여왕.'],
  ['x4', 'leaf', 28, 'tall', 'tree', 'leaf', '#2e8b3e', '#d8f5c4', '세계수몽', '천 년을 자란 나무의 마음을 가졌어요.'],
  ['x5', 'star', 29, 'round', 'clock', 'star', '#7ec8e3', '#fdf6e3', '시계몽', '시간을 잠깐 멈출 수 있다는 소문이 있어요.'],
  ['x6', 'star', 28, 'blob', 'cloud', 'ball', '#9aa5c9', '#fff3a6', '번개구름', '화나면 우르릉, 기쁘면 무지개를 띄워요.'],
  ['x7', 'water', 29, 'round', 'snow', 'none', '#d8f3ff', '#ffffff', '눈꽃여왕', '숨결 한 번에 눈꽃 천 송이가 피어나요.'],
  ['x8', 'fire', 30, 'blob', 'spikes', 'flame', '#8c2f1b', '#ff8a3d', '용암거인', '느리지만 누구보다 든든한 섬의 방패.'],
  ['x9', 'leaf', 29, 'round', 'flower', 'leaf', '#ff9ecf', '#e9ffd9', '꽃바람', '지나가는 곳마다 봄이 찾아와요.'],
  ['x10', 'water', 30, 'long', 'spout', 'fin', '#6c7cff', '#ffd6f8', '무지개고래', '하늘을 헤엄치며 무지개를 그려요.'],
];

const jo = w => { const c = w.charCodeAt(w.length - 1); return w + ((c - 0xac00) % 28 > 0 ? '이' : '가'); };
const darker = (hex, k) => {
  const n = parseInt(hex.slice(1), 16), f = c => Math.max(0, Math.min(255, Math.round(c * k)));
  return '#' + [f(n >> 16), f((n >> 8) & 255), f(n & 255)].map(v => v.toString(16).padStart(2, '0')).join('');
};

export const MONS = [];
for (const [id, el, r, atk, body, ears, tail, c1, c2, names, desc, opt = {}] of LINES) {
  names.forEach((name, s) => {
    const sid = s === 0 ? id : `${id}_${s + 1}`;
    MONS.push({
      id: sid, line: id, stage: s + 1, name, el, r, atk: atk + STAGE_ATK[s], body, ears,
      tail: s >= 1 && tail === 'none' ? ({ fire: 'flame', water: 'fin', leaf: 'leaf', star: 'star' })[el] : tail,
      c1: s === 2 ? darker(c1, 0.9) : c1, c2, scale: STAGE_SCALE[s],
      pattern: opt.pattern || 'none', eyes: opt.eyes || 'normal',
      acc: s >= 1 ? 'scarf' : 'none', wings: s === 2, halo: false,
      next: s < 2 ? `${id}_${s + 2}` : null, prev: s === 0 ? null : s === 1 ? id : `${id}_2`,
      desc: s === 0 ? desc : `${jo(names[s - 1])} 진화한 모습. ${desc}`,
    });
  });
}
for (const [id, el, atk, body, ears, tail, c1, c2, name, desc] of LEGENDS) {
  MONS.push({ id, line: id, stage: 0, name, el, r: 4, atk, body, ears, tail, c1, c2, scale: 1.2, pattern: 'none', eyes: 'normal', acc: 'none', wings: true, halo: true, next: null, prev: null, desc });
}

export const MON = Object.fromEntries(MONS.map(m => [m.id, m]));
export const GACHA_POOL = MONS.filter(m => m.stage <= 1); // 1단계 + 전설
export const PRACTICE = { id: 'p0', line: 'p0', stage: 1, name: '연습몽', el: 'star', r: 1, atk: 9, body: 'blob', c1: '#d9dce6', c2: '#ffffff', ears: 'none', tail: 'none', scale: 1, pattern: 'none', eyes: 'normal', acc: 'none', wings: false, halo: false, desc: '연습 상대용 카드' };
MON.p0 = PRACTICE;

// 첫 버전(24종) 카드 번호 → 지금 번호
export const OLD_ID = { f6: 'f8_3', w6: 'w6_3', l6: 'l6_3', s5: 's5_3', s6: 'x1' };
