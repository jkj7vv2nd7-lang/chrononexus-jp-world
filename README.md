# ChronoNexus — Interactive 3D Historical Atlas (日本史 × 世界史 融合学習ゲーム)

**ChronoNexus（クロノネクサス）** は、日本の高校新課程（「歴史総合」「日本史探究」「世界史探究」）および国内主要5社の教科書（山川出版社・東京書籍・実教出版・清水書院・帝国書院）の学習内容を網羅し、共通テスト〜難関大学受験レベルの学力を楽しく養成できるブラウザベースの歴史学習ゲームです。

- **Original Pillowfort Build**: [ChronoNexus on Google Labs Pillowfort](https://labs.google.com/pillowfort/title/f167fadf-6100-4824-9ca3-a0eaa0ea7b54)
- **受験生向け詳細マニュアル**: [MANUAL.md](./MANUAL.md) をご覧ください。

---

## 主な特徴

- **3D地球儀 × 日本・世界 並列タイムライン**: `Sync-Lock (S)` で同時代の日本と世界の出来事を光の線で結び、`Continuity (C)` で長期的な歴史構造を追跡。
- **Causality Lab（因果関係ラボ）**: 因果連鎖パズル、歴史分岐（What-If）、時間スケール体得、多国間危機シミュレーションなど9つのモード。
- **Era Snapshot（同時代ジオラマ）**: 同じ年の日本と世界の街並みを左右分割2Dジオラマで探索。身分切替・同時代新聞・交易ルート・時代考証ミス探しを収録。
- **Memory Forge（忘却曲線 × リズム暗記）**: SM-2間隔反復アルゴリズム、リズムバトル、紛らわしい用語対決、漢字・カタカナ表記ゆれ許容エンジン搭載。
- **Exam Arena（共通テスト＆難関大実戦）**: 一次史料デコーダー、風刺画、動態地図、統計グラフ、ひっかけ選択肢解体（Trap Breaker）、白紙想起（Blank-Slate Recall）、本番模試（Pacing Trainer）を収録。
- **AI Tutor Studio & 横断モード**: 歴史人物クロスオーバー対談、論述道場、多角視点（羅生門）モード、現代ニュース逆引き、耳勉ラジオ（Chrono-Radio）。

---

## GitHub Pages へのデプロイ手順

このパッケージはビルド済みの静的アセット（`index.html`, `style.css`, `dist/bundle.js`, `assets/`）と、GitHub Actions 自動デプロイ設定（`.github/workflows/deploy.yml`）を含んでいます。

### 方法1: GitHub Actions で自動デプロイ（推奨）

1. GitHub で新しいパブリック（またはプライベート）リポジトリを作成します。
2. このZIPを展開した中身一式（`.github` や `.nojekyll` を含む全ファイル）をリポジトリの `main` ブランチにプッシュします。
   ```bash
   git init
   git add .
   git commit -m "Initial commit: ChronoNexus app, manual, and deploy workflow"
   git branch -M main
   git remote add origin https://github.com/<あなたのユーザー名>/<リポジトリ名>.git
   git push -u origin main
   ```
3. GitHub リポジトリ画面の **Settings → Pages** を開きます。
4. **Build and deployment → Source** で **GitHub Actions** を選択します。
5. 自動でデプロイワークフローが走り、数分後に `https://<あなたのユーザー名>.github.io/<リポジトリ名>/` で公開されます。

### 方法2: ブランチから直接デプロイ

1. リポジトリに全ファイルをプッシュします。
2. **Settings → Pages** → **Source** で **Deploy from a branch** を選び、ブランチに `main`（フォルダ `/ (root)`）を指定して **Save** をクリックします。

---

## ローカルでの動作確認

`dist/bundle.js` は ES Module として読み込まれるため、ローカルで確認する場合は簡易HTTPサーバー経由で開いてください（`file://` 直開きではブラウザのCORS制限により動作しません）。

```bash
# Python 3 を使う場合
python3 -m http.server 8080
# ブラウザで http://localhost:8080 を開く
```

---

## パッケージ構成

```text
.
├── .github/workflows/deploy.yml   # GitHub Pages 自動デプロイ用ワークフロー
├── .nojekyll                      # GitHub Pages の Jekyll 処理無効化
├── index.html                     # エントリポイント
├── style.css                      # スタイルシート
├── dist/bundle.js                 # ビルド済みアプリケーション本体
├── src/                           # TypeScript ソースコード & 学習データ一式
├── assets/                        # 3D地球儀テクスチャ・風刺画・音声・フォント
├── pillowfort/                    # 型定義ファイル
├── LICENSES.txt                   # サードパーティライセンス一覧
├── README.md                      # このファイル
└── MANUAL.md                      # 受験生向け完全攻略マニュアル
```

## ライセンス・注意事項

- 同梱ライブラリのライセンスは [LICENSES.txt](./LICENSES.txt) をご確認ください。
- 学習データはブラウザのローカルストレージに保存されます。別端末への引き継ぎやデータ保護のため、ゲーム内の設定画面から定期的に **JSONエクスポート** を行うことを推奨します。
