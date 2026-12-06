# MKL WORLD · 몽몽 카드섬 — 규칙집 (CLAUDE.md)

**MKL WORLD**(Math · Korean · Literacy)의 학생 앱 본체. 학급 허브는 classcheck(명단·학급 비밀번호·MKL 장부), 문제·단원은 wonri-engine. 전체 설계: `wonri-engine/PLAN.md`.

4세~초등 6학년이 문제를 풀어 별사탕(코인)을 모으고, 3D 뽑기 기계에서 몽몽이(캐릭터)를 뽑아
카드 도감을 채우고, 카드로 컴퓨터·친구와 대결하는 학습 게임 웹앱.

## 1. 기술 스택
- 순수 HTML/CSS/JS (ES Module), 빌드 도구 없음 → GitHub Pages에 그대로 배포
- 3D: Three.js 0.170 (jsDelivr importmap), 물리: Rapier3D compat 0.14 (뽑기 기계 안 캡슐만)
- 애니메이션: GSAP 3.12
- 서버: Firebase (익명 로그인 + Realtime Database). `js/config.js`가 비어 있으면 **로컬 모드**(localStorage)로 동작, 온라인 대결만 꺼짐
- 음성: 자연 음성 서버(Apps Script → Google Cloud TTS Chirp 3 HD, config.js TTS.url) 우선, 없으면 Web Speech API (4~7세 단계는 문제를 자동으로 읽어 줌)

## 2. 파일 구조 (역할별)
```
index.html            학생용 앱 (모든 화면 sheet)
learn.html            배움 숲 (빌드 결과물 — 직접 고치지 말고 learn/src 수정 후 tools/build-learn.py)
learn/theme.css       배움 숲에 몽몽 디자인 입히기 (원본 CSS 뒤에 덮어씀) + 몽몽 짝꿍·별사탕 표시
learn/src/*.html      배움 숲 원본 (가정용 '배움마을' Apps Script에서 가져온 Core·Literacy·Gym·Think·Life)
teacher.html          교사 현황판 (반 코드 + 교사 PIN)
setup.html            다른 선생님용 Firebase 설정 안내 + 반 만들기
css/style.css         디자인 시스템 + 화면 스타일
js/config.js          Firebase 설정값 (비어 있으면 로컬 모드)
js/store.js           저장 계층 (Firebase ↔ localStorage 동일 API), 해시, 학생 데이터 정규화
js/levels.js          학습 단계 정의(0~8), 경제 규칙 상수
js/quiz/math.js       수학 문제 생성기 (시각화 정보 포함)
js/quiz/english.js    영어 문제 데이터/생성기
js/quiz/korean.js     국어 문제 데이터/생성기
js/quiz/visual.js     시각 힌트 렌더러 (SVG: 점, 10칸, 수직선, 넓이, 배열, 분수 막대)
js/quiz/knowledge.js  과학·역사·사회·상식 문제은행 (4구간: 유아/1~2/3~4/5~6학년)
js/quiz/index.js      과목별 문제 뽑기 통합 + 정답 검사
js/mons.js            몽몽이 100종 (30계열×3단계 + 전설 10), 뽑기 풀, 옛 id 이전표
js/games.js           미니게임 3종 (별사탕 받기·짝 맞추기·몽몽 잡기)
js/config.js 의 HUB_DEFAULT  체크보드(허브) 연결 코드 기본값 · ENGINE_URLS 엔진 주소(형제 저장소 → 원본)
js/engine.js          wonri-engine 불러오기(loadEngine: init + widgets.css·q.css) · MKL 은행 도구(loadBankClient = 엔진 v1/bank-client.js)
js/wonri.js           🧭 원리 원정: 학년 지도 → 단원 → 5칸 계단(디딤·적용 장면·드릴·응용·생각 고난도), 별사탕·MKL 보상
tools/check-wonri.mjs 원정 화면 jsdom 시뮬레이션 (npm i jsdom 후 node tools/check-wonri.mjs)
js/learn-bridge.js    배움 숲 서버 대역: google.script.run → 학습 기록 저장/상태 계산/부모 리포트, 보상은 postMessage로 섬에 전달
js/three/village.js   몽몽 마을 3D: 땅 12칸, 집 5종, 꾸미기 물건 20종, 끌기·핀치 카메라
js/three/monster.js   몽몽이 3D 절차 생성 (툰 + 외곽선, 무늬·목도리·날개·후광) + 카드 썸네일 렌더
js/three/decor.js     섬 꾸미기 (하늘 돔, 해·달, 무지개, 풍차, 등대, 열기구, 나비, 밤 모드)
js/three/scene.js     렌더러, 섬(홈), 뽑기 기계(물리), 진화 연출, 대결 무대
js/battle.js          대결 규칙 엔진 (순수 함수) + AI
js/online.js          온라인 방 만들기/참가/진행 (RTDB)
js/voice.js           목소리: 자연 음성(tools/tts-proxy.gs, Chirp 3 HD 한·영) → 실패 시 기기 음성(가장 자연스러운 목소리 자동 선택), IndexedDB 저장
js/ui.js              공용 UI (토스트, 시트 열기/닫기, 카드 DOM, 숫자패드)
js/app.js             상태 흐름 · 화면 연결 (진입점)
database.rules.json   RTDB 보안 규칙
```

