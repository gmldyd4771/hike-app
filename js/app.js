import { PEAKS } from "../data/peaks.js";
import { MAP, KOREA_PATH, project } from "../data/korea.js";
import { checkSummit, formatDistance, kstDay, distanceM, RADIUS_M, MAX_ACCURACY_M, autoStep } from "./geo.js";
import { fetchWeather } from "./weather.js";
import * as store from "./store.js";
import { makeCard, shrink } from "./card.js";

const view = document.getElementById("view");
const state = { tab: "home", peakId: localStorage.getItem("peak") || PEAKS[0].id, pos: null, watch: null, records: [],
  auto: false, stay: null, wake: null };
const peak = () => PEAKS.find((p) => p.id === state.peakId) || PEAKS[0];
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

function net() { document.getElementById("net").textContent = navigator.onLine ? "" : "오프라인"; }
addEventListener("online", net); addEventListener("offline", net); net();

document.querySelectorAll(".tabs button").forEach((b) => b.addEventListener("click", () => go(b.dataset.tab)));
function go(tab) {
  state.tab = tab;
  document.querySelectorAll(".tabs button").forEach((b) => b.classList.toggle("on", b.dataset.tab === tab));
  render();
}

function peakSelect() {
  return `<select id="peak" aria-label="산 선택">${PEAKS.map((p) =>
    `<option value="${p.id}" ${p.id === state.peakId ? "selected" : ""}>${p.mountain} ${p.name} (${p.ele.toLocaleString()}m)</option>`).join("")}</select>`;
}
function bindPeak() {
  const s = document.getElementById("peak");
  s?.addEventListener("change", () => { state.peakId = s.value; try { localStorage.setItem("peak", s.value); } catch {} render(); });
}

// 개발 시험 전용: 내 컴퓨터 주소(localhost)에서만 ?at=위도,경도로 위치를 흉내 낸다. 공개 주소에서는 동작하지 않음.
const DEV_AT = ["localhost", "127.0.0.1"].includes(location.hostname) && new URLSearchParams(location.search).get("at");

// 위치가 올 때마다 화면 전체를 다시 그리면 열려 있던 산 선택 목록이 1초 만에 닫힘(11/29 본인 cc37·cc38)
// → 홈은 거리 숫자만 바꾸고, 선택 목록을 쓰는 중(포커스)에는 다시 그리지 않는다.
function onPosition() {
  if (document.activeElement?.id === "peak") return;
  if (state.tab === "home") {
    const el = document.getElementById("dist");
    if (el) el.textContent = formatDistance(distanceM(state.pos, peak()));
    return;
  }
  if (state.tab === "certify") render();
}

function startGps() {
  if (DEV_AT && state.watch == null) {
    const [lat, lon] = DEV_AT.split(",").map(Number);
    state.pos = { lat, lon, accuracy: 8, at: Date.now() }; state.watch = -1;
    setInterval(() => { if (state.auto) { state.pos = { ...state.pos, at: Date.now() }; autoTick(); } }, 1500); return;
  }
  if (state.watch != null || !("geolocation" in navigator)) return;
  state.watch = navigator.geolocation.watchPosition(
    (p) => { state.pos = { lat: p.coords.latitude, lon: p.coords.longitude, accuracy: p.coords.accuracy, at: Date.now() };
             if (state.auto) return autoTick();
             onPosition(); },
    (e) => { state.gpsError = e.code === 1 ? "위치 권한이 꺼져 있습니다. 브라우저 설정에서 허용해 주세요" : "위치를 받지 못했습니다"; render(); },
    { enableHighAccuracy: true, maximumAge: 10000, timeout: 30000 });
}

