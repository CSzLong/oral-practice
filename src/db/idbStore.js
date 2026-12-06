import { IDB_CONFIG } from '../config/constants.js';

function openIdb() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(IDB_CONFIG.NAME, IDB_CONFIG.VERSION);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(IDB_CONFIG.STORE)) {
        db.createObjectStore(IDB_CONFIG.STORE);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function loadDbBytes() {
  const idb = await openIdb();
  try {
    return await new Promise((resolve, reject) => {
      const tx = idb.transaction(IDB_CONFIG.STORE, 'readonly');
      const getReq = tx.objectStore(IDB_CONFIG.STORE).get(IDB_CONFIG.KEY);
      getReq.onsuccess = () => resolve(getReq.result || null);
      getReq.onerror = () => reject(getReq.error);
    });
  } finally {
    idb.close();
  }
}

export async function saveDbBytes(bytes) {
  const idb = await openIdb();
  try {
    await new Promise((resolve, reject) => {
      const tx = idb.transaction(IDB_CONFIG.STORE, 'readwrite');
      tx.objectStore(IDB_CONFIG.STORE).put(bytes, IDB_CONFIG.KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error || new Error('IndexedDB 写入被中止'));
    });
  } finally {
    idb.close();
  }
}
