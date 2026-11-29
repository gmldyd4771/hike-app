import test from "node:test";
import assert from "node:assert/strict";
import { checkSummit, distanceM, kstDay, RADIUS_M, autoStep } from "../js/geo.js";
import { PEAKS } from "../data/peaks.js";
import { parse, cautions, weatherUrl } from "../js/weather.js";

const hyang = PEAKS.find((p) => p.id === "deogyu");
const at = (lat, lon, accuracy = 10) => ({ lat, lon, accuracy });

test("거리 계산: 향적봉 정상에서 0m, 위도 0.001도 ≈ 111m", () => {
  assert.equal(Math.round(distanceM(hyang, hyang)), 0);
  const d = distanceM(hyang, { lat: hyang.lat + 0.001, lon: hyang.lon });
  assert.ok(d > 105 && d < 117, String(d));
});

test("정상 반경 안이면 인증 가능, 밖이면 남은 거리 안내", () => {
  const ok = checkSummit(at(hyang.lat + 0.0005, hyang.lon), PEAKS, []);
  assert.equal(ok.ok, true); assert.equal(ok.peak.id, "deogyu");
  const far = checkSummit(at(hyang.lat + 0.01, hyang.lon), PEAKS, []);
  assert.equal(far.ok, false); assert.match(far.reason, /향적봉까지 약 1\.1km/);
  assert.ok(far.distance > RADIUS_M);
});

test("GPS 정확도가 나쁘면 인증하지 않음", () => {
  const r = checkSummit(at(hyang.lat, hyang.lon, 60), PEAKS, []);
  assert.equal(r.ok, false); assert.match(r.reason, /정확도/);
});

test("같은 정상은 한국 날짜 기준 하루 1회", () => {
  const now = new Date("2026-12-02T03:00:00Z");  // KST 12:00
  const rec = [{ peakId: "deogyu", day: "2026-12-02" }];
  assert.equal(checkSummit(at(hyang.lat, hyang.lon), PEAKS, rec, now).ok, false);
  assert.equal(checkSummit(at(hyang.lat, hyang.lon), PEAKS, rec, new Date("2026-12-02T15:30:00Z")).ok, true); // KST 다음날 00:30
  assert.equal(kstDay(new Date("2026-12-01T15:00:00Z")), "2026-12-02");
});

test("위치 없으면 인증 불가", () => {
  assert.equal(checkSummit(null, PEAKS, []).ok, false);
});

test("정상 목록: 8곳, 좌표·높이 범위", () => {
  assert.equal(PEAKS.length, 8);
  for (const p of PEAKS) { assert.ok(p.lat > 33 && p.lat < 39 && p.lon > 126 && p.lon < 130 && p.ele > 1000, p.id); }
  assert.equal(new Set(PEAKS.map((p) => p.id)).size, 8);
});

test("날씨 해석·주의 문구", () => {
  const json = { current: { time: "2026-12-02T09:00", temperature_2m: -8.2, apparent_temperature: -15.4, wind_speed_10m: 9.1,
      wind_gusts_10m: 17.3, precipitation: 0, weather_code: 73 },
    hourly: { time: ["2026-12-02T08:00", "2026-12-02T09:00", "2026-12-02T10:00"], temperature_2m: [-9, -8, -7],
      precipitation_probability: [10, 20, 30], wind_speed_10m: [8, 9, 10], weather_code: [3, 73, 0] },
    daily: { sunrise: ["2026-12-02T07:28"], sunset: ["2026-12-02T17:14"] } };
  const w = parse(json);
  assert.equal(w.text, "눈"); assert.equal(w.hours[0].time, "09:00"); assert.equal(w.hours.length, 2);
  assert.equal(w.sunrise, "07:28");
  assert.ok(w.cautions.some((c) => c.includes("체감")) && w.cautions.some((c) => c.includes("돌풍")) && w.cautions.some((c) => c.includes("아이젠")));
  assert.deepEqual(cautions({ apparent_temperature: 10, wind_gusts_10m: 3, precipitation: 0, weather_code: 0 }), []);
  assert.match(weatherUrl(hyang), /elevation=1614/);
});

test("정상마다 주차장(들머리) 1곳 이상, 이름·주소·근거·검색어", () => {
  for (const p of PEAKS) {
    assert.ok(p.parking?.length >= 1, p.id);
    for (const k of p.parking) assert.ok(k.name && k.addr && k.basis && k.query, `${p.id} ${k.name}`);
  }
  assert.equal(PEAKS.find((p) => p.id === "deogyu").parking[0].addr, "전북 무주군 설천면 만선로 185");
});

test("지도: 정상 8곳이 모두 지도 안에 찍힘", async () => {
  const { MAP, project, KOREA_PATH } = await import("../data/korea.js");
  assert.ok(KOREA_PATH.startsWith("M") && KOREA_PATH.length > 1000);
  for (const p of PEAKS) {
    const [x, y] = project(p.lat, p.lon);
    assert.ok(x > 0 && x < MAP.width && y > 0 && y < MAP.height, p.id);
  }
});

test("반경 80m: 70m는 인증, 100m는 안 됨. 고른 산만 대상", () => {
  const north = (m) => at(hyang.lat + m / 111000, hyang.lon);
  assert.equal(RADIUS_M, 80);
  assert.equal(checkSummit(north(70), [hyang], []).ok, true);
  assert.equal(checkSummit(north(100), [hyang], []).ok, false);
  const jiri = PEAKS.find((p) => p.id === "jiri");
  const r = checkSummit(north(10), [jiri], []);  // 향적봉에 있어도 오늘의 산이 지리산이면 인증 안 됨
  assert.equal(r.ok, false); assert.equal(r.peak.id, "jiri");
});

test("자동 인증: 반경 안에 10초 넘게 머물러야 인증, 밖으로 나가면 처음부터", () => {
  let s = autoStep(true, null, 0);
  assert.equal(s.confirm, false);
  s = autoStep(true, s.stay, 3000); assert.equal(s.confirm, false);   // 2번 받았지만 3초
  s = autoStep(false, s.stay, 5000); assert.equal(s.stay, null);       // 튐 → 초기화
  s = autoStep(true, null, 6000); s = autoStep(true, s.stay, 17000);
  assert.equal(s.confirm, true);
});
