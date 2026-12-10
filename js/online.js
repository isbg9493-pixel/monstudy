// 온라인 대결 방 — Firebase Realtime Database
import { getFb, isOnline } from './store.js?v=20261210d';
import { RULES } from './levels.js?v=20261210d';

const ref = p => getFb().api.ref(getFb().db, p);
const api = () => getFb().api;

export const canPlayOnline = () => isOnline();

export async function createRoom(me) {
  const uid = getFb().uid;
  for (let tries = 0; tries < 8; tries++) {
    const code = String(1000 + Math.floor(Math.random() * 9000));
    const res = await api().runTransaction(ref('rooms/' + code), cur => {
      if (cur && Date.now() - (cur.created || 0) < RULES.ROOM_TTL) return; // 사용 중인 방
      return { state: 'wait', created: Date.now(), host: { uid, name: me.name, deck: me.deck, lv: me.level, left: false } };
    });
    if (res.committed) {
      api().onDisconnect(ref(`rooms/${code}/host/left`)).set(true);
      return code;
    }
  }
  throw new Error('방을 만들 수 없어요. 잠시 뒤 다시 해 봐요.');
}

export async function joinRoom(code, me) {
  const uid = getFb().uid;
  let reason = '방을 찾을 수 없어요.';
  const res = await api().runTransaction(ref('rooms/' + code), cur => {
    if (cur === null) return null; // 첫 호출은 캐시가 비어 있을 수 있음 → 서버 값으로 다시 시도됨
    if (Date.now() - (cur.created || 0) > RULES.ROOM_TTL) { reason = '오래된 방이에요.'; return; }
    if (cur.host?.uid === uid) { reason = '내가 만든 방이에요.'; return; }
    if (cur.guest && cur.guest.uid !== uid) { reason = '이미 대결 중인 방이에요.'; return; }
    if (cur.host?.left) { reason = '방장이 나갔어요.'; return; }
    cur.guest = { uid, name: me.name, deck: me.deck, lv: me.level, left: false };
    cur.state = 'play';
    return cur;
  });
  const v = res.snapshot.val();
  if (!res.committed || !v || v.guest?.uid !== uid) throw new Error(reason);
  api().onDisconnect(ref(`rooms/${code}/guest/left`)).set(true);
  return v;
}

export function watchRoom(code, cb) {
  return api().onValue(ref('rooms/' + code), s => cb(s.val()));
}

export function submitPick(code, side, round, pick) {
  return api().set(ref(`rooms/${code}/picks/${side}/${round}`), pick);
}

export async function leaveRoom(code, side, finished = false) {
  try {
    await api().onDisconnect(ref(`rooms/${code}/${side}/left`)).cancel();
    if (side === 'host' && !finished) {
      const s = await api().get(ref(`rooms/${code}/state`));
      if (s.val() === 'wait') return api().remove(ref('rooms/' + code)); // 아무도 안 온 방은 지우기
    }
    await api().set(ref(`rooms/${code}/${side}/left`), true);
  } catch (e) { console.warn('[online] leave', e); }
}
