// Firebase 설정값 — setup.html 안내대로 Firebase 콘솔에서 복사해 붙여 넣기
// 비워 두면 '로컬 모드'로 동작해요 (기록은 이 기기에만, 온라인 대결은 꺼짐)
export const FIREBASE_CONFIG = {
  apiKey: 'AIzaSyAnUf5DFangibE3w0Xm5mxdX31N4nvcFo4',
  authDomain: 'monstudy-a1ccf.firebaseapp.com',
  databaseURL: 'https://monstudy-a1ccf-default-rtdb.asia-southeast1.firebasedatabase.app',
  projectId: 'monstudy-a1ccf',
  storageBucket: 'monstudy-a1ccf.firebasestorage.app',
  messagingSenderId: '349770863629',
  appId: '1:349770863629:web:0f10030ec56ba507473144',
};

// 자연 음성 서버 (tools/tts-proxy.gs 를 Apps Script 웹 앱으로 배포한 주소)
// url이 비어 있으면 기기 기본 음성을 써요
export const TTS = {
  url: 'https://script.google.com/macros/s/AKfycbytp5sszV9MxNayO14WMPxu4yiV89akNn2IWsiuU2KeOTAkjA6cHXzp-eyTruJimePT/exec',
  token: '',
  voice: 'Aoede',
};

// MKL WORLD 학급 허브(우리반 체크보드 classcheck)의 연결 코드 — 교사 현황판 '허브 연결'의 기본값
// 반마다 교사 현황판에서 [연결 저장]을 눌러야 그 반이 허브 로그인(학급 비밀번호)·MKL 적립을 써요
export const HUB_DEFAULT = 'AIzaSyD5dz7lP6ms7ugJcKFAJkzSB1kgjJUqdpM.classcheck-a6747.asia-southeast1';

// 수학·문해 엔진(wonri-engine) 주소 — 같은 GitHub Pages 출처의 형제 저장소를 먼저, 안 되면 원본 주소
export const ENGINE_URLS = [
  new URL('../../wonri-engine/v1/', import.meta.url).href,
  'https://isbg9493-pixel.github.io/wonri-engine/v1/',
];
