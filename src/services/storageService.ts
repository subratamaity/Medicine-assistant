const DB_NAME = 'medicine-assistant';
const DB_VERSION = 1;
const STORE = 'medicines';

/**
 * Only the catalogue id is stored, not a copy of the medicine text, so the
 * information always shows in the user's current language.
 */
export interface SavedMedicine {
  id: string;
  medicineId: string;
  savedAt: number;
  photo?: Blob;
}

function openDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      request.result.createObjectStore(STORE, { keyPath: 'id' });
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function run<T>(
  mode: IDBTransactionMode,
  action: (store: IDBObjectStore) => IDBRequest<T>
): Promise<T> {
  const db = await openDb();
  try {
    return await new Promise<T>((resolve, reject) => {
      const tx = db.transaction(STORE, mode);
      const request = action(tx.objectStore(STORE));
      tx.oncomplete = () => resolve(request.result);
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error);
    });
  } finally {
    db.close();
  }
}

export const storageService = {
  async save(medicineId: string, photo?: Blob): Promise<SavedMedicine> {
    const record: SavedMedicine = {
      id: crypto.randomUUID(),
      medicineId,
      savedAt: Date.now(),
      photo,
    };
    await run('readwrite', (store) => store.add(record));
    return record;
  },

  async list(): Promise<SavedMedicine[]> {
    const all = await run<SavedMedicine[]>('readonly', (store) => store.getAll());
    return all.sort((a, b) => b.savedAt - a.savedAt);
  },

  async remove(id: string): Promise<void> {
    await run('readwrite', (store) => store.delete(id));
  },
};
