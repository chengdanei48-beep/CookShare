---
name: quality-review
description: このリポジトリ(Next.js + TypeScript + Supabase)の全体品質レビュー。標準的な実装からの逸脱と、要件定義書・設計書(docs/)と実装の差異を点検し、静的解析・テストを実行する。「品質チェック」「レビューして」「docsと実装の差異」「PR前の確認」などで使う。
---

# 品質レビュー(quality-review)

機能追加・修正の PR を出す前や、定期的な全体点検で使うチェックリスト。
**ドキュメント(`docs/`)を正として**実装を直す。ただし docs に無い実在機能は、docs 側に追記する。

## 手順

1. 下記「自動チェック」を実行し、全て通す。
2. 「観点チェックリスト」を変更した範囲について点検し、指摘を `ファイル:行` つきでまとめる。
3. 「docs ⇔ 実装の差異」を確認する。差異は docs を正として実装を直す(docs に無い実在機能は docs へ追記)。
4. 修正は Issue → 専用ブランチ → PR(CLAUDE.md の開発フロー)で行う。動作確認のサーバー起動は CLAUDE.md のポート規約に従う。

## 自動チェック

```
npm run lint        # ESLint
npm run typecheck    # tsc --noEmit
npm run build        # Next.js ビルド
npm run test         # Vitest(単体テスト)
npx playwright test  # E2Eテスト(ブラウザのインストールが必要: npx playwright install)
```

- E2E テストはローカルまたはCIでアプリを起動した状態で実行する。CI(`.github/workflows/ci.yml`)を追加した場合は同じコマンドを実行する。
- Supabaseはクラウド上の無料プランを使うため、ローカルにDBコンテナを立てる必要はない(開発用プロジェクトへの接続情報は環境変数 `.env.local` で管理し、コミットしない)。
- 静的解析の除外は誤検知に限り、理由をコメントで残す。

## 観点チェックリスト

### フロントエンド/バックエンド(Next.js App Router / TypeScript)

- `npm run lint` / `typecheck` / `build` が警告なしで通る。`tsconfig` は `strict`。
- Server Component と Client Component の境界が適切(`"use client"` が本当に必要な箇所のみ)。
- 入力検証: フォーム入力(タイトル・材料・手順・調理時間など)の必須・文字数・型チェックをクライアント・サーバー両方で行っている。
- エラー処理: ユーザーに内部エラー詳細(スタックトレース等)を見せない。未ログイン時は適切にログイン画面へリダイレクトする。
- アクセシビリティ: フォームのラベル・エラー表示に `aria-invalid` / `aria-describedby` 等。色だけで情報を伝えない。
- 型: `any` / 不要な `!` を使わない。Supabaseのテーブル型は生成した型定義([database.md](../../../docs/database.md)のテーブル定義と一致)を使う。

### データ・認証(Supabase)

- 認証: Supabase Authを使用し、自前でパスワードを保存・ハッシュ化しない。
- Row Level Security(RLS): 各テーブル([database.md](../../../docs/database.md)参照)に適切なRLSポリシーが設定されている(自分のレシピ・コメント・お気に入りのみ更新・削除できる等)。
- 画像アップロード: 5MB以下の制限(要件定義書8章)をクライアント・Supabase Storageのポリシー両方で担保している。
- 外部API(楽天レシピAPI): APIキー(アプリID)をクライアント側コードに埋め込まず、サーバー側(Next.js API Route / Server Action)経由で呼び出している。

### テスト

- 単体テスト(Vitest + React Testing Library)は正常系だけでなく、入力エラー(必須項目未入力・文字数超過)、未ログイン状態も確認している。
- E2E テスト(Playwright)は主要なユースケース([features.md](../../../docs/features.md)のF-001〜F-009)の基本フローをカバーしている。

### docs ⇔ 実装の差異(docs を正とする)

`docs/requirements.md`・`docs/features.md`・`docs/screens.md`・`docs/database.md`・`docs/tech-stack.md` と実装を突き合わせる。

- 画面の文言・入力項目・表示項目が [画面設計](../../../docs/screens.md) と一致している。
- 各機能のフロー([機能要件](../../../docs/features.md)のユースケース)と実装の挙動が一致している。特にF-009(気分診断型レシピ検索)の「前回登録した料理の最優先表示」「候補3件のタイトル表示」「クリックで詳細表示」が実装されている。
- テーブル定義([データベース設計](../../../docs/database.md))とSupabaseの実際のテーブル・制約が一致している。
- 技術スタックのバージョン([技術スタック](../../../docs/tech-stack.md))と実際の`package.json`の依存関係が大きく乖離していないか(メジャーバージョンが変わった場合はdocsを更新)。
- 新機能を入れたら docs(要件・機能要件・画面設計・ER図・README)を同じ PR で更新する。
