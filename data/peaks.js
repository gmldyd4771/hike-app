// 정상 목록. 좌표: OpenStreetMap(© OpenStreetMap contributors, ODbL) 2026-11-28 확인.
// 주차장(들머리): 2026-11-29 공개 안내(관광공사 정보·국립공원 안내)에서 확인한 주소. 주차장 전용 주소가 없으면 basis에 무엇의 주소인지 적고,
// 길찾기는 카카오맵·네이버지도 검색으로 연다(주소가 틀려도 지도 앱이 실제 주차장을 찾게).
// 높이: 국립공원공단 등 공식 표기 기준. OSM 값과 다른 곳은 verify: true(공식 자료로 다시 확인 필요).
export const PEAKS = [
  { id: "deogyu", mountain: "덕유산", name: "향적봉", ele: 1614, lat: 35.860012, lon: 127.746518, park: "덕유산국립공원",
    parking: [
    { name: "무주덕유산리조트(곤돌라)", addr: "전북 무주군 설천면 만선로 185", basis: "리조트 주소", note: "곤돌라로 설천봉까지 간 뒤 걸어서 향적봉(곤돌라 운행 시간 확인)", query: "무주덕유산리조트 주차장" },
    { name: "구천동탐방지원센터", addr: "전북 무주군 설천면 구천동1로 159", basis: "덕유산국립공원사무소 주소", note: "걸어서 오르는 길(백련사 경유)", query: "구천동탐방지원센터 주차장" } ] },
  { id: "jiri", mountain: "지리산", name: "천왕봉", ele: 1915, lat: 35.336953, lon: 127.730590, park: "지리산국립공원", verify: true,
    parking: [
    { name: "중산리탐방지원센터", addr: "경남 산청군 시천면 중산리 일대", basis: "공식 주소 미확인", note: "천왕봉 최단 코스", query: "중산리탐방지원센터 주차장" } ] },
  { id: "seorak", mountain: "설악산", name: "대청봉", ele: 1708, lat: 38.119172, lon: 128.465307, park: "설악산국립공원",
    parking: [
    { name: "오색(남설악탐방지원센터)", addr: "강원 양양군 서면 설악로 801", basis: "남설악탐방지원센터 주소", note: "대청봉 최단 코스, 유료 주차", query: "오색 남설악탐방지원센터 주차장" } ] },
  { id: "chiak", mountain: "치악산", name: "비로봉", ele: 1288, lat: 37.365145, lon: 128.055632, park: "치악산국립공원", verify: true,
    parking: [
    { name: "구룡사·구룡탐방지원센터", addr: "강원 원주시 소초면 구룡사로 500", basis: "구룡사 주소", note: "사다리병창 길로 비로봉", query: "치악산 구룡사 주차장" } ] },
  { id: "taebaek", mountain: "태백산", name: "장군봉", ele: 1567, lat: 37.098562, lon: 128.916152, park: "태백산국립공원",
    parking: [
    { name: "유일사 주차장", addr: "강원 태백시 혈동 일대", basis: "공식 주소 미확인", note: "장군봉 최단 코스", query: "태백산 유일사 주차장" },
    { name: "당골광장", addr: "강원 태백시 소도동 일대", basis: "공식 주소 미확인", note: "천제단 경유 코스", query: "태백산 당골광장 주차장" } ] },
  { id: "gaya", mountain: "가야산", name: "상왕봉", ele: 1430, lat: 35.823560, lon: 128.120591, park: "가야산국립공원",
    parking: [
    { name: "백운동 지구", addr: "경북 성주군 수륜면 가야산식물원길 17", basis: "백운동 지구 대표 주소", note: "만물상 또는 용기골로 상왕봉", query: "가야산 백운동 주차장" },
    { name: "해인사", addr: "경남 합천군 가야면 일대", basis: "공식 주소 미확인", note: "해인사 경유 코스", query: "해인사 주차장" } ] },
  { id: "worak", mountain: "월악산", name: "영봉", ele: 1097, lat: 36.886079, lon: 128.105836, park: "월악산국립공원",
    parking: [
    { name: "덕주탐방지원센터", addr: "충북 제천시 한수면 미륵송계로 1647", basis: "월악산국립공원 주소", note: "자연휴식년·통제 구간이 있어 출발 전 확인", query: "월악산 덕주탐방지원센터 주차장" } ] },
  { id: "halla", mountain: "한라산", name: "백록담", ele: 1947, lat: 33.361431, lon: 126.529419, park: "한라산국립공원",
    parking: [
    { name: "성판악", addr: "제주 제주시 조천읍 516로 1865", basis: "성판악 탐방로 주소", note: "백록담은 탐방 예약 필수, 유료 주차", query: "한라산 성판악 주차장" } ] },
];