async function home() {
  const p = peak(), done = state.records.filter((r) => r.peakId === p.id);
  const doneIds = new Set(state.records.map((r) => r.peakId));
  const dist = state.pos ? formatDistance(distanceM(state.pos, p)) : "위치 확인 전";
  view.innerHTML = `
    <section class="card"><h2>오늘의 산</h2>${peakSelect()}
      <p class="big">${esc(p.mountain)} ${esc(p.name)}</p>
      <div class="row"><span>높이</span><b>${p.ele.toLocaleString()}m${p.verify ? " (확인 필요)" : ""}</b></div>
      <div class="row"><span>정상까지</span><b id="dist">${dist}</b></div>
      <div class="row"><span>이 정상 인증</span><b>${done.length}회</b></div>
    </section>
    <section class="card"><h2>정상 도장 ${doneIds.size}/${PEAKS.length}</h2>
      <p class="muted">산을 누르면 오늘의 산으로 바뀌어요. 초록색 = 인증한 산</p>
      ${PEAKS.map((x) => `<button type="button" class="badge stamp ${doneIds.has(x.id) ? "done" : ""} ${x.id === p.id ? "sel" : ""}" data-peak="${x.id}" aria-pressed="${x.id === p.id}">${x.mountain}</button>`).join("")}
    </section>
    <section class="card muted">정상 반경 ${RADIUS_M}m 안에서 하루 한 번 인증할 수 있어요. 위치와 사진은 이 휴대폰에만 저장되고 밖으로 보내지 않습니다.</section>
    <section class="card muted"><a href="/mountains/${p.id}.html">${esc(p.mountain)} 산 정보</a> · <a href="/mountains/">전체 산 정보</a> · <a href="/about.html">소개</a> · <a href="/contact.html">문의</a> · <a href="/privacy.html">개인정보처리방침</a> · <a href="/terms.html">이용약관</a></section>`;
  bindPeak(); startGps();
  // 정상 도장 누르면 오늘의 산 선택(11/29 본인 '추천으로': 홈 도장을 고르는 버튼으로, 횟수는 기록 탭 지도)
  view.querySelectorAll(".stamp").forEach((b) => b.addEventListener("click", () => {
    state.peakId = b.dataset.peak; try { localStorage.setItem("peak", b.dataset.peak); } catch {} render();
  }));
}

async function status() {
  const p = peak();
  view.innerHTML = `<section class="card"><h2>등산 상태</h2>${peakSelect()}<p class="muted">정상(${p.ele}m) 지점 날씨를 불러오는 중…</p></section>`;
  bindPeak();
  let html;
  try {
    const { data: w, offline } = await fetchWeather(p);
    html = `
      <section class="card"><h2>${esc(p.mountain)} ${esc(p.name)} 정상 날씨</h2>
        ${offline ? `<p class="warn">오프라인: ${new Date(w.saved).toLocaleString("ko-KR")}에 받은 정보</p>` : ""}
        <p class="big">${Math.round(w.temp)}℃ · ${esc(w.text)}</p>
        <div class="row"><span>체감</span><b>${Math.round(w.feels)}℃</b></div>
        <div class="row"><span>바람</span><b>${w.wind.toFixed(1)}m/s</b></div>
        <div class="row"><span>일출 · 일몰</span><b>${w.sunrise} · ${w.sunset}</b></div>
        ${w.cautions.length ? `<p class="warn">${w.cautions.map(esc).join("<br>")}</p>` : `<p class="ok">특별한 주의 없음</p>`}
      </section>
      <section class="card"><h2>12시간</h2><div class="hours">${w.hours.map((h) =>
        `<div>${h.time}<br><b>${Math.round(h.temp)}℃</b><br>${h.pop ?? "-"}%<br>${esc(h.text)}</div>`).join("")}</div>
        <p class="muted">출처: 기상청 단기예보(발표 ${esc(w.base || "")}). ${esc(w.note || "")} 일출·일몰은 계산값. 판단은 본인이 하세요.</p></section>`;
  } catch {
    html = `<section class="card warn">날씨를 불러오지 못했습니다. 연결을 확인하세요.</section>`;
  }
  html += parkingCard(p);
  html += `<section class="card"><h2>입산 통제</h2>
    <p>${esc(p.park)}은 기상 특보·산불 조심 기간에 탐방로가 통제될 수 있습니다. 출발 전 국립공원공단 누리집에서 확인하세요.</p>
    <a class="primary" style="display:block;text-align:center;padding:12px;border-radius:10px;background:var(--accent);color:#fff;text-decoration:none" href="https://www.knps.or.kr" target="_blank" rel="noopener">국립공원공단 누리집 열기</a></section>`;
  if (state.tab === "status") { view.innerHTML = `<section class="card"><h2>등산 상태</h2>${peakSelect()}</section>` + html; bindPeak(); }
}

