// 몽몽이 24종 — 모두 오리지널. 외형 파라미터로 3D 모델을 절차 생성한다
// body: round | tall | blob | long   ears/tail: 아래 monster.js 부품 이름
// atk: 기본 공격력 (대결 힘의 바탕)   r: 희귀도 1~4
export const MONS = [
  // 🔥 불
  { id: 'f1', name: '불콩이', el: 'fire', r: 1, atk: 10, body: 'round', c1: '#ff8a5c', c2: '#ffe0b8', ears: 'flame', tail: 'none', desc: '콩알만 한 불씨. 기분이 좋으면 머리 불꽃이 커져요.' },
  { id: 'f2', name: '모닥곰', el: 'fire', r: 1, atk: 11, body: 'blob', c1: '#e8633d', c2: '#ffd2a1', ears: 'round', tail: 'ball', desc: '모닥불 옆에서 낮잠 자는 걸 제일 좋아해요.' },
  { id: 'f3', name: '고추뿡', el: 'fire', r: 1, atk: 12, body: 'tall', c1: '#ff4f4f', c2: '#7bd16a', ears: 'sprout', tail: 'none', desc: '매운 걸 먹으면 뿡! 하고 불꽃을 뿜어요.' },
  { id: 'f4', name: '불꼬리냥', el: 'fire', r: 2, atk: 15, body: 'round', c1: '#ff9f43', c2: '#fff1d6', ears: 'cat', tail: 'flame', desc: '꼬리 끝 불꽃으로 밤길을 밝혀 줘요.' },
  { id: 'f5', name: '용암뿔', el: 'fire', r: 2, atk: 16, body: 'long', c1: '#c2410c', c2: '#fdba74', ears: 'horn', tail: 'flame', desc: '뿔이 따뜻해서 겨울에 인기 만점.' },
  { id: 'f6', name: '해님사자', el: 'fire', r: 3, atk: 21, body: 'round', c1: '#ffb020', c2: '#fff3c4', ears: 'mane', tail: 'flame', desc: '아침마다 섬에 해를 불러오는 대장.' },
  // 💧 물
  { id: 'w1', name: '방울몽', el: 'water', r: 1, atk: 10, body: 'tall', c1: '#5cc8ff', c2: '#e2f6ff', ears: 'drop', tail: 'none', desc: '빗방울에서 태어났어요. 톡 건드리면 출렁.' },
  { id: 'w2', name: '퐁당어', el: 'water', r: 1, atk: 11, body: 'long', c1: '#3fa9f5', c2: '#d6f0ff', ears: 'fin', tail: 'fin', desc: '퐁당퐁당 물수제비를 제일 잘 떠요.' },
  { id: 'w3', name: '조개찡', el: 'water', r: 1, atk: 12, body: 'blob', c1: '#ffb3c7', c2: '#fff0f4', ears: 'shell', tail: 'none', desc: '부끄러우면 껍데기 모자 속에 숨어요.' },
  { id: 'w4', name: '물결토끼', el: 'water', r: 2, atk: 15, body: 'round', c1: '#6ad0e8', c2: '#f0fdff', ears: 'bunny', tail: 'ball', desc: '귀를 흔들면 작은 물결이 일어나요.' },
  { id: 'w5', name: '얼음뿔', el: 'water', r: 2, atk: 16, body: 'tall', c1: '#a5e4ff', c2: '#ffffff', ears: 'horn', tail: 'none', desc: '뿔로 여름에도 시원한 바람을 만들어요.' },
  { id: 'w6', name: '파도고래', el: 'water', r: 3, atk: 21, body: 'long', c1: '#2f7de1', c2: '#cfe6ff', ears: 'spout', tail: 'fin', desc: '등에서 무지개 물줄기를 뿜는 바다의 친구.' },
  // 🌿 풀
  { id: 'l1', name: '새싹콩', el: 'leaf', r: 1, atk: 10, body: 'round', c1: '#7fd45f', c2: '#efffdf', ears: 'sprout', tail: 'none', desc: '물만 주면 하루에 한 뼘씩 쑥쑥.' },
  { id: 'l2', name: '도토링', el: 'leaf', r: 1, atk: 11, body: 'tall', c1: '#c58a4a', c2: '#f5deb8', ears: 'acorn', tail: 'none', desc: '도토리 모자를 절대 벗지 않아요.' },
  { id: 'l3', name: '이끼몽', el: 'leaf', r: 1, atk: 12, body: 'blob', c1: '#4fae5a', c2: '#c9f2b0', ears: 'none', tail: 'leaf', desc: '포근한 이끼 이불을 덮고 다녀요.' },
  { id: 'l4', name: '꽃잎냥', el: 'leaf', r: 2, atk: 15, body: 'round', c1: '#f9a8d4', c2: '#fff0f8', ears: 'flower', tail: 'leaf', desc: '지나간 자리에 꽃향기가 남아요.' },
  { id: 'l5', name: '버섯뿔', el: 'leaf', r: 2, atk: 16, body: 'tall', c1: '#ef5b5b', c2: '#fff5e8', ears: 'mushroom', tail: 'none', desc: '비 오는 날이면 키가 쑥 자라요.' },
  { id: 'l6', name: '숲거북', el: 'leaf', r: 3, atk: 21, body: 'long', c1: '#3e9b4f', c2: '#b6e59e', ears: 'tree', tail: 'leaf', desc: '등에 작은 숲을 지고 천천히 걸어요.' },
  // ⭐ 별
  { id: 's1', name: '반짝이', el: 'star', r: 1, atk: 11, body: 'round', c1: '#ffe066', c2: '#fffbe0', ears: 'star', tail: 'none', desc: '밤하늘에서 굴러떨어진 작은 별.' },
  { id: 's2', name: '구름솜', el: 'star', r: 1, atk: 12, body: 'blob', c1: '#e9e4ff', c2: '#ffffff', ears: 'cloud', tail: 'ball', desc: '폭신폭신, 안으면 잠이 솔솔 와요.' },
  { id: 's3', name: '달토끼', el: 'star', r: 2, atk: 16, body: 'tall', c1: '#fff4d6', c2: '#ffd96a', ears: 'bunny', tail: 'ball', desc: '보름달이 뜨면 떡방아를 찧어요.' },
  { id: 's4', name: '무지개몽', el: 'star', r: 2, atk: 17, body: 'round', c1: '#b48cff', c2: '#ffd6f5', ears: 'antenna', tail: 'star', desc: '비 온 뒤에만 나타나는 수줍은 친구.' },
  { id: 's5', name: '은하수룡', el: 'star', r: 3, atk: 22, body: 'long', c1: '#5b4bd6', c2: '#bfb3ff', ears: 'horn', tail: 'star', desc: '꼬리에 은하수가 흘러요.' },
  { id: 's6', name: '별빛왕관', el: 'star', r: 4, atk: 28, body: 'round', c1: '#ffd23f', c2: '#fff7d1', ears: 'crown', tail: 'star', desc: '모든 몽몽이가 존경하는 섬의 수호자.' },
];
export const MON = Object.fromEntries(MONS.map(m => [m.id, m]));
// 연습 카드(카드가 3장보다 적을 때 컴퓨터 대결용) — 도감에는 없음
export const PRACTICE = { id: 'p0', name: '연습몽', el: 'star', r: 1, atk: 9, body: 'blob', c1: '#d9dce6', c2: '#ffffff', ears: 'none', tail: 'none', desc: '연습 상대용 카드' };
MON.p0 = PRACTICE;
