// 몽몽이 162종 — 50개 진화 계열(3단계) + 전설 12종. 모두 오리지널.
// 뽑기에서는 1단계와 전설만 나오고, 2·3단계는 진화로만 만날 수 있다.
// 모습(2026-12 판타지 야수판): kind(종류)·fx(속성 효과)·c1~c3·ec(눈색) — three/monster.js 가 조립한다
const STAGE_ATK = [0, 7, 16];        // 단계별 공격력 추가
const STAGE_SCALE = [1, 1.12, 1.25]; // 단계별 몸 크기

// [계열id, 속성, 희귀도, 기본공격력, 종류, 효과, 털색, 배·주둥이색, 갈기·뿔·무늬색, 눈색, [이름1,이름2,이름3], 설명, {sea, tails}]
// 종류(kind): lion 사자 · wolf 늑대 · tiger 호랑이 · fox 여우 · bear 곰 · dragon 용 · lizard 도마뱀 · shark 상어 · demon 도깨비
// 효과(fx): flame 불꽃 · ice 얼음 · bubble 물방울 · leaf 잎 · rock 바위 · bolt 번개 · shadow 그림자   (three/monster.js 가 그린다)
const LINES = [
  // 🔥 불
  ['f1', 'fire', 1, 10, 'fox', 'flame', '#f0782d', '#fff1df', '#3a2418', '#ffd23f', ['불씨여우', '불꼬리여우', '화염구미호'], '꼬리 끝에 작은 불씨를 달고 다녀요. 기분이 좋으면 불꽃이 커져요.'],
  ['f2', 'fire', 1, 11, 'bear', 'flame', '#8b3a1e', '#ffb27a', '#ff6a1a', '#ffcf4a', ['모닥곰', '화롯곰', '용암곰'], '모닥불 옆에서 낮잠 자는 걸 제일 좋아해요. 등이 늘 따끈따끈해요.'],
  ['f3', 'fire', 1, 12, 'wolf', 'flame', '#b8452a', '#ffd0a3', '#5a1d10', '#ffd23f', ['불씨늑대', '화염늑대', '불꽃늑대왕'], '달 대신 모닥불을 바라보며 우우~ 노래해요.'],
  ['f4', 'fire', 2, 15, 'tiger', 'flame', '#f28a2e', '#fff3e0', '#2a1a12', '#b6f05a', ['불줄무늬범', '화염범', '태양범'], '줄무늬가 불꽃처럼 일렁여요. 섬에서 달리기가 제일 빨라요.'],
  ['f5', 'fire', 2, 16, 'dragon', 'flame', '#d9381e', '#ffc773', '#3d1a14', '#ffe066', ['불씨룡', '화염룡', '화산룡'], '따뜻한 입김으로 군고구마를 구워 친구들에게 나눠 줘요.'],
  ['f6', 'fire', 2, 15, 'lizard', 'flame', '#ff6b3d', '#ffe08a', '#7a1f0c', '#fff2a8', ['불도마뱀', '화염도마뱀', '불꽃살라만더'], '불 속에서도 끄떡없는 도마뱀. 꼬리를 흔들면 불티가 날려요.'],
  ['f7', 'fire', 1, 11, 'demon', 'flame', '#4a2a3a', '#ff9b5c', '#ff5a1f', '#ffb340', ['불도깨비', '화염도깨비', '도깨비대장'], '장난을 좋아하는 꼬마 도깨비. 숯처럼 까맣지만 마음은 따뜻해요.'],
  ['f8', 'fire', 3, 20, 'lion', 'flame', '#f29a2e', '#fff0d0', '#d9431a', '#ffe066', ['꼬마사자', '불갈기사자', '해님사자'], '아침마다 섬에 해를 불러오는 대장이 될 거예요.'],
  // 💧 물
  ['w1', 'water', 1, 10, 'dragon', 'bubble', '#3fb6e8', '#d8f4ff', '#1d5f8a', '#ffe066', ['물방울룡', '물보라룡', '폭포룡'], '빗방울에서 태어난 아기 용. 톡 건드리면 물방울이 퐁!', { sea: true }],
  ['w2', 'water', 1, 11, 'shark', 'bubble', '#4f8fc9', '#eef7ff', '#22466e', '#1b1f3b', ['꼬마상어', '물살상어', '파도상어'], '지느러미로 파도를 가르며 헤엄쳐요. 사실은 겁이 많아요.'],
  ['w3', 'water', 1, 12, 'fox', 'ice', '#bfe6ff', '#ffffff', '#5aa7d8', '#2fb8ff', ['서리여우', '눈꽃여우', '빙하여우'], '발자국마다 서리꽃이 피어나요.'],
  ['w4', 'water', 2, 15, 'wolf', 'bubble', '#3a7fd0', '#cfe8ff', '#1a3c6e', '#7fe8ff', ['물결늑대', '파도늑대', '해일늑대'], '울음소리에 맞춰 바다가 출렁여요.'],
  ['w5', 'water', 2, 16, 'dragon', 'ice', '#9fd8ff', '#ffffff', '#3f86c6', '#20b8ff', ['얼음뿔룡', '눈꽃뿔룡', '빙하룡'], '뿔로 여름에도 시원한 바람을 만들어요.'],
  ['w6', 'water', 3, 20, 'dragon', 'bubble', '#2a8fd6', '#cdefff', '#0f4a85', '#ffe066', ['꼬마해룡', '파도해룡', '바다용'], '바다 깊은 곳에서 무지개 물줄기를 뿜어요.', { sea: true }],
  ['w7', 'water', 1, 11, 'bear', 'ice', '#e6f4ff', '#ffffff', '#7fb6e0', '#3a6ea8', ['눈곰', '서리곰', '빙하곰'], '눈밭에 누우면 어디 있는지 하나도 안 보여요.'],
  ['w8', 'water', 2, 15, 'shark', 'bubble', '#2c3d73', '#9fb8ff', '#0d1a3d', '#5ef2ff', ['심해상어', '등불상어', '심해왕상어'], '깜깜한 바다에서 눈을 반짝이며 길을 찾아요.'],
  // 🌿 풀
  ['l1', 'leaf', 1, 10, 'dragon', 'leaf', '#6cc24a', '#eaffd6', '#2f6b2a', '#ffd23f', ['새싹룡', '잎새룡', '숲룡'], '물만 주면 하루에 한 뼘씩 쑥쑥 자라요.'],
  ['l2', 'leaf', 1, 11, 'bear', 'leaf', '#8a5a34', '#e8c9a0', '#4f2f17', '#2a1a10', ['도토리곰', '밤송이곰', '참나무곰'], '가을이면 도토리를 볼 가득 모아 둬요.'],
  ['l3', 'leaf', 1, 12, 'wolf', 'leaf', '#6f8a5a', '#dfeacb', '#34462a', '#ffd23f', ['이끼늑대', '풀숲늑대', '정글늑대'], '포근한 이끼 털로 숲속에 숨어 지내요.'],
  ['l4', 'leaf', 2, 15, 'fox', 'leaf', '#e98ab0', '#fff2f7', '#7a3355', '#5fd06a', ['꽃여우', '꽃다발여우', '꽃여왕여우'], '지나간 자리에 꽃향기가 남아요.'],
  ['l5', 'leaf', 2, 16, 'dragon', 'rock', '#9a8462', '#e6d8b8', '#5a4a32', '#ffb340', ['바위룡', '돌비늘룡', '산맥룡'], '등의 바위 비늘이 비 온 뒤에 반짝여요.'],
  ['l6', 'leaf', 3, 20, 'dragon', 'leaf', '#3e9b4f', '#c9efb0', '#7a5a2b', '#ffe066', ['꼬마숲룡', '나무뿔룡', '세계숲룡'], '뿔에서 작은 나무가 자라나는 숲의 지킴이.'],
  ['l7', 'leaf', 1, 11, 'tiger', 'leaf', '#8cc63f', '#f4ffe0', '#2f5a1a', '#ffd23f', ['풀숲범', '대숲범', '밀림범'], '대나무 숲에서 숨바꼭질을 제일 잘해요.'],
  ['l8', 'leaf', 2, 15, 'lizard', 'leaf', '#5dbb63', '#ffe17a', '#2c6a31', '#ff8a3d', ['가시도마뱀', '선인장도마뱀', '사막가시룡'], '가시는 부드러워요. 안아 줘도 괜찮아요!'],
  // ⭐ 별 (번개·그림자)
  ['s1', 'star', 1, 11, 'fox', 'bolt', '#ffd23f', '#fffbe0', '#8a6a10', '#2fb8ff', ['번개여우', '찌릿여우', '천둥여우'], '꼬리를 흔들면 찌릿찌릿 작은 번개가 튀어요.'],
  ['s2', 'star', 1, 12, 'wolf', 'shadow', '#5b4a8a', '#cbbcff', '#2a1f4a', '#ff5ad1', ['밤늑대', '그림자늑대', '달그림자늑대'], '밤하늘처럼 까만 털 속에 별빛이 숨어 있어요.'],
  ['s3', 'star', 2, 16, 'tiger', 'bolt', '#ffe066', '#ffffff', '#5a4a10', '#2fb8ff', ['번개범', '천둥범', '뇌우범'], '줄무늬가 번쩍! 할 때마다 천둥이 쳐요.'],
  ['s4', 'star', 2, 17, 'demon', 'shadow', '#4b3080', '#c9a7ff', '#1f1240', '#ff4fd8', ['꼬마그림자', '그림자뿔', '어둠뿔왕'], '어두운 곳을 좋아하지만 친구를 지켜 주는 착한 그림자예요.'],
  ['s5', 'star', 3, 21, 'dragon', 'bolt', '#ffcf33', '#fff6c4', '#6a4a0a', '#2fb8ff', ['꼬마번개룡', '뇌전룡', '천둥룡'], '꼬리에 번개가 흐르는 하늘의 용이에요.'],
  ['s6', 'star', 2, 15, 'lion', 'shadow', '#6a4fb0', '#e6dcff', '#2a1a5a', '#ffd23f', ['달빛사자', '별갈기사자', '은하사자'], '밤마다 갈기에 별을 모아 반짝여요.'],
  // 🐼 귀여운 동물 친구들 (2026-12 추가 — 20계열 60종)
  ['f9', 'fire', 1, 10, 'monkey', 'flame', '#c8743a', '#ffd9b0', '#8a4a20', '#1b1f3b', ['불씨원숭이', '불꽃원숭이', '태양원숭이'], '나무 위에서 따끈한 불씨 공으로 저글링을 해요.'],
  ['f10', 'fire', 1, 11, 'pig', 'flame', '#ff9fb0', '#ffd6de', '#e8708a', '#1b1f3b', ['군밤돼지', '화롯돼지', '용광돼지'], '코가 따끈따끈해서 겨울에 친구 손을 녹여 줘요.'],
  ['f11', 'fire', 2, 15, 'cat', 'flame', '#ff9a3d', '#fff0dc', '#c25a1a', '#1b1f3b', ['불꽃냥', '화염냥', '해님냥'], '꼬리 끝 불꽃으로 밤길을 밝혀 줘요.'],
  ['f12', 'fire', 1, 11, 'chick', 'flame', '#ffcf3d', '#fff3c0', '#ff7a1a', '#1b1f3b', ['불병아리', '불꽃꼬꼬', '불새꼬꼬'], '삐약! 할 때마다 작은 불티가 톡 튀어요.'],
  ['f13', 'fire', 2, 16, 'spirit', 'flame', '#ff6a2a', '#ffd06a', '#ff9f2e', '#1b1f3b', ['불씨정령', '불꽃정령', '화염정령'], '모닥불에서 태어난 작은 불꽃 요정이에요.'],
  ['w9', 'water', 1, 10, 'penguin', 'ice', '#2f4a7a', '#ffffff', '#ffb02e', '#1b1f3b', ['꼬마펭귄', '얼음펭귄', '빙하펭귄'], '얼음 미끄럼틀을 타면 기분이 최고예요.'],
  ['w10', 'water', 1, 11, 'frog', 'bubble', '#5ccfb0', '#e8fff4', '#2a8a6a', '#1b1f3b', ['물방울개구리', '연못개구리', '폭포개구리'], '비 오는 날이면 개굴개굴 노래를 불러요.'],
  ['w11', 'water', 1, 12, 'rabbit', 'ice', '#e8f2ff', '#ffffff', '#ff9fb8', '#1b1f3b', ['눈토끼', '서리토끼', '눈꽃토끼'], '귀를 흔들면 눈송이가 폴폴 날려요.'],
  ['w12', 'water', 2, 15, 'whale', 'bubble', '#4f9fe8', '#e6f6ff', '#2a6ab0', '#1b1f3b', ['꼬마고래', '물뿜고래', '파도고래'], '등에서 무지개 물줄기를 뿜어요.'],
  ['w13', 'water', 2, 16, 'slime', 'bubble', '#7fd8ff', '#ffffff', '#3a9ad8', '#1b1f3b', ['물방울슬라임', '출렁슬라임', '바다슬라임'], '톡 건드리면 출렁출렁 젤리 같아요.'],
  ['l9', 'leaf', 1, 10, 'panda', 'leaf', '#ffffff', '#ffffff', '#2a2a35', '#1b1f3b', ['아기판다', '대숲판다', '죽림판다'], '대나무 잎을 먹으면 기분이 최고예요.'],
  ['l10', 'leaf', 1, 11, 'deer', 'leaf', '#c88a52', '#fff0dc', '#7a4a22', '#1b1f3b', ['아기사슴', '꽃뿔사슴', '숲사슴'], '뿔 끝에 작은 꽃이 피어나요.'],
  ['l11', 'leaf', 1, 12, 'turtle', 'leaf', '#8fd07a', '#f4ffd8', '#5a8a3a', '#1b1f3b', ['새싹거북', '이끼거북', '숲거북'], '등에 작은 숲을 지고 천천히 걸어요.'],
  ['l12', 'leaf', 2, 15, 'raccoon', 'leaf', '#9aa0a8', '#f4f4f4', '#3a3f48', '#1b1f3b', ['꼬마너구리', '숲너구리', '도토리너구리'], '도토리를 깨끗이 씻어 먹는 깔끔쟁이예요.'],
  ['l13', 'leaf', 2, 16, 'koala', 'leaf', '#a8b0bc', '#f2f4f8', '#5a6270', '#1b1f3b', ['아기코알라', '잎새코알라', '숲코알라'], '나무에 매달려 꾸벅꾸벅 낮잠을 자요.'],
  ['s7', 'star', 1, 11, 'owl', 'shadow', '#a07850', '#f0dcc0', '#ffb02e', '#1b1f3b', ['부엉별', '밤부엉', '달빛부엉'], '밤새 별을 세다가 낮에는 꾸벅꾸벅 졸아요.'],
  ['s8', 'star', 1, 12, 'dog', 'bolt', '#f0c070', '#fff6e0', '#a0682a', '#1b1f3b', ['번개멍', '찌릿멍', '천둥멍'], '번개처럼 빨리 달려와 꼬리를 흔들어요.'],
  ['s9', 'star', 2, 16, 'unicorn', 'sparkle', '#ffffff', '#fff4fb', '#b48cff', '#1b1f3b', ['꼬마유니콘', '별빛유니콘', '무지개유니콘'], '뿔에서 반짝이는 별가루가 쏟아져요.'],
  ['s10', 'star', 2, 15, 'cat', 'shadow', '#6a6f80', '#e8e8f0', '#2a2f3a', '#ffe066', ['밤고양이', '그림자냥', '달그림자냥'], '어두운 밤에도 눈이 반짝반짝 빛나요.'],
  ['s11', 'star', 1, 11, 'hippo', 'sparkle', '#c9a7ff', '#f0e6ff', '#7a5ac0', '#1b1f3b', ['별하마', '꿈하마', '은하하마'], '하품을 하면 입에서 별이 퐁퐁 나와요.'],
];