// 주차장(들머리): 이름·주소·참고, 지도 앱 길찾기(11/29 본인: 등산 상태에 주차장 추가)
function parkingCard(p) {
  const rows = (p.parking || []).map((k) => {
    const q = encodeURIComponent(k.query);
    return `<div class="park">
      <b>${esc(k.name)}</b>
      <div>${esc(k.addr)} <span class="muted">(${esc(k.basis)})</span></div>
      ${k.note ? `<div class="muted">${esc(k.note)}</div>` : ""}
      <div class="links"><a href="https://map.kakao.com/link/search/${q}" target="_blank" rel="noopener">카카오맵</a>
      <a href="https://map.naver.com/p/search/${q}" target="_blank" rel="noopener">네이버지도</a></div></div>`;
  }).join("");
  return rows ? `<section class="card"><h2>주차장(들머리)</h2>${rows}
    <p class="muted">주소는 공개 안내 기준이라 실제 주차장 입구와 다를 수 있어요. 길찾기는 지도 앱 검색으로 여세요.</p></section>` : "";
}

// 인증은 '오늘의 산' 기준(11/29 본인 cc35: 가장 가까운 정상이 아니라 고른 산)
const target = () => [peak()];
const nowTime = (d) => d.toLocaleTimeString("ko-KR", { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "Asia/Seoul" });
const todayAuto = () => state.records.find((r) => r.peakId === state.peakId && r.day === kstDay() && !r.photo);

async function saveRecord(c, photo, auto = false) {
  const now = new Date(), p = c.peak;
  const record = { id: `${p.id}-${now.getTime()}`, peakId: p.id, mountain: p.mountain, peakName: p.name, ele: p.ele,
    day: kstDay(now), time: nowTime(now), at: now.getTime(), distance: c.distance,
    accuracy: Math.round(state.pos.accuracy), photo, auto };
  await store.add(record);
  state.records = await store.all();
  return record;
}

async function certify() {
  startGps();
  const c = checkSummit(state.pos, target(), state.records);
  const acc = state.pos ? `±${Math.round(state.pos.accuracy)}m` : "-";
  const pending = todayAuto();
  view.innerHTML = `
    <section class="card"><h2>정상 인증</h2>${peakSelect()}
      <p class="${c.ok ? "ok" : "warn"}">${esc(state.gpsError || c.reason)}</p>
      <div class="row"><span>정상까지 · GPS 정확도</span><b>${c.distance != null ? formatDistance(c.distance) : "-"} · ${acc}</b></div>
      ${pending ? `<p class="ok">오늘 ${esc(pending.time)} 자동 인증 완료. 사진을 붙이면 인증 카드가 만들어져요.</p>
        <label class="primary" for="photo">사진 붙여 카드 만들기</label>`
      : `<label class="primary" for="photo" ${c.ok ? "" : 'aria-disabled="true" style="opacity:.45;pointer-events:none"'}>정상 사진 찍고 인증하기</label>`}
      <input id="photo" type="file" accept="image/*" capture="environment" hidden>
    </section>
    <section class="card"><h2>주머니 자동 인증</h2>
      <p class="muted">켜 두고 휴대폰을 주머니에 넣으면, ${esc(peak().mountain)} ${esc(peak().name)} 반경 ${RADIUS_M}m 안에 들어올 때 진동과 함께 자동으로 인증합니다.
      화면이 꺼지면 위치를 받지 못해 화면은 켜 둔 채 까맣게 가립니다(배터리 사용 늘어남).</p>
      <button class="primary" id="auto">자동 인증 켜기</button>
    </section>
    <section class="card muted">정상 반경 ${RADIUS_M}m 안, GPS 정확도 ${MAX_ACCURACY_M}m 이내, 같은 정상은 하루 한 번.</section>`;
  bindPeak();
  document.getElementById("auto").addEventListener("click", startAuto);
  document.getElementById("photo").addEventListener("change", async (e) => {
    const file = e.target.files?.[0];
    if (!file) return render();
    if (pending) {  // 자동 인증 기록에 사진 붙이기
      pending.photo = await shrink(file);
      await store.put(pending);
      state.records = await store.all();
      return showCard(pending);
    }
    const again = checkSummit(state.pos, target(), state.records);  // 찍는 사이 위치가 바뀌었을 수 있음
    if (!again.ok) return render();
    showCard(await saveRecord(again, await shrink(file)));
  });
}

