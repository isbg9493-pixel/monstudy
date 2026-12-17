// 학습 단계와 경제 규칙 상수 — 숫자는 여기에서만 바꾼다
export const LEVELS = [
  { lv: 0, name: '4세', short: '4살', young: true },
  { lv: 1, name: '5세', short: '5살', young: true },
  { lv: 2, name: '6~7세', short: '6~7살', young: true },
  { lv: 3, name: '1학년', short: '1학년', g: 'e1' },
  { lv: 4, name: '2학년', short: '2학년', g: 'e2' },
  { lv: 5, name: '3학년', short: '3학년', g: 'e3' },
  { lv: 6, name: '4학년', short: '4학년', g: 'e4' },
  { lv: 7, name: '5학년', short: '5학년', g: 'e5' },
  { lv: 8, name: '6학년', short: '6학년', g: 'e6' },
];
export const isYoung = lv => lv <= 2;

export const SUBJECTS = [
  { key: 'math', name: '수학', icon: '🔢', color: '#ffd451' },
  { key: 'eng', name: '영어', icon: '🔤', color: '#6fe0b8' },
  { key: 'kor', name: '국어', icon: '📖', color: '#ff8aa8' },
  { key: 'sci', name: '과학', icon: '🔬', color: '#8fd3f5' },
  { key: 'hist', name: '역사', icon: '📜', color: '#ffb877' },
  { key: 'soc', name: '사회', icon: '🌏', color: '#b8e986' },
  { key: 'gen', name: '상식', icon: '💡', color: '#d7b8ff' },
];
export const SUBJ_KEYS = SUBJECTS.map(s => s.key);

