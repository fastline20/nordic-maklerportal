// Verschlüsselte Dateiablage im Browser: AES-GCM 256, Schlüssel nicht exportierbar in IndexedDB.
// Im Echtbetrieb übernimmt das der Server (Umschlagverschlüsselung je Datei, Schlüssel im KMS).
const DB = 'nordic-tresor';

function open() {
  return new Promise((res, rej) => {
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => { r.result.createObjectStore('dateien'); r.result.createObjectStore('schluessel'); };
    r.onsuccess = () => res(r.result);
    r.onerror = () => rej(r.error);
  });
}
function tx(db, store, mode, fn) {
  return new Promise((res, rej) => {
    const t = db.transaction(store, mode); const st = t.objectStore(store); const r = fn(st);
    t.oncomplete = () => res(r?.result); t.onerror = () => rej(t.error);
  });
}

async function schluessel() {
  const db = await open();
  let k = await tx(db, 'schluessel', 'readonly', (st) => st.get('haupt'));
  if (!k) {
    k = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
    await tx(db, 'schluessel', 'readwrite', (st) => st.put(k, 'haupt'));
  }
  return k;
}

async function sha256(buf) {
  const h = await crypto.subtle.digest('SHA-256', buf);
  return [...new Uint8Array(h)].map((b) => b.toString(16).padStart(2, '0')).join('');
}

export async function ablegen(id, file) {
  const buf = await file.arrayBuffer();
  const k = await schluessel();
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const enc = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, k, buf);
  const db = await open();
  await tx(db, 'dateien', 'readwrite', (st) => st.put({ iv, enc, mime: file.type || 'application/octet-stream' }, id));
  return { hash: await sha256(buf), groesse: buf.byteLength, verschluesselt: enc.byteLength, mime: file.type };
}

export async function oeffnen(id) {
  const db = await open();
  const rec = await tx(db, 'dateien', 'readonly', (st) => st.get(id));
  if (!rec) return null;
  const k = await schluessel();
  const plain = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: rec.iv }, k, rec.enc);
  return new Blob([plain], { type: rec.mime });
}

export async function rohdaten(id) {
  const db = await open();
  const rec = await tx(db, 'dateien', 'readonly', (st) => st.get(id));
  if (!rec) return null;
  return [...new Uint8Array(rec.enc).slice(0, 48)].map((b) => b.toString(16).padStart(2, '0')).join(' ');
}

export async function loeschen(id) {
  const db = await open();
  await tx(db, 'dateien', 'readwrite', (st) => st.delete(id));
}

export async function allesLoeschen() {
  const db = await open();
  await tx(db, 'dateien', 'readwrite', (st) => st.clear());
}