// ---- 주머니 자동 인증(11/29 본인) ----
async function keepAwake() {
  try { state.wake = await navigator.wakeLock?.request("screen"); } catch { state.wake = null; }
}
document.addEventListener("visibilitychange", () => { if (state.auto && document.visibilityState === "visible") keepAwake(); });

function pocket(text, done = false) {
  let el = document.getElementById("pocket");
  if (!el) {
    el = document.createElement("div"); el.id = "pocket"; document.body.appendChild(el);
    let timer;  // 주머니 속 잘못 눌림을 막으려고 2초 길게 눌러야 끔
    el.addEventListener("pointerdown", () => { timer = setTimeout(stopAuto, 2000); });
    ["pointerup", "pointerleave", "pointercancel"].forEach((ev) => el.addEventListener(ev, () => clearTimeout(timer)));
  }
  el.className = done ? "done" : "";
  el.innerHTML = `<div>${text}</div><small>화면을 2초 길게 누르면 끕니다</small>`;
}

async function startAuto() {
  startGps();
  state.auto = true; state.stay = null;
  await keepAwake();
  pocket(`자동 인증 대기 중<br>${esc(peak().mountain)} ${esc(peak().name)}${state.wake ? "" : "<br>(화면 켜짐 유지가 안 되는 브라우저: 화면이 꺼지지 않게 해 주세요)"}`);
  autoTick();
}

function stopAuto() {
  state.auto = false; state.stay = null;
  try { state.wake?.release(); } catch {}
  state.wake = null;
  document.getElementById("pocket")?.remove();
  render();
}

async function autoTick() {
  if (!state.auto || state.busy) return;
  const c = checkSummit(state.pos, target(), state.records);
  const step = autoStep(c.ok, state.stay);
  state.stay = step.stay;
  if (!step.confirm) {
    const left = c.ok ? "정상 반경 안 · 확인 중(10초)" : c.distance != null ? `정상까지 ${formatDistance(c.distance)}` : "위치 확인 중";
    return pocket(`자동 인증 대기 중<br>${esc(peak().mountain)} ${esc(peak().name)}<br>${left}`);
  }
  state.busy = true;
  const record = await saveRecord(c, null, true);
  state.busy = false; state.auto = false;
  try { navigator.vibrate?.([300, 150, 300, 150, 600]); } catch {}
  pocket(`🎉 ${esc(record.mountain)} ${esc(record.peakName)}<br>정상 인증 완료 ${esc(record.time)}<br>인증 탭에서 사진을 붙여 카드를 만드세요`, true);
}