export const RULES = {
  QUIZ_LEN: 10,          // 한 번 공부할 때 문제 수
  // 찍기 막기·오답 다시 (2026-12-10)
  WRONG_LOCK: 3000,      // 틀리면 '다음'이 잠기는 시간(ms) — 해설 읽기
  RUSH_MS: 1500,         // 이보다 빨리 눌러 틀리면 '찍기'로 셈 (지문 문제는 2.2배)
  RUSH_N: 2,             // 한 판에 찍기가 이만큼이면 천천히 모드(보기 2초 잠금 · 정답 2개마다 별사탕 1)
  SLOW_WAIT: 2000,
  REDO_BONUS: 1,         // 틀린 문제를 다시 맞히면
  AGAIN_EVERY: 2,        // 🔁 문제은행 과목(과학·역사·사회·상식)에서 전에 본 문제는 정답 이만큼마다 별사탕 1 — 외운 답으로 모으기 막기 (2026-12-17)
  TYPE_RATE: 0.4,        // 수학에서 답을 직접 써 넣는 문제 비율
  // 🎯 약한 유형 더 만나기 (2026-12-16): 내 유형별 기록(stu.ts)에서 정답률이 낮은 유형을 한 판에 몇 문제 섞는다
  WEAK_N: 3,             // 한 판(10문제)에 약한 유형 문제 수
  WEAK_MIN: 4,           // 그 유형을 이만큼은 풀어 봐야 '약하다'고 본다(한두 번 틀린 것으로 정하지 않게)
  WEAK_RATE: 0.7,        // 정답률이 이보다 낮으면 약한 유형
  WEAK_AT: [3, 6, 8],    // 약한 유형이 나오는 자리(0부터) — 첫머리는 지난 오답 🔁 자리라 뒤쪽에
  GAME_NEED: 10,         // 놀이 별사탕은 오늘 문제를 이만큼 푼 뒤부터
  QUEST_BONUS: 5,        // 오늘의 할 일 3개를 모두 하면
  GACHA_MULTI: 10,       // 한꺼번에 뽑기
  CANDY_PER_RIGHT: 1,
  STREAK_N: 5, STREAK_BONUS: 2,
  DAILY_CAP: 30,         // 과목별 하루 별사탕 상한
  GACHA_COST: 10,
  START_CANDY: 10,       // 처음 입장 선물 (첫 뽑기 1회)
  RARITY_W: { 1: 40, 2: 25, 3: 18, 4: 10, 5: 5, 6: 2 },   // 뽑기 성급 확률(%) — 6★ = 👑 레전드
  DUST_DUP: { 1: 5, 2: 8, 3: 12, 4: 20, 5: 35, 6: 60 },   // 겹친 카드 → 별가루
  MAX_CARD_LV: 5, LV_ATK: 2, UPGRADE_COST: lv => lv * 10,
  MERGE_N: 3,            // 같은 카드 3장 → 2장을 합쳐 Lv+1
  EVOLVE_LV: 3,          // 진화하려면 Lv3 이상
  EVOLVE_DUST: { 1: 20, 2: 50 }, // 1→2단계, 2→3단계 별가루
  AWAKEN_DUST: { 0: 40, 2: 80 }, // 👑 레전드 각성: 레전드 → 각성, 각성 → 초월 (2026-12-17)
  GAME_DAILY: 40,        // 미니게임 하루 별사탕 상한
  GAME_MAX: 8,           // 미니게임 한 판 최대 별사탕
  LEARN_DAILY: 40,       // 배움 숲 하루 별사탕 상한
  LEARN_MAX_LV: 3,       // 배움 숲은 1학년(lv3)까지만 보임 — 높은 학년이 쉬운 문제로 별사탕을 모으지 않게
  WIN_CANDY: 5, LOSE_CANDY: 1, WIN_CANDY_DAILY: 3,
  // ⚖️ 대결 밸런스 (2026-12-17 패치) — 문제를 맞히는 것이 상성·운보다 크게
  ANS_MULT: 2,           // 정답이면 힘 ×2 (전에는 ×1.5)
  TYPE_ADV: 1.3, TYPE_DIS: 0.85, // 상성 유리 / 불리 (전에는 1.5 / 0.75) — 불리+정답(1.7) > 유리+오답(1.3)
  DICE: [0.9, 0.95, 1, 1.05, 1.1], // 🎲 기세 주사위: 라운드마다 각자 하나 (온라인 두 기기가 같은 값). 가장 나쁜 눈이어도 불리+정답(1.53) > 유리+오답(1.43)
  AI_RIGHT: 0.65,        // 로봇 몽 정답률 (전에는 0.7)
  AI_BAND: 0.1,          // 로봇 몽 카드는 내 카드 한 장 한 장의 공격력 ±10%
  ROUND_TIME: { young: 0, old: 20 }, // 대결 문제 제한 시간(초), 0 = 없음
  ROOM_TTL: 30 * 60 * 1000,
};

// 🧭 원리 원정 (wonri-engine 단원 5칸 계단) — 별사탕은 이 섬, MKL 은 학급 허브(classcheck)
export const WONRI = {
  DAILY: 40,            // 원정 하루 별사탕 상한 (daily.wonri)
  DIDIM: 2,             // ① 디딤 끝 (단원마다 하루 한 번)
  APPLY: 2,             // ② 적용 장면 끝 (단원마다 하루 한 번)
  RIGHT: 1,             // ③ 드릴·④ 응용 첫 시도 정답 1개
  DEEP: 3,              // ⑤ 고난도 정답 + 한 줄 설명 (단원마다 하루 한 번)
  MKL_USE: 3,           // ④ 응용 통과 → MKL (단원마다 하루 한 번, 허브 앱 상한 안에서)
  MKL_DEEP: 5,          // ⑤ 고난도 정답 + 한 줄 설명 → MKL
  WRITE_MIN: 8,         // 한 줄 설명 최소 글자
  BASE_GRADE: 'e5',     // 내 학년 원정이 아직 없을 때 둘러볼 학년
  // 🎁 원리 캡슐: 단원 5칸을 모두 처음 통과하면 1개 (단원마다 한 번). 공짜 뽑기 + 3★ 이상 + 노선 속성 몽몽이
  CAP_RARITY_W: { 3: 60, 4: 25, 5: 11, 6: 4 },
  CAP_MAX: 20,          // 모아 둘 수 있는 캡슐 수
  LINE_EL: { sense: 'light', change: 'time', area: 'earth', relation: 'elec', shape: 'crystal', logic: 'metal', // 노선 → 몽몽이 속성 (수학) — 원리 캡슐은 이 속성 몽몽이가 먼저
    word: 'flower', sentence: 'sound', structure: 'steam', infer: 'star', judge: 'fire', express: 'rainbow' },     // (문해)
  LINE_ICON: { sense: '🔢', change: '📈', area: '🟩', relation: '🔗', shape: '🔷', logic: '🧠',
    word: '🧩', sentence: '🦴', structure: '🏠', infer: '🔍', judge: '⚖️', express: '✍️' },
};