## 3. 학습 단계 (level 0~8)
| lv | 대상 | 수학 핵심 |
|---|---|---|
| 0 | 4세 | 1~5 세기, 많은 쪽 |
| 1 | 5세 | 1~10 세기, 다음 수, 크기 비교 |
| 2 | 6~7세 | 가르기·모으기, 10 만들기 (10칸 틀) |
| 3 | 1학년 | 10을 넘는 덧셈(수직선 이동), 뺄셈, 10묶음 |
| 4 | 2학년 | 곱셈구구(배열), 두 자리 덧뺄셈, 세 자리 수 |
| 5 | 3학년 | (두 자리)×(한 자리) 넓이 나누기, 나눗셈, 분수 기초 |
| 6 | 4학년 | (두 자리)×(두 자리) 넓이 모델, 큰 수, 분수 덧셈 |
| 7 | 5학년 | 약수·배수, 약분, 분수×자연수, 평균 |
| 8 | 6학년 | 분수÷자연수, 비율·백분율, 소수 곱셈, 비례배분 |

수학 원칙: **수는 움직이는 것(수직선 이동), 곱셈은 넓이, 분수는 나눈 것** — 모든 수학 문제에 `visual` 힌트를 붙인다.
과목 7개: 수학·영어·국어(생성기) + 과학·역사·사회·상식(문제은행, lv0~2 / 3~4 / 5~6 / 7~8 구간, 아래 구간 20% 복습).
유아 단계는 보기마다 🔊(보기 읽어 주기) 버튼이 붙고, 보기가 모두 이모지면 그림 보기로 크게 보인다.
lv 0~2는 글을 못 읽는 아이 기준: 자동 음성, 그림 보기, 큰 버튼, 시간 제한 없음.

## 4. 상태 흐름
```
boot → (반 코드 기억?) ─아니오→ 반 코드 입력
     → [허브 연결된 반] 체크보드 명단에서 이름 → (이 기기 bind 유효?) "N번 ○○ 맞아요?" : 학급 비밀번호(처음이면 정하기·쉬운 숫자 거절)
         → 섬 기록 없으면 단계만 고르기(이름은 명단 이름) → home
     → [연결 안 된 반] 번호 선택 → (처음?) 이름·단계 입력 + PIN 만들기 : PIN 입력
     → home(3D 섬)
home → 공부(과목→문제 10개) → 별사탕 획득 → home
     → 뽑기(별사탕 10개) → 기계 손잡이 → 캡슐 굴러 나옴 → 탭해서 열기 → 카드 공개 → home
     → 공부 › 🧭 원리 원정: 학년 지도(1·2학기) → 단원 → ① 디딤(위젯) ② 적용 장면(기계식 vs 원리) ③ 드릴 ④ 응용 ⑤ 생각 고난도(사다리 힌트 + 한 줄 설명)
         앞 칸을 한 번 통과해야 다음 칸이 열림 · 날마다 다른 문제(daySeed: 날짜·sid·회차) · '새 문제로 다시' = 회차+1
     → 공부 › 🌳 배움 숲(iframe): 진단 → 오늘의 학습 → 오류 원인별 맞춤 연습 → 별사탕(하루 40) → 섬으로
     → 마을: 빈 땅 사기 → 집 짓기(5종) → 마당 꾸미기(놓기·돌리기·치우기 환불) / 집 색 바꾸기 / 친구 마을 구경
     → 놀이(미니게임 30~60초) → 별사탕 (한 판 최대 8, 하루 40)
     → 도감(100종) → 카드 → 합체 강화 / 별가루 강화 / 진화(연출) / 덱 넣기
     → 대결 → 덱 3장 고르기 → [컴퓨터 | 방 만들기 | 방 참가]
         라운드×3: 카드 고르기 → 문제 1개(각자 단계) → 동시 공개 → 승패
         2승 먼저 → 결과/보상 → home
```

