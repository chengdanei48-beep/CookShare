# CookShare 技術スタック

- 作成日: 2026-12-09
- 版: 1.2
- 関連: [要件定義書](requirements.md)

[requirements.md](requirements.md) の「9. 技術方針」の詳細版。無料・軽量・1人開発・テストのしやすさ(10章の制約)を踏まえて選定した。バージョンは2026-12-09時点でWeb検索により確認したものであり、実装着手時に各公式サイトで最新版を再確認すること。

## 選定技術とバージョン

| 項目 | 技術 | バージョン(2026-12-09時点) | 選定理由 |
|---|---|---|---|
| フロントエンド | [Next.js](https://nextjs.org/) | 16.4系(最新パッチは `npm view next version` で確認) | 学習リソースが豊富。Vercelとの統合が強く無料でホスティングまで完結 |
| UIライブラリ | [React](https://react.dev/) / React DOM | 19.3系(Next.js 16.4にバンドル) | Next.js 16系の必須要件 |
| 言語 | [TypeScript](https://www.typescriptlang.org/) | 5.x(5.1.0以上、Next.js 16の必須要件) | 型チェックによりテスト前にバグを検出できる |
| 実行環境 | [Node.js](https://nodejs.org/) | 22 LTS以上 | Next.js単体の要件は20.9+だが、Supabase JSクライアントがNode 20非対応になったため22以上に統一(下記「整合性チェック」参照) |
| バックエンド | Next.js API Routes + [Supabase](https://supabase.com/) | - | 自前サーバー管理が不要(サーバーレス)。Supabaseが認証・DB・画像ストレージをまとめて無料提供 |
| DBクライアント | [@supabase/supabase-js](https://github.com/supabase/supabase-js) | 2.120系 | Supabaseへの標準クライアント |
| DB | Supabase(PostgreSQL) | - | [ER図](database.md)の関係構造に合致するリレーショナルDB。無料枠あり |
| 認証 | Supabase Auth | - | メール/パスワード認証を標準機能で提供し、パスワードのハッシュ化も標準対応 |
| 画像ストレージ | Supabase Storage | - | 無料枠1GB、5MB以下のアップロード制限(要件定義書8章)も設定可能 |
| ホスティング | [Vercel](https://vercel.com/)(フロントエンド/APIルート) + Supabase(DB/Auth/Storage) | - | いずれも無料プランで24時間稼働(要件定義書8章)を満たせる |
| 外部API | [楽天レシピAPI](https://webservice.rakuten.co.jp/documentation/recipe-category-list)(楽天ウェブサービス) | - | アプリID登録のみで無料利用可能。日本語レシピデータに対応し、[F-009](features.md#f-009-気分診断型レシピ検索should)の気分診断検索に利用。**2026年12月時点、楽天ウェブサービス(アプリID発行ページ)が長期間503エラーで利用できず`RAKUTEN_APP_ID`を未取得。連携は一時保留中(実装(`server/moodSearch/rakuten.ts`)は用意済みで、`RAKUTEN_APP_ID`を`.env.local`に設定すれば追加対応なく有効化できる)。復旧後、エンドポイント(app.rakuten.co.jp → openapi.rakuten.co.jp)やReferer要件が変更されていないかも併せて再確認する** |
| 単体テスト | [Vitest](https://vitest.dev/) + [React Testing Library](https://testing-library.com/) | 最新 | Next.js公式ドキュメントが新規App Routerプロジェクト向けに推奨。Jestより高速でServer Componentsとの相性も良い(下記「整合性チェック」参照) |
| E2Eテスト | [Playwright](https://playwright.dev/) | 1.65系(最新1.65.2) | 無料・OSS。ブラウザ操作を伴うE2Eテストが可能 |

## 整合性チェックの結論

技術選定にあたり各技術の組み合わせを確認した結果、重大な非互換はないが以下2点を調整した。

1. **Node.jsバージョンを22 LTS以上に統一**
   Next.js 16は単体ではNode.js 20.9.0以上で動作するが、Supabase JSクライアント(`@supabase/supabase-js`)は2026-06-30でNode.js 20のサポートを終了している。両方を満たすため、開発・本番ともにNode.js 22以上(Vercelの新デフォルトは26系)を使用する。
2. **単体テストをJestからVitestに変更**
   当初はJest + React Testing Libraryを想定していたが、Next.js公式ドキュメントが新規App Routerプロジェクトに対してVitestを推奨しており、速度・Server Componentsとの相性の面でも優位なため、JestをVitestに置き換えた。Playwright(E2E)との役割分担は変更なし。
3. **他ユーザーのレシピ閲覧(S-006)にはRow Level Security(RLS)の設計が必要**
   マイページ起点のユースケース変更([features.md](features.md) F-003/F-010)で、他ユーザーのレシピ・カレンダーを閲覧する機能が追加された。これはSupabaseのRow Level Security(RLS)でグループ全体への読み取りポリシーを設定すれば標準機能で対応可能であり、技術選定の変更は不要。方針は[データベース設計のRLSポリシー方針](database.md#rlsポリシー方針)にまとめた。

## ディレクトリ構成(バックエンド/フロントエンドの分離)

Phase 3以降、Server Actions・Supabase操作が増えることを見据え、Phase 2でサーバー側ロジックと画面を分離した。

| ディレクトリ | 役割 |
|---|---|
| `app/` | 画面(ページ・レイアウト)のみ。Server Actionsは`server/`からimportして使う |
| `server/` | バックエンド処理本体(Server Actions、Supabaseサーバークライアント経由のDB/Auth操作) |
| `lib/` | フロントエンド・両方で使う共有コード(ブラウザ用Supabaseクライアント、入力検証などの純粋関数) |
| `proxy.ts` | Next.jsの規約上ルート直下必須のため、セッションリフレッシュ処理もここに置く(例外。Next.js 16の`middleware.ts`は非推奨のため`proxy.ts`規約を採用) |

## 今後の確認事項

- 楽天レシピAPIのエンドポイント・認証方式(上表参照)は実装着手時に公式ドキュメントで再確認する
- 各ライブラリのバージョンはプロジェクト開始時に `npm view <package> version` で最新を再取得する

## 関連ドキュメント

- [機能要件(ユースケース)](features.md)
- [画面設計](screens.md)
- [データベース設計](database.md)
