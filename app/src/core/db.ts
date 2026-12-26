// Minimal IndexedDB wrapper: dataset cache (offline) + per-device progress.
// No server, no login (spec 7.5).

const DB_NAME = 'entomarium';
const DB_VERSION = 1;
const STORE_DATA = 'kv';

let _db: Promise<IDBDatabase> | null = null;

function open(): Promise<IDBDatabase> {
  if (_db) return _db;
  _db = new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') { reject(new Error('no-idb')); return; }
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = () => {
      if (!req.result.objectStoreNames.contains(STORE_DATA)) req.result.createObjectStore(STORE_DATA);
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
  return _db;
}

async function tx<T>(mode: IDBTransactionMode, fn: (store: IDBObjectStore) => IDBRequest): Promise<T> {
  const db = await open();
  return new Promise((resolve, reject) => {
    const store = db.transaction(STORE_DATA, mode).objectStore(STORE_DATA);
    const req = fn(store);
    req.onsuccess = () => resolve(req.result as T);
    req.onerror = () => reject(req.error);
  });
}

export async function idbGet<T>(key: string): Promise<T | undefined> {
  try { return await tx<T | undefined>('readonly', (st) => st.get(key)); }
  catch { return undefined; }
}
export async function idbSet(key: string, val: unknown): Promise<void> {
  try { await tx('readwrite', (st) => st.put(val, key)); } catch { /* ignore */ }
}
export async function idbDel(key: string): Promise<void> {
  try { await tx('readwrite', (st) => st.delete(key)); } catch { /* ignore */ }
}
