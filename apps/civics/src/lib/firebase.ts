import { initializeApp, getApps, type FirebaseApp } from 'firebase/app';
import { getDatabase, type Database } from 'firebase/database';

interface FirebaseEnvConfig {
  apiKey: string;
  authDomain: string;
  databaseURL: string;
  projectId: string;
  storageBucket: string;
  messagingSenderId: string;
  appId: string;
}

const REQUIRED_ENV_KEYS = [
  'VITE_FIREBASE_API_KEY',
  'VITE_FIREBASE_DATABASE_URL',
  'VITE_FIREBASE_PROJECT_ID',
] as const;

function readEnv(key: string): string {
  const val = (import.meta.env as Record<string, string | undefined>)[key];
  return typeof val === 'string' ? val.trim() : '';
}

const DEFAULT_FIREBASE_CONFIG: FirebaseEnvConfig = {
  apiKey: 'AIzaSyDlf55Aqc1-IgWOi91A1iN02YlZUOCdwEE',
  authDomain: 'public-drill.firebaseapp.com',
  databaseURL: 'https://public-drill-default-rtdb.asia-southeast1.firebasedatabase.app',
  projectId: 'public-drill',
  storageBucket: 'public-drill.firebasestorage.app',
  messagingSenderId: '966424284511',
  appId: '1:966424284511:web:e0abe19e614e4038687aea',
};

const config: FirebaseEnvConfig = {
  apiKey: readEnv('VITE_FIREBASE_API_KEY') || DEFAULT_FIREBASE_CONFIG.apiKey,
  authDomain: readEnv('VITE_FIREBASE_AUTH_DOMAIN') || DEFAULT_FIREBASE_CONFIG.authDomain,
  databaseURL: readEnv('VITE_FIREBASE_DATABASE_URL') || DEFAULT_FIREBASE_CONFIG.databaseURL,
  projectId: readEnv('VITE_FIREBASE_PROJECT_ID') || DEFAULT_FIREBASE_CONFIG.projectId,
  storageBucket: readEnv('VITE_FIREBASE_STORAGE_BUCKET') || DEFAULT_FIREBASE_CONFIG.storageBucket,
  messagingSenderId:
    readEnv('VITE_FIREBASE_MESSAGING_SENDER_ID') || DEFAULT_FIREBASE_CONFIG.messagingSenderId,
  appId: readEnv('VITE_FIREBASE_APP_ID') || DEFAULT_FIREBASE_CONFIG.appId,
};

export const missingFirebaseEnvVars: string[] = REQUIRED_ENV_KEYS.filter(
  (key) => {
    if (key === 'VITE_FIREBASE_API_KEY') return !config.apiKey;
    if (key === 'VITE_FIREBASE_DATABASE_URL') return !config.databaseURL;
    if (key === 'VITE_FIREBASE_PROJECT_ID') return !config.projectId;
    return false;
  }
);

export const isFirebaseConfigured: boolean = missingFirebaseEnvVars.length === 0;

let appInstance: FirebaseApp | null = null;
let dbInstance: Database | null = null;
let initErrorMessage: string | null = null;

if (isFirebaseConfigured) {
  try {
    appInstance = getApps().length > 0 ? getApps()[0] : initializeApp(config);
    dbInstance = getDatabase(appInstance);
  } catch (err) {
    initErrorMessage =
      err instanceof Error ? err.message : 'Firebase の初期化に失敗しました。';
    appInstance = null;
    dbInstance = null;
  }
}

export const firebaseInitError: string | null = initErrorMessage;

export function getFirebaseDb(): Database | null {
  return dbInstance;
}

export function getFirebaseStatus(): {
  ready: boolean;
  missingVars: string[];
  error: string | null;
} {
  return {
    ready: Boolean(dbInstance && !initErrorMessage),
    missingVars: missingFirebaseEnvVars,
    error: initErrorMessage,
  };
}