// 전설 10종 (진화 없음): [id, 속성, 공격력, 종류, 효과, 색1, 색2, 색3, 눈색, 이름, 설명, {sea, tails}]
const LEGENDS = [
  ['x1', 'star', 28, 'lion', 'bolt', '#ffd23f', '#fff7d1', '#e0a10a', '#2fb8ff', '황금사자왕', '모든 몽몽이가 존경하는 섬의 수호자.'],
  ['x2', 'fire', 29, 'dragon', 'flame', '#e0301e', '#ffcf5c', '#2a0f0a', '#ffe066', '화산황룡', '화산 깊은 곳에서 섬을 따뜻하게 지켜요.'],
  ['x3', 'water', 28, 'dragon', 'bubble', '#2bb6c9', '#e8fdff', '#106b80', '#ffe066', '바다용왕', '파도를 노래로 잠재우는 바다의 왕.', { sea: true }],
  ['x4', 'leaf', 28, 'dragon', 'leaf', '#2e8b3e', '#d8f5c4', '#6b4a22', '#ffe066', '세계수룡', '천 년을 자란 나무의 마음을 가진 용이에요.'],
  ['x5', 'star', 29, 'wolf', 'bolt', '#7ec8e3', '#fdf6e3', '#2d5d8a', '#ffe066', '천둥늑대왕', '번개 구름을 타고 섬을 한 바퀴 돌며 지켜요.'],
  ['x6', 'star', 28, 'dragon', 'shadow', '#3d2470', '#bfa3ff', '#140a30', '#ff4fd8', '그림자용', '밤하늘을 덮을 만큼 큰 날개를 가졌지만, 별을 지키는 착한 용이에요.'],
  ['x7', 'water', 29, 'fox', 'ice', '#d8f3ff', '#ffffff', '#6fb7e6', '#2fb8ff', '눈꽃구미호', '숨결 한 번에 눈꽃 천 송이가 피어나요.', { tails: 5 }],
  ['x8', 'fire', 30, 'bear', 'rock', '#5a2a1a', '#ff8a3d', '#ff5a1f', '#ffcf4a', '용암거곰', '느리지만 누구보다 든든한 섬의 방패.'],
  ['x9', 'leaf', 29, 'tiger', 'leaf', '#f6f3e8', '#ffffff', '#3a5a2a', '#5fd06a', '백호', '지나가는 곳마다 봄이 찾아오는 하얀 호랑이.'],
  ['x10', 'water', 30, 'shark', 'bubble', '#6c7cff', '#ffd6f8', '#2a2f8a', '#ffe066', '하늘상어왕', '하늘을 헤엄치며 무지개를 그려요.'],
  ['x11', 'star', 29, 'unicorn', 'sparkle', '#fff6fb', '#ffffff', '#ff8ad8', '#1b1f3b', '무지개유니콘왕', '하늘에 무지개 다리를 놓아 친구들을 이어 줘요.'],
  ['x12', 'water', 29, 'whale', 'bubble', '#3a4fb0', '#cfe0ff', '#ffd23f', '#1b1f3b', '별고래', '밤바다를 헤엄치며 하늘에 별을 뿌려요.', { noWings: true }],
];