## 5. 경제 규칙 (levels.js 상수)
- 정답 1개 = 별사탕 1, 5연속 정답 보너스 +2. 과목별 하루 상한 30개 (상한 후엔 연습만)
- 뽑기 1회 = 별사탕 10. 희귀도 확률: 보통 60 / 희귀 28 / 영웅 10 / 전설 2
- 중복 카드 → 별가루 (보통 5, 희귀 10, 영웅 25, 전설 60)
- 합체 강화: 같은 카드 3장 → 2장을 합쳐 Lv+1 (최대 Lv5)
- 별가루 강화: Lv n→n+1 에 별가루 n×10, 레벨당 공격력 +2
- 진화: Lv3 이상 + 별가루 (1→2단계 20, 2→3단계 50) → 카드 1장이 다음 단계 Lv1로 바뀜. 2·3단계는 진화로만 얻음
- 단계별 공격력 +0 / +7 / +16, 몸 크기 1 / 1.12 / 1.25, 2단계 목도리, 3단계 날개
- 뽑기 풀: 1단계 30종 + 전설 10종 (보통 14 / 희귀 12 / 영웅 4 / 전설 10)
- 미니게임: 한 판 최대 8, 하루 40 (daily.game)
- 대결 승리 별사탕 +5 (하루 3회까지), 패배 +1
- 배움 숲: 맞힌 문제 1 (연산 0.5, 진단 1) + 끝까지 마치면 3 → 하루 40 (daily.learn)
- 🧭 원리 원정(WONRI): 디딤 끝 2 · 적용 장면 끝 2 (단원마다 하루 한 번) · 드릴·응용 첫 시도 정답 1 · 고난도 정답+한 줄 설명 3 → 하루 40 (daily.wonri)
  - MKL(허브 연결 반만, app 'wonri'): 응용 통과 3 · 고난도 정답+한 줄 설명(8글자 이상) 5 — 단원마다 하루 한 번(ref `wonri:{단원}:use|deep`, perDay), 하루 상한은 체크보드 💰 MKL 앱 상한(기본 10)
- 🎁 원리 캡슐(WONRI.CAP_*): 단원 5칸을 처음 모두 통과하면 1개(단원마다 한 번, stu.caps 에 노선 id, 최대 20) → 뽑기 때 캡슐부터 엶(별사탕 안 씀), 희귀 70 / 영웅 25 / 전설 5, 노선 속성(LINE_EL) 몽몽이 우선
- 마을: 땅 30·50·70…(가진 땅 수 × 20 + 30), 집 40~150, 색 바꾸기 3, 물건 2~30 (치우면 전액 환불), 땅 하나에 물건 40개

## 6. 대결 규칙 (battle.js)
- 덱 3장. 라운드마다 각자 남은 카드 1장 선택 → 각자 자기 단계 문제 1개
- 힘 = 공격력 × 상성(유리 1.5 / 불리 0.75 / 같음·별 1) × (정답 1.5 : 오답 1)
- 상성: 불 > 풀 > 물 > 불, 별은 상성 없음
- 힘이 큰 쪽이 라운드 승. 같으면 무승부. 2승 먼저 승리. 3라운드 뒤 동점이면 힘 합계로 판정
- AI: 플레이어 덱 공격력 합 ±10%로 덱 구성, 정답률 70%, 카드는 무작위(상성 모름)