// 학년대 화면 테마 (PLAN §9): young 유아~2학년(lv0~4) · mid 3~4학년(lv5~6) · upper 5~6학년(lv7~8)
export const themeOf = lv => (lv <= 4 ? 'young' : lv <= 6 ? 'mid' : 'upper');

// 성급 1★~6★ — 속성(불·물·풀·별)마다 모든 성급이 있다. 6★ = 👑 레전드
export const RARITY = {
  1: { name: '보통', stars: '1★', color: '#9aa3b5' },
  2: { name: '고급', stars: '2★', color: '#4fc47a' },
  3: { name: '희귀', stars: '3★', color: '#4d9bff' },
  4: { name: '영웅', stars: '4★', color: '#a66bff' },
  5: { name: '신화', stars: '5★', color: '#ff5a7a' },
  6: { name: '레전드', stars: '👑6★', color: '#ffb21e' },
};

// 속성 20개 (2026-12-10 그림판) — beats: 이 속성이 강한 두 속성 (대결 힘 ×RULES.TYPE_ADV, 거꾸로면 ×TYPE_DIS)
// 2026-12-17: 모든 속성이 강한 상대 둘·약한 상대 둘이 되게 7곳을 고침(전에는 약한 상대가 1~3개로 들쭉날쭉)
// 순서 = 그림판 줄 순서(mons.js EL_ORDER). 옛 키 fire·water·leaf·star 는 그대로(leaf=풀·자연, star=우주)
export const ELEMENTS = {
  fire:    { name: '불',     icon: '🔥', color: '#ff7a4d', beats: ['leaf', 'ice'] },
  water:   { name: '물',     icon: '💧', color: '#4db3ff', beats: ['fire', 'earth'] },
  leaf:    { name: '풀',     icon: '🌿', color: '#5fcf6a', beats: ['water', 'elec'] },
  elec:    { name: '전기',   icon: '⚡', color: '#f5c518', beats: ['water', 'dark'] },
  earth:   { name: '대지',   icon: '🪨', color: '#b4804e', beats: ['elec', 'fire'] },
  ice:     { name: '얼음',   icon: '❄️', color: '#7fd6f5', beats: ['light', 'wind'] },
  wind:    { name: '바람',   icon: '🌬️', color: '#5fd3bf', beats: ['sound', 'steam'] },
  light:   { name: '빛',     icon: '✨', color: '#f2c94c', beats: ['dark', 'ghost'] },
  dark:    { name: '어둠',   icon: '🌙', color: '#6b5bb5', beats: ['star', 'rainbow'] },
  star:    { name: '우주',   icon: '🌌', color: '#8a6bff', beats: ['time', 'poison'] },
  metal:   { name: '강철',   icon: '⚙️', color: '#8c97ab', beats: ['wind', 'crystal'] },
  poison:  { name: '독',     icon: '🧪', color: '#a35fd6', beats: ['leaf', 'flower'] },
  crystal: { name: '보석',   icon: '💎', color: '#56b8e8', beats: ['light', 'sweet'] },
  sound:   { name: '소리',   icon: '🎵', color: '#ff8fc8', beats: ['crystal', 'ghost'] },
  time:    { name: '시간',   icon: '⏰', color: '#3fb6a8', beats: ['flower', 'rainbow'] },
  ghost:   { name: '유령',   icon: '👻', color: '#9aa8f0', beats: ['time', 'metal'] },
  sweet:   { name: '달콤',   icon: '🍭', color: '#ff86ad', beats: ['poison', 'sound'] },
  flower:  { name: '꽃',     icon: '🌸', color: '#f07fb0', beats: ['earth', 'sweet'] },
  rainbow: { name: '무지개', icon: '🌈', color: '#c084fc', beats: ['star', 'steam'] },
  steam:   { name: '증기',   icon: '♨️', color: '#c0874f', beats: ['metal', 'ice'] },
};
/** a 속성이 b 속성에 강한가 */
export const beats = (a, b) => !!(ELEMENTS[a] && ELEMENTS[a].beats.includes(b));
/** a 속성에 강한 속성들 (a 가 약한 상대) */
export const weakTo = a => Object.keys(ELEMENTS).filter(k => ELEMENTS[k].beats.includes(a));

