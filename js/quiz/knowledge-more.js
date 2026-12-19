// 문제은행 더하기 2 (2026-12-17) — 5~6학년 구간을 과목마다 100문항 넘게 (전에는 24~34문항이라 사흘이면 같은 문제가 돌았다)
// 과목별 파일(more-*.js)의 문항을 5~6학년 구간(3)에 이어 붙인다. 다른 구간을 늘릴 때는 해당 칸에 배열을 넣으면 된다
import SCI from './more-sci.js?v=20261220a';
import HIST from './more-hist.js?v=20261220a';
import SOC from './more-soc.js?v=20261220a';
import GEN from './more-gen.js?v=20261220a';

export const MORE = {
  sci: [[], [], [], SCI],
  hist: [[], [], [], HIST],
  soc: [[], [], [], SOC],
  gen: [[], [], [], GEN],
};