## 7. Firebase 데이터 모델
```
/classes/{classCode}/meta        {name, teacherHash, createdAt}
/classes/{classCode}/students/{no}
   {name, pinHash, level, candy, dust, dex:{monId:{n,lv}}, seen:{monId:1}, deck:[id,id,id],
    stats:{math|eng|kor|sci|hist|soc|gen:{c,w}}, daily:{d:'YYYY-MM-DD',과목키..., win, game},
    wins, losses, last,
    town:{plots:{칸번호:{h, wall, roof, items:[[물건,x,z,방향]]}}},
    caps:['area',…] 원리 캡슐(노선 id),
    wonri:{u:{단원id:{cap:1(캡슐 받음), p:{칸:'첫 통과 날짜'}, t:{d, 칸:1(오늘 보상)}, r:{d, n:회차}, best:{drill,use}, note:{d,q,a,w}}}},
    learn:{stickers, logs:[{t,m,dom,skill,tier,id,ok,err,…}] (최근 400), diag:[…]}}   ← learn은 배움 숲만 씀
- 학생 저장은 update()로: 섬 앱이 모르는 learn 칸을 덮어쓰지 않게
/classes/{classCode}/keys/{no}   학생 쓰기 열쇠 = hash('skey|반|번호|PIN') — 아무도 못 읽음. 없을 때만 학생이 한 번 씀, 교사는 지움(초기화)
/classes/{classCode}/binds/{uid} {no, k} 이 기기 = 그 번호. 규칙이 '쓴 뒤의' keys/{no} 와 같을 때만 허락(열쇠 정하기와 한 번에)
/classes/{classCode}/probe/{no}  (빈 칸) 묶임이 유효한지 확인용 — 맞는 열쇠로 묶인 기기만 읽힘
/classes/{classCode}/tkey        교사 열쇠 = hash('tkey|반|교사PIN') — 아무도 못 읽음. 없을 때만 씀(반 만들 때·첫 교사 로그인)
/classes/{classCode}/thosts/{uid} 이 기기가 넣은 교사 열쇠 → tkey 와 같으면 '교사'  · /tcheck 교사만 읽힘(확인용)
  쓰기 권한: students/{no} = 교사 또는 그 번호로 묶인 기기 · link·wonri·keys 지우기 = 교사
/classes/{classCode}/link/hub   체크보드(허브) 연결 코드 'apiKey.projectId.region' — 있으면 허브 로그인
/classes/{classCode}/wonri       {all: 검수 전 문항도 내기, ok:{문항id:true} 교사 승인}
/rooms/{4자리}  {state:'wait'|'play'|'end', created, host:{uid,name,deck,left},
                 guest:{...}, picks:{host:{1:{card,ok}},guest:{...}}}
```
- PIN은 평문 저장 금지 → `store.hash()` (SHA-256, 반코드+번호 소금)
- 방 코드 충돌 → transaction으로 빈 방일 때만 생성, 참가도 guest가 비어 있을 때만 transaction
- 30분 넘은 방은 무시, 나가면 onDisconnect로 left:true

- 허브(classcheck) 쪽은 엔진 `v1/bank-client.js` 로만: 두 번째 Firebase 앱 'mkl-hub', bind/{uid}, bank/ledger·daily (규약은 classcheck CLAUDE.md MKL 규칙)
- 섬 번호 {no} = 체크보드 출석번호(sid 's07' ↔ 7). 허브 연결 반은 섬 pinHash 를 쓰지 않는다

## 8. 디자인 시스템
- 글꼴: Jua(제목·버튼), Gothic A1(본문)
- 색: 하늘 #8fd3f5, 남색 외곽선 #1b1f3b, 크림 #fff6e3, 분홍 #ff8aa8, 노랑 #ffd451, 민트 #6fe0b8
- 속성색: 불 #ff7a4d, 물 #4db3ff, 풀 #5fcf6a, 별 #b48cff
- 희귀도 테두리: 보통 회색, 희귀 파랑, 영웅 보라, 전설 금색 반짝임
- 모든 버튼 최소 56px(아이 손가락), 두꺼운 3px 남색 외곽선 + 아래 그림자 4px (눌리면 내려감)

