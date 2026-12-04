# 公共クイズアリーナ (Kokyo Quiz Arena)

高校「公共」の定期考査・共通テスト対策を最高効率で行う学習＆オンライン早押し対戦 Web アプリケーション。

## 主な機能

- **オンライン早押し対戦 (Firebase Realtime Database)**:
  - ルーム作成・6桁コード参加・リアルタイム同期
  - `runTransaction` による同時押し競合の排他制御
  - ホスト部屋設定（解答形式: 4択 / 文字パネル / 記述入力、単元選択、勝敗ルール、文字送り速度、お手つきペナルティ、エンドレスチャンス）
  - 対戦終了後の「間違えた問題 → ソロ復習リスト登録」連携
- **ソロ高速学習 & 復習リスト**:
  - 全180問・12単元収録（`src/data/questions.json`）
  - 誤答問題の自動復習リスト登録＆高速周回
  - Web Audio API シンセサイザーによる効果音（外部音声ファイル不使用）
  - LocalStorage 永続化 & Base64 データ引き継ぎコード

## セットアップ

```bash
npm install
cp .env.example .env.local
# .env.local に Firebase Realtime Database の設定を記入
npm run dev
```

`.env.local` が未設定でもビルドおよびローカル模擬対戦（CPU対戦）・ソロ学習は動作します。
