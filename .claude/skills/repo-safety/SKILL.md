---
name: repo-safety
description: このリポジトリ(CookShare)でgitへのステージ/コミット、またはNext.js開発サーバーの起動を行う前に必ず使う。秘密情報の誤コミット防止とサーバー起動ポート固定のルールをチェックする。「git add」「git commit」「push」「npm run dev」「next dev」「サーバー起動」「動作確認」などで使う。
---

# repo-safety

CookShareリポジトリでの2つの安全確認ルール。詳細は `CLAUDE.md` の「開発フロー」「動作確認でのサーバー起動」を参照。

## 1. 秘密情報を誤ってコミットしない

git add / commit の前に必ず確認する:

- `.env.local` がステージされていないか(`git status` で確認)
- `.gitignore` に `.env.local` が含まれているか
- Supabaseの `service_role` キー、楽天APIのアプリIDなど秘密情報を含むファイルを広範囲な `git add -A` / `git add .` で巻き込んでいないか
- コミット前に `git status` の出力を見て、意図しないファイルが入っていないか目視確認する

## 2. 開発サーバーは既定ポート(3000)固定、別ポードへ逃げない

動作確認のために `next dev` を起動する前に、必ず以下の手順を踏む(PowerShell):

```powershell
$port = 3000
$pids = Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue |
        Select-Object -ExpandProperty OwningProcess -Unique
foreach ($p in $pids) {
  Get-CimInstance Win32_Process -Filter "ProcessId=$p" | Select-Object ProcessId, Name, CommandLine
  Stop-Process -Id $p -Force
}
```

- ポートが空いていなければ、使っているプロセスを停止してから起動する
- `next dev -p 3001` のような別ポートでの起動は禁止
- 既に同じアプリが3000番で動いていても、最新コードを反映するため停止して起動し直す
- 停止したプロセス(PID・コマンドライン)はユーザーへの報告に含める
- 起動後は `http://localhost:3000/` で応答することを確認する
