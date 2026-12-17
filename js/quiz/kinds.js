// 문제 유형 이름표 — 교사 현황판 '유형별 정답률'과 학생 결과 화면에서 씀
// 열쇠 = 생성기 함수 이름(math.js·korean.js·english.js), 문제은행 과목은 과목+단원(sciLife — knowledge.js 의 '#life' 태그). b0~b3 은 2026-12-17 전 기록(구간)
export const KIND = {
  math: {
    countSmall: '수 세기', moreGroup: '많은 쪽', nextNum: '다음 수', biggerNum: '크기 비교', split10: '가르기', join10: '모으기', make10: '10 만들기',
    carryAdd: '받아올림 덧셈', borrowSub: '받아내림 뺄셈', tensOnes: '10묶음과 낱개', add2d1d: '(두 자리)+(한 자리)', wordAdd1: '덧셈·뺄셈 문장제', missingAdd: '□ 구하기(덧·뺄셈)', compareSum: '식 크기 비교',
    timesTable: '곱셈구구', missingFactor: '□ 구하기(곱셈)', add2d2d: '두 자리 덧셈', sub2d2d: '두 자리 뺄셈', placeValue3: '세 자리 수', wordMul: '곱셈 문장제', missingSub2d: '□ 구하기(두 자리)', twoStep2: '두 단계 문장제', timeCalc: '시각 계산',
    mul2x1: '(두 자리)×(한 자리)', divide: '나눗셈', divRemain: '나머지 있는 나눗셈', fracBasic: '분수 기초', add3d: '세 자리 덧셈', divWord: '나눗셈 문장제(나머지)', fracOf: '전체의 분수만큼', perimeter: '둘레', mulWord3: '거스름돈(두 단계)',
    mul2x2: '(두 자리)×(두 자리)', bigNum: '큰 수', fracAdd: '분모 같은 분수 덧셈', divSplit: '나누어 계산하기', decAdd: '소수 덧셈·뺄셈', fracMixedSub: '대분수 뺄셈', angleTri: '삼각형의 각', roundNum: '반올림', mul3x2: '(세 자리)×(두 자리)',
    gcdQ: '최대공약수', lcmQ: '최소공배수', reduce: '약분', fracTimesN: '분수×자연수', average: '평균', mixedOps: '혼합 계산', fracAddDiff: '분모 다른 분수 덧·뺄셈', areaShape: '도형의 넓이', avgMissing: '평균으로 □ 구하기', decTimes: '소수×자연수',
    fracDivN: '분수÷자연수', percent: '백분율', decMul: '소수×소수', ratioShare: '비례배분', ratioSimple: '간단한 비', fracDivFrac: '분수÷분수', decDiv: '소수 나눗셈', discount: '할인(백분율 활용)', proportion: '비례식', volumeBox: '부피·겉넓이', circle: '원의 넓이·원주',
  },
  kor: {
    firstSound: '첫소리', readPick: '낱말-그림', vowel: '모음자', consName: '자음자 이름', makeSyl: '글자 만들기', batSyl: '받침 글자 만들기', wordPic: '글자 읽기(유창성)', picWord: '바르게 쓴 낱말', batchim: '받침 낱말',
    opposite: '반대말', mimic: '흉내 내는 말', soundSpell: '소리와 글자', punct: '문장 부호', spacing: '띄어쓰기', feeling: '마음을 나타내는 말', talk: '존중하는 대화', ctxWord: '문맥 속 낱말 뜻', spell: '맞춤법',
    proverb: '속담', idiom: '사자성어·관용 표현', honor: '높임 표현', factOpinion: '사실과 의견', figure: '비유 표현', agree: '문장 호응', passage: '글 읽기(지문)',
  },
  eng: {
    listenPick: '듣고 그림 고르기', colorNum: '색·숫자 듣기', firstLetter: '첫 글자', picToWord: '그림 → 낱말', koToEn: '우리말 → 영어', enToKo: '영어 → 우리말', spellMiss: '빠진 글자(철자)',
    sentence: '문장 빈칸(문법)', dialog: '대화 응답', opposite: '반대말', pastForm: '과거형', wordOrder: '낱말 순서', readEn: '짧은 글 읽기',
  },
  sci: { sciLife: '생명', sciMatter: '물질', sciEnergy: '운동과 에너지', sciEarth: '지구와 우주' },
  hist: { histOld: '선사~남북국', histGoryeo: '고려', histJoseon: '조선', histModern: '근현대', histCulture: '문화와 풍속' },
  soc: { socGeo: '지리와 환경', socPol: '정치·법·인권', socEco: '경제', socWorld: '세계와 통일', socLife: '생활과 안전' },
  gen: { genUnit: '수·단위·시간', genNature: '자연과 세계', genCulture: '문화와 인물', genDigital: '디지털', genLife: '생활과 안전', genSport: '체육과 놀이' },
  _bank: { b0: '유아 구간(예전 기록)', b1: '1~2학년 구간(예전 기록)', b2: '3~4학년 구간(예전 기록)', b3: '5~6학년 구간(예전 기록)' },
};
export const kindName = (subj, k) => (KIND[subj] || {})[k] || KIND._bank[k] || k;
