// 정상 지점 날씨. 시험 단계는 Open-Meteo(키 없음). 광고 수익을 붙이기 전에 기상청(공공데이터, 상업 이용 가능)으로 바꾼다.
const CODES = {
  0: "맑음", 1: "대체로 맑음", 2: "구름 조금", 3: "흐림", 45: "안개", 48: "서리 안개",
  51: "약한 이슬비", 53: "이슬비", 55: "강한 이슬비", 61: "약한 비", 63: "비", 65: "강한 비",
  66: "어는 비", 67: "강한 어는 비", 71: "약한 눈", 73: "눈", 75: "강한 눈", 77: "싸락눈",
  80: "소나기", 81: "강한 소나기", 82: "매우 강한 소나기", 85: "눈 소나기", 86: "강한 눈 소나기",
  95: "뇌우", 96: "우박 뇌우", 99: "강한 우박 뇌우",
};

export function weatherUrl(peak) {
  const q = new URLSearchParams({
    latitude: peak.lat, longitude: peak.lon, elevation: peak.ele, timezone: "Asia/Seoul", forecast_days: "2",
    wind_speed_unit: "ms",
    current: "temperature_2m,apparent_temperature,wind_speed_10m,wind_gusts_10m,precipitation,weather_code",
    hourly: "temperature_2m,precipitation_probability,wind_speed_10m,weather_code",
    daily: "sunrise,sunset",
  });
  return `https://api.open-meteo.com/v1/forecast?${q}`;
}

// 산행 주의 문구(사실 기반 기준, 판단은 본인)
export function cautions(cur) {
  const out = [];
  if (cur.apparent_temperature <= -10) out.push(`체감 ${Math.round(cur.apparent_temperature)}℃: 방한 장갑·모자·여벌 옷`);
  else if (cur.apparent_temperature <= 0) out.push("영하 체감: 보온 준비");
  if (cur.wind_gusts_10m >= 15) out.push(`돌풍 ${Math.round(cur.wind_gusts_10m)}m/s: 능선 주의`);
  if (cur.precipitation > 0) out.push("강수 중: 미끄럼 주의");
  if ([71, 73, 75, 77, 85, 86].includes(cur.weather_code)) out.push("눈: 아이젠 필요");
  if ([95, 96, 99].includes(cur.weather_code)) out.push("뇌우: 정상·능선 피하기");
  return out;
}

export function parse(json) {
  const c = json.current;
  const now = c.time;
  const idx = Math.max(0, json.hourly.time.findIndex((t) => t >= now));
  const hours = json.hourly.time.slice(idx, idx + 12).map((t, i) => ({
    time: t.slice(11, 16), temp: json.hourly.temperature_2m[idx + i],
    pop: json.hourly.precipitation_probability[idx + i], wind: json.hourly.wind_speed_10m[idx + i],
    text: CODES[json.hourly.weather_code[idx + i]] ?? "-",
  }));
  return {
    at: now, text: CODES[c.weather_code] ?? "-", temp: c.temperature_2m, feels: c.apparent_temperature,
    wind: c.wind_speed_10m, gust: c.wind_gusts_10m, sunrise: json.daily.sunrise[0].slice(11, 16),
    sunset: json.daily.sunset[0].slice(11, 16), hours, cautions: cautions(c),
  };
}

export async function fetchWeather(peak, fetcher = fetch) {
  const key = `weather:${peak.id}`;
  try {
    const res = await fetcher(weatherUrl(peak));
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = { ...parse(await res.json()), saved: Date.now() };
    try { localStorage.setItem(key, JSON.stringify(data)); } catch {}
    return { data, offline: false };
  } catch (e) {
    let cached = null;
    try { cached = JSON.parse(localStorage.getItem(key) || "null"); } catch {}
    if (cached) return { data: cached, offline: true };
    throw e;
  }
}
