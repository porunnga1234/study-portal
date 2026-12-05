import { initializeApp } from 'firebase/app';
import { getDatabase } from 'firebase/database';

// Firebase 接続設定（chirimaster-8170e / Realtime Database）
// 地理アプリと同じプロジェクトを共有し、ルームは rooms/ 配下に
// app: 'grammar' の目印と 'G' 始まりのルームIDで区別して保存する。
const firebaseConfig = {
  apiKey: 'AIzaSyB1jtYewZmcvmQsWToC38qyf4IbPGZCIbg',
  authDomain: 'chirimaster-8170e.firebaseapp.com',
  projectId: 'chirimaster-8170e',
  storageBucket: 'chirimaster-8170e.firebasestorage.app',
  messagingSenderId: '503602349557',
  appId: '1:503602349557:web:f96446cd52e88a4aa0ccbc',
  measurementId: 'G-2BSZ812KBM',
  databaseURL:
    'https://chirimaster-8170e-default-rtdb.asia-southeast1.firebasedatabase.app',
};

export const isFirebaseConfigured = Boolean(
  firebaseConfig.apiKey && firebaseConfig.projectId && firebaseConfig.databaseURL
);

let rtdbInstance = null;

if (isFirebaseConfigured) {
  try {
    const app = initializeApp(firebaseConfig, 'english-grammar');
    rtdbInstance = getDatabase(app);
  } catch (error) {
    console.warn('[firebase] 初期化に失敗しました。オンライン対戦は利用できません。', error);
    rtdbInstance = null;
  }
}

export const rtdb = rtdbInstance;

// 匿名認証が使えない環境でも参加できるよう、端末ごとのゲストIDを使う
export function getGuestUid() {
  const KEY = 'grammar_guest_uid_v1';
  try {
    let uid = localStorage.getItem(KEY);
    if (!uid) {
      uid = 'guest-' + Math.random().toString(36).slice(2, 10) + Date.now().toString(36);
      localStorage.setItem(KEY, uid);
    }
    return uid;
  } catch {
    return 'guest-' + Math.random().toString(36).slice(2, 10);
  }
}
