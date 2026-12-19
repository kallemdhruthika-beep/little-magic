const CAKE_DB_NAME = 'a_little_magic_cake_song_db';
const CAKE_STORE = 'cake_song';
const CAKE_KEY = 'custom_cake_song';
export const DEFAULT_CAKE_SONG_PATH = '/assets/cake-song.mp3';

export interface StoredCakeSong {
  name: string;
  blob?: Blob;
  remoteUrl?: string;
}

function openCakeDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const req = indexedDB.open(CAKE_DB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(CAKE_STORE)) {
        db.createObjectStore(CAKE_STORE);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}

export async function saveCakeSong(song: StoredCakeSong): Promise<void> {
  try {
    const db = await openCakeDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(CAKE_STORE, 'readwrite');
      tx.objectStore(CAKE_STORE).put(song, CAKE_KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    // Ignore storage errors (e.g. private browsing / quota limits)
  }
}

export async function loadCakeSong(): Promise<StoredCakeSong | null> {
  try {
    const db = await openCakeDb();
    const res = await new Promise<StoredCakeSong | null>((resolve, reject) => {
      const tx = db.transaction(CAKE_STORE, 'readonly');
      const req = tx.objectStore(CAKE_STORE).get(CAKE_KEY);
      req.onsuccess = () => resolve((req.result as StoredCakeSong) ?? null);
      req.onerror = () => reject(req.error);
    });
    db.close();
    return res;
  } catch {
    return null;
  }
}

export async function clearCakeSong(): Promise<void> {
  try {
    const db = await openCakeDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(CAKE_STORE, 'readwrite');
      tx.objectStore(CAKE_STORE).delete(CAKE_KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    // Ignore storage errors
  }
}