export const today = () => {
  const d = new Date(Date.now() + 9 * 3600e3); // 한국 시간 기준 날짜
  return d.toISOString().slice(0, 10);
};

// ---------- 몽몽 마을 (땅 사기 · 집 짓기 · 꾸미기) ----------
export const VILLAGE = {
  COLS: 4, ROWS: 3,                       // 땅 12칸
  CELLS: 5,                               // 땅 한 칸 = 5×5 꾸미기 칸
  PLOT_PRICE: owned => 30 + owned * 20,   // 땅값: 30, 50, 70 …
  RECOLOR: 3,                             // 벽·지붕 색 바꾸기
  HOUSES: {
    cottage: { name: '통나무집', icon: '🛖', price: 40 },
    mushroom: { name: '버섯집', icon: '🍄', price: 60 },
    brick: { name: '벽돌집', icon: '🏠', price: 80 },
    tower: { name: '별탑', icon: '🗼', price: 110 },
    castle: { name: '꼬마 성', icon: '🏰', price: 150 },
  },
  WALLS: ['#fff6e3', '#ffd6a5', '#ffe066', '#b9fbc0', '#a0c4ff', '#ffc6ff', '#d0d1ff', '#e9e1cc'],
  ROOFS: ['#ff8aa8', '#ff7a4d', '#5fcf6a', '#4db3ff', '#b48cff', '#8a5a2b', '#ffd451', '#1b1f3b'],
  ITEMS: {
    flower_r: { name: '빨간 꽃', icon: '🌷', price: 3 },
    flower_y: { name: '노란 꽃', icon: '🌼', price: 3 },
    sunflower: { name: '해바라기', icon: '🌻', price: 5 },
    mushroom: { name: '버섯', icon: '🍄', price: 4 },
    bush: { name: '덤불', icon: '🌿', price: 6 },
    tree: { name: '나무', icon: '🌳', price: 12 },
    appletree: { name: '사과나무', icon: '🍎', price: 18 },
    fence: { name: '울타리', icon: '🪵', price: 2 },
    stone: { name: '징검돌', icon: '🪨', price: 2 },
    lamp: { name: '가로등', icon: '🏮', price: 10 },
    bench: { name: '벤치', icon: '🪑', price: 10 },
    mailbox: { name: '우체통', icon: '📮', price: 8 },
    pond: { name: '연못', icon: '💧', price: 15 },
    bonfire: { name: '모닥불', icon: '🔥', price: 10 },
    pumpkin: { name: '호박', icon: '🎃', price: 6 },
    snowman: { name: '눈사람', icon: '⛄', price: 12 },
    tent: { name: '텐트', icon: '⛺', price: 20 },
    slide: { name: '미끄럼틀', icon: '🛝', price: 25 },
    flag: { name: '깃발', icon: '🚩', price: 6 },
    statue: { name: '별 동상', icon: '⭐', price: 30 },
  },
};

// 집 자리(뒤쪽 가운데 3×2칸)에는 물건을 놓을 수 없다
export const isHouseCell = (cx, cz) => cz <= 1 && cx >= 1 && cx <= 3;
