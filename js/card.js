// 정상 인증 카드(1080×1350). 사진 위에 산 이름·높이·날짜를 그려 SNS·블로그용으로 저장·공유.
export async function makeCard(photoBlob, record) {
  const W = 1080, H = 1350;
  const canvas = document.createElement("canvas");
  canvas.width = W; canvas.height = H;
  const g = canvas.getContext("2d");
  g.fillStyle = "#1d3b2a"; g.fillRect(0, 0, W, H);
  if (photoBlob) {
    const img = await createImageBitmap(photoBlob);
    const s = Math.max(W / img.width, H / img.height);
    g.drawImage(img, (W - img.width * s) / 2, (H - img.height * s) / 2, img.width * s, img.height * s);
  }
  const grad = g.createLinearGradient(0, H * 0.55, 0, H);
  grad.addColorStop(0, "rgba(0,0,0,0)"); grad.addColorStop(1, "rgba(0,0,0,0.75)");
  g.fillStyle = grad; g.fillRect(0, H * 0.55, W, H * 0.45);
  g.fillStyle = "#fff"; g.textBaseline = "alphabetic";
  g.font = "bold 44px system-ui, 'Apple SD Gothic Neo', sans-serif";
  g.fillText("정상 인증", 64, H - 250);
  g.font = "bold 96px system-ui, 'Apple SD Gothic Neo', sans-serif";
  g.fillText(`${record.mountain} ${record.peakName}`, 64, H - 140);
  g.font = "40px system-ui, 'Apple SD Gothic Neo', sans-serif";
  g.fillText(`${record.ele.toLocaleString()}m · ${record.day} ${record.time}`, 64, H - 70);
  g.font = "28px system-ui, sans-serif"; g.globalAlpha = 0.8;
  g.fillText("Small Daily Moves", W - 300, 64);
  return new Promise((r) => canvas.toBlob(r, "image/jpeg", 0.9));
}

// 사진을 긴 변 1600px로 줄여 저장(기기 용량 절약). 위치 정보(EXIF)는 다시 그리면서 빠진다.
export async function shrink(file, max = 1600) {
  const img = await createImageBitmap(file);
  const s = Math.min(1, max / Math.max(img.width, img.height));
  const c = document.createElement("canvas");
  c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
  c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
  return new Promise((r) => c.toBlob(r, "image/jpeg", 0.85));
}
