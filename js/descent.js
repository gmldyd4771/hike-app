// 하산 시각 계산기: 입력값은 브라우저 안에서만 계산한다(저장·전송 없음).
// 걷는 시간은 네이스미스 규칙(평지 시속 5km + 오르막 600m마다 1시간)에 체력 배수를 곱한 추정값이다.
export const PACE = { slow: 1.3, normal: 1.0, fast: 0.85 };  // 가정: 초보·겨울 / 보통 / 산행 잦음
export const REST_PER_HOUR = 10;   // 1시간 걸을 때마다 쉬는 시간(분), 가정
export const BUFFER_MIN = 60;      // 일몰 전 여유(분), 이 계산기 기준

const toMin = (hhmm) => { const [h, m] = hhmm.split(':').map(Number); return h * 60 + m; };
const fmt = (min) => { const m = ((Math.round(min) % 1440) + 1440) % 1440; return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`; };
const dur = (min) => { const m = Math.round(min); return m >= 60 ? `${Math.floor(m / 60)}시간 ${m % 60}분` : `${m}분`; };

export function plan(km, climbM, pace, sunset) {
  if (!(km > 0 && km <= 60 && climbM >= 0 && climbM <= 3000 && PACE[pace] && /^\d\d:\d\d$/.test(sunset))) return { ok: false };
  const walk = (km / 5 + climbM / 600) * 60 * PACE[pace];
  const total = walk + Math.floor(walk / 60) * REST_PER_HOUR;
  const finish = toMin(sunset) - BUFFER_MIN;
  const start = finish - total;
  return { ok: true, walk: dur(walk), total: dur(total), totalMin: Math.round(total), finish: fmt(finish),
    start: fmt(start), early: start < 4 * 60 };  // 새벽 4시 전 출발이 필요하면 경고
}
