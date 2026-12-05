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
