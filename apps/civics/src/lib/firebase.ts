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

const config: FirebaseEnvConfig = {
  apiKey: readEnv('VITE_FIREBASE_API_KEY'),
  authDomain: readEnv('VITE_FIREBASE_AUTH_DOMAIN'),
  databaseURL: readEnv('VITE_FIREBASE_DATABASE_URL'),
  projectId: readEnv('VITE_FIREBASE_PROJECT_ID'),
  storageBucket: readEnv('VITE_FIREBASE_STORAGE_BUCKET'),
  messagingSenderId: readEnv('VITE_FIREBASE_MESSAGING_SENDER_ID'),
  appId: readEnv('VITE_FIREBASE_APP_ID'),
};

export const missingFirebaseEnvVars: string[] = REQUIRED_ENV_KEYS.filter(
  (key) => !readEnv(key)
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