async function showCard(record) {
  const blob = await makeCard(record.photo, record);
  const url = URL.createObjectURL(blob);
  const file = new File([blob], `정상인증-${record.mountain}-${record.day}.jpg`, { type: "image/jpeg" });
  view.innerHTML = `<section class="card"><h2>🎉 ${esc(record.mountain)} ${esc(record.peakName)} 인증 완료</h2>
    <img class="photo" src="${url}" alt="정상 인증 카드">
    <p><button class="primary" id="share">카드 공유·저장</button></p>
    <p class="muted">텔레그램으로 보내면 블로그·숏츠 자료로 쓸 수 있어요.</p></section>`;
  document.getElementById("share").addEventListener("click", async () => {
    if (navigator.canShare?.({ files: [file] })) { try { await navigator.share({ files: [file], title: "정상 인증" }); return; } catch {} }
    const a = document.createElement("a"); a.href = url; a.download = file.name; a.click();
  });
}

// 정상별 인증 횟수(11/29 본인 cc34: 대한민국 지도 기준으로 몇 회 인증했는지 한눈에)
export function countsByPeak(records) {
  const out = Object.fromEntries(PEAKS.map((p) => [p.id, 0]));
  for (const r of records) if (r.peakId in out) out[r.peakId] += 1;
  return out;
}

const LABEL_LEFT = new Set(["deogyu"]);  // 덕유산·가야산이 가까워 이름이 겹침(11/29 화면 확인)

function mapSvg(counts) {
  const marks = PEAKS.map((p) => {
    const [x, y] = project(p.lat, p.lon), n = counts[p.id], on = n > 0;
    const left = x > MAP.width * 0.62 || LABEL_LEFT.has(p.id);  // 동쪽 끝·이웃과 겹치는 산은 이름을 왼쪽에
    return `<g class="pin ${on ? "on" : ""}">
      <circle cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="${on ? 30 : 23}"></circle>
      <text class="n" x="${x.toFixed(0)}" y="${(y + 12).toFixed(0)}" text-anchor="middle">${n}</text>
      <text class="name" x="${(x + (left ? -40 : 40)).toFixed(0)}" y="${(y + 12).toFixed(0)}" text-anchor="${left ? "end" : "start"}">${esc(p.mountain)}</text>
    </g>`;
  }).join("");
  return `<svg class="kmap" viewBox="0 0 ${MAP.width} ${MAP.height}" role="img" aria-label="대한민국 지도 위 정상별 인증 횟수">
    <path class="land" d="${KOREA_PATH}"></path>${marks}</svg>`;
}

async function records() {
  const list = state.records, counts = countsByPeak(list);
  const done = PEAKS.filter((p) => counts[p.id] > 0).length;
  view.innerHTML = `<section class="card"><h2>정상 인증 지도</h2>
      <p class="big">${done}/${PEAKS.length}좌 · 총 ${list.length}회</p>
      ${mapSvg(counts)}
      <p class="muted">숫자 = 그 정상을 인증한 횟수. 지도: Natural Earth</p></section>
    <section class="card"><h2>산별 횟수</h2>
      ${PEAKS.map((p) => `<div class="row"><span>${esc(p.mountain)} ${esc(p.name)}</span><b class="${counts[p.id] ? "ok" : "muted"}">${counts[p.id]}회</b></div>`).join("")}</section>
    <section class="card"><h2>최근 인증</h2>
      ${list.length ? "" : '<p class="muted">아직 인증한 정상이 없습니다.</p>'}
      ${list.slice(0, 20).map((r) => `<div class="row"><span>${esc(r.mountain)} ${esc(r.peakName)}</span><span class="muted">${r.day} ${r.time}</span></div>`).join("")}</section>`;
}

async function render() {
  const fn = { home, status, certify, records }[state.tab];
  await fn();
}

(async () => {
  try { state.records = await store.all(); } catch { state.records = []; }
  render();
  if ("serviceWorker" in navigator) navigator.serviceWorker.register("sw.js").catch(() => {});
})();
