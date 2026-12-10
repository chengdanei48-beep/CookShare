# CLAUDE.md

このファイルはこのリポジトリで作業する際にClaude Codeが厳守すべきルールを定める。

## プロジェクト

家族・友人の少人数グループでレシピを共有するWebアプリ「CookShare」(学習用)。レシピの投稿・閲覧・検索・コメント・お気に入りに加え、気分診断型のチェック式質問から外部レシピAPIで候補を検索する機能(F-009)を持つ。全体公開はせず、登録済みの少数グループ内限定で利用する。仕様の正は `docs/`(要件定義書 `docs/requirements.md`、機能要件 `docs/features.md`、画面設計 `docs/screens.md`、データベース設計 `docs/database.md`、技術スタック `docs/tech-stack.md`)。実装が docs と食い違う場合は docs を正として直す(docs に無い実在機能は docs へ追記)。

要件定義・設計(`docs/`)に基づき、本実装(Next.js/Supabase)を[実装ロードマップ](docs/roadmap.md)のフェーズに沿って進めている。画面確認用に`mockup/`配下へHTML/CSS/JSのみの静的プロトタイプ(DB不使用、localStorageで代替)を作成済みだが、これは仕様のたたき台であり正ではなく、本実装は`mockup/`を直接引き継がない。

## 技術スタック

Next.js(React + TypeScript)+ Supabase(PostgreSQL / Auth / Storage)+ Vercel。バージョン・選定理由・整合性チェックの詳細は `docs/tech-stack.md` を参照。

- 認証・DB・画像ストレージはSupabaseに委ね、自前でパスワードやセッションを管理しない。
- 外部API(楽天レシピAPI)の呼び出しはサーバー側(Next.js API Route / Server Action)経由で行い、アプリIDをクライアントに露出させない。
- テーブル定義は `docs/database.md` を正とする。Supabase側のテーブル・RLSポリシーを変更したら同じPRでdocsも更新する。

## 開発環境のセットアップ(実装開始時)

1. Next.jsプロジェクトを作成し、`package.json` の `engines.node` を `>=22` に設定する(`docs/tech-stack.md` の整合性チェック参照)。
2. Supabaseプロジェクトを作成し、接続情報を `.env.local` に設定する(`.env.local` はコミットしない。雛形として `.env.example` を用意する)。
3. 楽天レシピAPIのアプリIDを取得し、サーバー側の環境変数として設定する。

## 開発フロー(厳守)

### 1. 作業開始前に必ずGitHub Issueを作成する

機能追加・修正に着手する前に、`gh issue create` で目的・背景・完了条件を明記したIssueを起票する。Issue番号は以降のブランチ名・PRで参照する。

### 2. Issueごとに専用ブランチを作成する

mainから直接作業しない。必ずIssueに対応する専用ブランチを作成してから作業する。

命名規則: `種別/issue番号-概要`

- 種別: `feature`, `fix`, `chore`, `docs` など
- 例: `feature/3-mood-search`, `fix/5-favorite-duplicate`

### 3. mainへの直接pushは禁止。必ずPR経由でマージする

`git push origin main` のような直接pushは行わない。

作業完了後は `gh pr create` でPRを作成しマージする。PR本文にはIssue番号への参照(例: `Closes #3`)を含める。

## 品質レビュー

PRを出す前や、全体を点検するときは、スキル `quality-review`(`.claude/skills/quality-review/SKILL.md`)のチェックリストに沿って確認する。**変更した範囲ごとに、PR を出す前に必ず実施する。** 結果は PR 本文に書く。

`npm run lint` / `npm run typecheck` / `npm run build` / `npm run test`(Vitest)が通ること。E2Eテスト(Playwright)は主要なユースケースの変更時に実行する。Supabaseの認証情報・APIキー・`.env.local` を表示・コミット・送信しない。

## 動作確認でのサーバー起動(厳守)

動作確認のためにサーバーを起動するときは、必ずアプリの既定ポートで起動する。ポートが競合しても、別のポートに逃げてはならない。

### 既定ポート

| 対象 | ポート | 定義箇所 |
|---|---|---|
| フロントエンド/APIルート(Next.js開発サーバー) | 3000 | Next.jsの既定値(`next dev`) |

Supabaseはクラウド上の無料プランを使うため、ローカルにDB・認証用コンテナを立てる必要はない(Supabase CLIでローカルスタックを使う場合は `docs/tech-stack.md` に手順を追記する)。

### ルール

1. サーバーを起動する前に、既定ポート(3000)が使われていないか確認する。
2. **使われていた場合は、必ずそのポートを使っているプロセスを停止してから、既定ポートで起動する。** `next dev -p 3001` のような別ポートでの起動は禁止する。
3. 同じアプリのサーバーがすでに既定ポートで動いている場合も、最新のコードを反映するため、停止して起動し直す。
4. 停止したプロセス(PID・コマンドライン)は、作業報告でユーザーに伝える。
5. 起動後は、既定ポートで応答することを確認する(例: `http://localhost:3000/`)。

### ポートを使っているプロセスの停止(PowerShell)

```powershell
$port = 3000   # 対象のポート
$pids = Get-NetTCPConnection -LocalPort $port -State Listen -ErrorAction SilentlyContinue |
        Select-Object -ExpandProperty OwningProcess -Unique
foreach ($p in $pids) {
  Get-CimInstance Win32_Process -Filter "ProcessId=$p" | Select-Object ProcessId, Name, CommandLine  # 報告用に控える
  Stop-Process -Id $p -Force
}
```

停止後、ポートが解放されたこと(`Get-NetTCPConnection -LocalPort $port -State Listen` が何も返さないこと)を確認してから起動する。