const jo = w => { const c = w.charCodeAt(w.length - 1); return w + ((c - 0xac00) % 28 > 0 ? '이' : '가'); };
const darker = (hex, k) => {
  const n = parseInt(hex.slice(1), 16), f = c => Math.max(0, Math.min(255, Math.round(c * k)));
  return '#' + [f(n >> 16), f((n >> 8) & 255), f(n & 255)].map(v => v.toString(16).padStart(2, '0')).join('');
};

export const MONS = [];
for (const [id, el, r, atk, kind, fx, c1, c2, c3, ec, names, desc, opt = {}] of LINES) {
  names.forEach((name, s) => {
    const sid = s === 0 ? id : `${id}_${s + 1}`;
    MONS.push({
      id: sid, line: id, stage: s + 1, name, el, r, atk: atk + STAGE_ATK[s], kind, fx,
      c1: s === 2 ? darker(c1, 0.92) : c1, c2, c3, ec, scale: STAGE_SCALE[s], sea: !!opt.sea, tails: opt.tails || (kind === 'fox' && s === 2 && name.includes('구미호') ? 3 : 1),
      wings: false, halo: false,
      next: s < 2 ? `${id}_${s + 2}` : null, prev: s === 0 ? null : s === 1 ? id : `${id}_2`,
      desc: s === 0 ? desc : `${jo(names[s - 1])} 진화한 모습. ${desc}`,
    });
  });
}
for (const [id, el, atk, kind, fx, c1, c2, c3, ec, name, desc, opt = {}] of LEGENDS) {
  MONS.push({ id, line: id, stage: 0, name, el, r: 4, atk, kind, fx, c1, c2, c3, ec, scale: 1.2, sea: !!opt.sea, tails: opt.tails || 1, wings: !opt.noWings, halo: true, next: null, prev: null, desc });
}

export const MON = Object.fromEntries(MONS.map(m => [m.id, m]));
export const GACHA_POOL = MONS.filter(m => m.stage <= 1); // 1단계 + 전설
export const PRACTICE = { id: 'p0', line: 'p0', stage: 1, name: '연습몽', el: 'star', r: 1, atk: 9, kind: 'bear', fx: 'bubble', c1: '#d9dce6', c2: '#ffffff', c3: '#8a90a6', ec: '#1b1f3b', scale: 1, wings: false, halo: false, desc: '연습 상대용 카드' };
MON.p0 = PRACTICE;

// 첫 버전(24종) 카드 번호 → 지금 번호
export const OLD_ID = { f6: 'f8_3', w6: 'w6_3', l6: 'l6_3', s5: 's5_3', s6: 'x1' };
