# VRCQL – VRChat Quick Launcher

美しいダークなガラスUIから、VRChatのプロフィール・外部アプリ・起動オプションをスマートに管理する Windows 向けランチャーです。Tailwind CSS 4 と React を使った軽快な体験を提供します。

## ✨ 特長

- プロフィール管理: 名前・説明・引数・インデックスでシンプルに管理
- ワンクリック起動: VR/デスクトップ切替、外部アプリ同時起動
- 起動オプション保存: プロファイル別/グローバル設定に対応
- カスタム背景: 画像・不透明度・ぼかし・明るさを調整可能
- モダンUI: Tailwind 4 + shadcn/ui + lucide-react

## 🚀 クイックスタート

インストーラ（推奨）

- Releases から最新の「VRCQL Setup.exe」を入手して実行

ソースから

```powershell
git clone https://github.com/kqnade/VRCQL.git
cd VRCQL

# 依存関係
bun install
# または
npm install

# ビルド（CSS + Renderer）
bun run build:renderer

# アプリ起動
bun run start
# または
npm start
```

## 🧭 使い方

1) 初期設定

- 右上の「設定」から Steam の launch.exe のパスを登録
- プロファイル（名前・説明・引数）を作成し、必要なら外部アプリを紐づけ

1) ダッシュボード

- Profiles パネル: 左のリストから選択/編集/削除、外部アプリや起動オプションの管理
- Launch セクション: 選択中プロファイルを VR/デスクトップモードで起動
- Stats: 登録数、選択中、ランチャーの設定状況を表示

1) モーダル

- Launch Options: VRChat 公式に準拠したフラグをUIで編集
- External Apps: VRCXなどの同時起動設定

ヒント: 起動フラグは VRChat 公式ドキュメントを参照してください
[VRChat Launch Options](https://docs.vrchat.com/docs/launch-options)

## 🧩 仕組みと構成

- 起動方式: Steam の launch.exe を呼び出して VRChat を起動
- プロフィール: { name, description, args, index } / `--profile={index}` を付与
- 設定: settings.json に保存（認証情報は扱いません）

プロジェクト構成

```text
VRCQL/
├── main.js                # Electron メイン
├── preload.js             # IPC ブリッジ
├── renderer/
│   ├── App.jsx
│   ├── components/
│   ├── styles/app.css
│   └── index.jsx
├── dist/                  # ビルド成果物（CSS/renderer）
├── profiles.json          # プロファイル
├── settings.json          # 設定
└── package.json
```

## 🛠️ 開発

```powershell
# CSS ウォッチ
bun run tailwind:watch

# 開発起動（別ターミナルで）
bun run dev

# 本番ビルド
bun run build
```

`bun run build` は以下を実行します

1) tailwind:build → dist/index.css 生成
2) build:renderer → dist/index.js 生成
3) build:fix-paths → index.html の参照修正
4) electron-builder → Windows インストーラ作成

## 📦 技術

- Electron 27 / React 18 / Tailwind CSS 4 / PostCSS
- shadcn/ui / lucide-react
- Bun 1.x（推奨）

## � トラブルシューティング

| 症状 | 対処 |
| --- | --- |
| ランチャーのパスが未設定 | 設定から launch.exe を指定 |
| 外部アプリが起動しない | パス/権限/引数とプロファイルの有効化を確認 |

## 📝 ライセンス / 免責

MIT License

本ツールは VRChat 非公式です。VRChat Inc. とは一切関係がありません。
