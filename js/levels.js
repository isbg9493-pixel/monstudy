// 학습 단계와 경제 규칙 상수 — 숫자는 여기에서만 바꾼다
export const LEVELS = [
  { lv: 0, name: '4세', short: '4살', young: true },
  { lv: 1, name: '5세', short: '5살', young: true },
  { lv: 2, name: '6~7세', short: '6~7살', young: true },
  { lv: 3, name: '1학년', short: '1학년' },
  { lv: 4, name: '2학년', short: '2학년' },
  { lv: 5, name: '3학년', short: '3학년' },
  { lv: 6, name: '4학년', short: '4학년' },
  { lv: 7, name: '5학년', short: '5학년' },
  { lv: 8, name: '6학년', short: '6학년' },
];
export const isYoung = lv => lv <= 2;

export const SUBJECTS = [
  { key: 'math', name: '수학', icon: '🔢', color: '#ffd451' },
  { key: 'eng', name: '영어', icon: '🔤', color: '#6fe0b8' },
  { key: 'kor', name: '국어', icon: '📖', color: '#ff8aa8' },
];

export const RULES = {
  QUIZ_LEN: 10,          // 한 번 공부할 때 문제 수
  CANDY_PER_RIGHT: 1,
  STREAK_N: 5, STREAK_BONUS: 2,
  DAILY_CAP: 30,         // 과목별 하루 별사탕 상한
  GACHA_COST: 10,
  START_CANDY: 10,       // 처음 입장 선물 (첫 뽑기 1회)
  RARITY_W: { 1: 60, 2: 28, 3: 10, 4: 2 },
  DUST_DUP: { 1: 5, 2: 10, 3: 25, 4: 60 },
  MAX_CARD_LV: 5, LV_ATK: 2, UPGRADE_COST: lv => lv * 10,
  WIN_CANDY: 5, LOSE_CANDY: 1, WIN_CANDY_DAILY: 3,
  ROUND_TIME: { young: 0, old: 20 }, // 대결 문제 제한 시간(초), 0 = 없음
  ROOM_TTL: 30 * 60 * 1000,
};

export const RARITY = {
  1: { name: '보통', stars: '★', color: '#9aa3b5' },
  2: { name: '희귀', stars: '★★', color: '#4d9bff' },
  3: { name: '영웅', stars: '★★★', color: '#a66bff' },
  4: { name: '전설', stars: '★★★★', color: '#ffb21e' },
};

export const ELEMENTS = {
  fire: { name: '불', icon: '🔥', color: '#ff7a4d', beats: 'leaf' },
  leaf: { name: '풀', icon: '🌿', color: '#5fcf6a', beats: 'water' },
  water: { name: '물', icon: '💧', color: '#4db3ff', beats: 'fire' },
  star: { name: '별', icon: '⭐', color: '#b48cff', beats: null },
};

export const today = () => {
  const d = new Date(Date.now() + 9 * 3600e3); // 한국 시간 기준 날짜
  return d.toISOString().slice(0, 10);
};
