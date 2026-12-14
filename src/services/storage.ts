import { APP_VERSION, SEED_PHOTOS, SEED_PROJECTS } from '../data/catalog';
import type { AppDataState } from '../types';

const DB_NAME = 'mosaico_studio_db';
const DB_VERSION = 1;
const STORE_NAME = 'app_state';
const STATE_KEY = 'main_state';
const LS_KEY = 'mosaico_studio_state_v1';
const LS_META_KEY = 'mosaico_studio_meta_v1';

export function getInitialState(): AppDataState {
  return {
    version: APP_VERSION,
    photos: SEED_PHOTOS,
    projects: SEED_PROJECTS,
    activeProjectId: SEED_PROJECTS[0].id,
    settings: {
      defaultFormat: 'png',
      defaultQuality: 0.92,
      defaultResolution: 1600,
    },
  };
}

function openDatabase(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (typeof indexedDB === 'undefined') {
      reject(new Error('IndexedDB indisponível'));
      return;
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error('Erro ao abrir IndexedDB'));
  });
}

async function readFromIndexedDB(): Promise<AppDataState | null> {
  try {
    const db = await openDatabase();
    return await new Promise<AppDataState | null>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(STATE_KEY);
      req.onsuccess = () => resolve((req.result as AppDataState) || null);
      req.onerror = () => reject(req.error);
    });
  } catch {
    return null;
  }
}

async function writeToIndexedDB(state: AppDataState): Promise<boolean> {
  try {
    const db = await openDatabase();
    return await new Promise<boolean>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      const req = store.put(state, STATE_KEY);
      req.onsuccess = () => resolve(true);
      req.onerror = () => reject(req.error);
    });
  } catch {
    return false;
  }
}

function readFromLocalStorage(): AppDataState | null {
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as AppDataState;
    if (parsed && Array.isArray(parsed.photos) && Array.isArray(parsed.projects)) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

function syncToLocalStorage(state: AppDataState): void {
  try {
    localStorage.setItem(LS_KEY, JSON.stringify(state));
  } catch {
    // If full state exceeds localStorage quota due to large user photos,
    // persist a lightweight snapshot (projects + sample/metadata) as fallback sync.
    try {
      const lightSnapshot: AppDataState = {
        ...state,
        photos: state.photos.map((p) =>
          p.src.startsWith('data:') && p.src.length > 60000
            ? { ...p, src: p.thumbnail }
            : p
        ),
        projects: state.projects.map((pr) => ({ ...pr, thumbnail: undefined })),
      };
      localStorage.setItem(LS_KEY, JSON.stringify(lightSnapshot));
    } catch {
      // Last-resort metadata sync
      try {
        localStorage.setItem(
          LS_META_KEY,
          JSON.stringify({
            version: state.version,
            activeProjectId: state.activeProjectId,
            settings: state.settings,
            photoCount: state.photos.length,
            projectCount: state.projects.length,
          })
        );
      } catch {
        // Ignore storage errors gracefully
      }
    }
  }
}

export async function loadPersistedState(): Promise<AppDataState> {
  const idbData = await readFromIndexedDB();
  if (idbData && Array.isArray(idbData.projects) && idbData.projects.length > 0) {
    syncToLocalStorage(idbData);
    return {
      ...getInitialState(),
      ...idbData,
      version: APP_VERSION,
    };
  }

  const lsData = readFromLocalStorage();
  if (lsData && Array.isArray(lsData.projects) && lsData.projects.length > 0) {
    await writeToIndexedDB(lsData);
    return {
      ...getInitialState(),
      ...lsData,
      version: APP_VERSION,
    };
  }

  const initial = getInitialState();
  await savePersistedState(initial);
  return initial;
}

export async function savePersistedState(state: AppDataState): Promise<void> {
  await writeToIndexedDB(state);
  syncToLocalStorage(state);
}
