// 인증 기록·사진은 이 기기(IndexedDB)에만 저장. 서버로 보내지 않는다.
const DB = "hike-app", STORE = "records";

function open() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB, 1);
    req.onupgradeneeded = () => req.result.createObjectStore(STORE, { keyPath: "id" });
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

async function tx(mode, fn) {
  const db = await open();
  return new Promise((resolve, reject) => {
    const t = db.transaction(STORE, mode);
    const out = fn(t.objectStore(STORE));
    t.oncomplete = () => resolve(out?.result ?? out);
    t.onerror = () => reject(t.error);
  });
}

export const all = async () => ((await tx("readonly", (s) => s.getAll())) || []).sort((a, b) => b.at - a.at);
export const add = (record) => tx("readwrite", (s) => s.add(record));
export const put = (record) => tx("readwrite", (s) => s.put(record));  // 자동 인증 뒤 사진 붙이기
