// 정상 날씨: 기상청 단기예보(공공데이터, 출처표시). 맥미니 비서 HIKE-01이 발표 때마다 정상 8곳 요약 파일을 올리고 앱은 그 파일만 읽는다.
// 기상청 키는 앱에 없다. 12/1 본인: 광고를 붙이기 전 상업 이용 가능한 공공데이터로 교체(이전 Open-Meteo는 비상업 무료).
export const WEATHER_URL = "https://gmldyd4771.github.io/sns-media/weather/hike-weather.json";

// 체감온도(겨울철, 기상청이 쓰는 JAG/TI 식): 기온 10℃ 이하·바람 1.3m/s 이상일 때
export function feelsLike(temp, windMs) {
  const v = windMs * 3.6;
  if (temp > 10 || windMs < 1.3) return temp;
  return 13.12 + 0.6215 * temp - 11.37 * v ** 0.16 + 0.3965 * temp * v ** 0.16;
}

// 일출·일몰(한국 시간, NOAA 근사식, 몇 분 오차)
export function sunTimes(lat, lon, date = new Date()) {
  const rad = Math.PI / 180, day = Math.floor((Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()) - Date.UTC(date.getUTCFullYear(), 0, 0)) / 864e5);
  const g = (2 * Math.PI / 365) * (day - 1);
  const eq = 229.18 * (0.000075 + 0.001868 * Math.cos(g) - 0.032077 * Math.sin(g) - 0.014615 * Math.cos(2 * g) - 0.040849 * Math.sin(2 * g));
  const decl = 0.006918 - 0.399912 * Math.cos(g) + 0.070257 * Math.sin(g) - 0.006758 * Math.cos(2 * g) + 0.000907 * Math.sin(2 * g) - 0.002697 * Math.cos(3 * g) + 0.00148 * Math.sin(3 * g);
  const ha = Math.acos(Math.cos(90.833 * rad) / (Math.cos(lat * rad) * Math.cos(decl)) - Math.tan(lat * rad) * Math.tan(decl)) / rad;
  const fmt = (minUtc) => { const m = Math.round(minUtc + 540) % 1440; return `${String(Math.floor(m / 60)).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}`; };
  return { sunrise: fmt(720 - 4 * (lon + ha) - eq), sunset: fmt(720 - 4 * (lon - ha) - eq) };
}

// 산행 주의 문구(사실 기반 기준, 판단은 본인)
export function cautions(cur) {
  const out = [];
  if (cur.feels <= -10) out.push(`체감 ${Math.round(cur.feels)}℃: 방한 장갑·모자·여벌 옷`);
  else if (cur.feels <= 0) out.push("영하 체감: 보온 준비");
  if (cur.wind >= 10) out.push(`바람 ${cur.wind.toFixed(1)}m/s(격자 평균): 능선은 더 셀 수 있음`);
  if (/비|소나기/.test(cur.text)) out.push("비: 미끄럼 주의");
  if (/눈/.test(cur.text)) out.push("눈: 아이젠 필요");
  return out;
}

// 요약 파일 → 화면용 값
export function parse(file, peak, now = new Date()) {
  const rows = file?.peaks?.[peak.id];
  if (!rows?.length) throw new Error("이 정상 예보 없음");
  const c = rows[0];
  const cur = { temp: c.temp, wind: c.wind, text: c.text, feels: feelsLike(c.temp, c.wind) };
  return { at: file.updated, base: file.base, ...cur, ...sunTimes(peak.lat, peak.lon, now),
    hours: rows.map((h) => ({ time: h.time, temp: h.temp, pop: h.pop, wind: h.wind, text: h.text })),
    cautions: cautions(cur), note: file.note || "" };
}

export async function fetchWeather(peak, fetcher = fetch) {
  const key = `kma:${peak.id}`;
  try {
    const res = await fetcher(`${WEATHER_URL}?t=${Math.floor(Date.now() / 600000)}`);  // 10분 단위로 새로 받음
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = { ...parse(await res.json(), peak), saved: Date.now() };
    try { localStorage.setItem(key, JSON.stringify(data)); } catch {}
    return { data, offline: false };
  } catch (e) {
    let cached = null;
    try { cached = JSON.parse(localStorage.getItem(key) || "null"); } catch {}
    if (cached) return { data: cached, offline: true };
    throw e;
  }
}