## 9. 엣지케이스 체크리스트
- [x] Firebase 설정 없음/오프라인 → 로컬 모드, 온라인 대결 버튼 비활성 안내
- [x] CDN(Three/Rapier) 실패 → 물리 없이 애니메이션만, 3D 실패 시 2D 카드 화면으로 진행
- [x] 하루 상한 날짜 바뀜 → daily.d 비교로 리셋
- [x] 별사탕 부족 뽑기 / 카드 3장 미만 대결 → 버튼 막고 안내 (처음 입장 시 기본 카드 1장 지급, 컴퓨터 대결은 카드 부족분을 "연습 카드"로 채움)
- [x] 뽑기 연타 → 진행 중 잠금
- [x] 온라인 상대 나감 → 남은 사람 부전승, 방 정리
- [x] 같은 문제 연속 방지 (최근 출제 키 기록)
- [x] 보기 중복 방지, 정답 위치 무작위
- [x] 음성 미지원 기기 → 듣기 버튼 숨김
- [x] 음성: 문제 화면이 뜰 때 읽을 문장을 미리 받아 둠(prefetch), 6초 안에 못 받으면 기기 음성 (새 문장 만들기 약 4~5초, 저장된 문장 약 1.4초), 서버 하루 한도 넘으면 기기 음성
- [x] 기기 음성 끊김 방지: 취소 직후 80ms 늦춰 말하기, 말 객체 참조 붙잡기, 첫 터치에서 소리 잠금 풀기
- [x] 저장 실패 → 로컬에 먼저 쓰고 서버는 비동기 동기화
- [x] 첫 버전 카드 id(f6, s6 등) → OLD_ID 표로 자동 이전 (normalize)
- [x] 진화로 카드가 0장 → dex에서 빠지지만 seen에 남아 도감 '진화함' 표시, 덱의 그 카드는 진화형으로 교체
- [x] 도감 100장 썸네일 → 한 프레임에 4장씩 나눠 렌더 (fillThumbs)
- [x] 미니게임 중 3D 렌더 일시정지, 중간에 나가면 보상 없음
- [x] 밤(19~6시) → 하늘·조명 바뀌고 별·등불, 낮 → 무지개·나비
- [x] 배움 숲 iframe은 같은 출처만 메시지 받기(origin 검사), 부모 리포트 비밀번호 = 학생 PIN
- [x] 배움 숲 ↔ 섬 메시지: ready → hello(이름·별사탕·짝꿍 카드 그림), reward → candy(받은 개수, 하루 상한 반영)
- [x] 집 자리(뒤 가운데 3×2칸)에는 물건 금지, 집을 바꾸면 그 칸 물건 정리
- [x] 3D를 못 켜는 기기 → 마을 버튼 안내만
- [x] 친구 마을은 읽기 전용
- [x] 허브 연결 실패(엔진·인터넷) → 섬 비밀 숫자 방식으로 들어가고 MKL만 없음
- [x] 이 기기에 학급 로그인(bind)이 남아 있음 → "N번 ○○ 맞아요?" 확인 / "다른 친구예요" → bind 지우고 이름 고르기
- [x] 로그아웃 → 허브 bind 도 지움(다음엔 비밀번호) · 체크보드에서 PIN 초기화·전학 → 이 기기 resume 실패 → 이름 고르기
- [x] 원정 문제은행은 교사 승인(또는 엔진 reviewed)만 — 적용 장면·고난도 문항이 하나도 없으면 안내 후 넘어가기(별사탕 없음), 응용은 생성기로 채움
- [x] MKL 거절(상한·중복·꺼짐·규칙) → 한 줄 안내만, 별사탕은 그대로
- [x] 원정 도중 다른 칸으로 옮김 → 늦게 온 문제·위젯은 버림(run 번호)
- [x] 반 친구가 남의 섬 기록을 씀 → 쓰기 열쇠(keys/binds)로 막음. 열쇠는 PIN(허브 반은 학급 비밀번호)에서 만들어서 기기가 바뀌어도 같은 열쇠
- [x] 업데이트 전부터 쓰던 학생 → 다음 로그인 때 열쇠가 처음 정해짐 / '맞아요?'로 들어왔는데 이 기기 열쇠가 없음 → 비밀번호 한 번 더
- [x] 열쇠가 안 맞음(체크보드에서 PIN 초기화·누가 먼저 정함) → "섬 열쇠가 맞지 않아요" → 교사 현황판 [섬 열쇠 초기화] (섬 비밀 숫자 반은 [PIN 초기화]가 열쇠도 지움)
- [x] 교사 열쇠가 PIN과 다름 → 교사 현황판 경고(콘솔에서 tkey 지우고 다시 로그인)
- [ ] 한계: 아직 열쇠를 안 정한 번호는 다른 아이가 먼저 정할 수 있음(classcheck PIN 과 같은 한계) → 규칙 게시 후 첫날 다 같이 로그인
- [x] 원리 캡슐이 있으면 뽑기 버튼에 숫자 배지, 뽑을 때 캡슐부터 씀
- [x] 학년대 테마: body[data-theme] = young(lv0~4, 원정 문제 자동 읽기·큰 글자) / mid(lv5~6) / upper(lv7~8, 남색·민트·탐험 지도)

## 10. 작업 규칙
- 코드는 항상 파일 전체로 수정, 상수는 levels.js에만
- 문제 생성기는 `node tools/check-quiz.mjs`로 정답 자동 검증 후 반영
- 몽몽이 이름·외형은 오리지널만 사용 (기존 게임 캐릭터와 닮게 만들지 않기)
