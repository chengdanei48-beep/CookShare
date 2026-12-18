# CookShare 技術スタック

- 作成日: 2026-12-09
- 版: 1.4
- 関連: [要件定義書](requirements.md)

[requirements.md](requirements.md) の「9. 技術方針」の詳細版。無料・軽量・1人開発・テストのしやすさ(10章の制約)を踏まえて選定した。バージョンは2026-12-09時点でWeb検索により確認したものであり、実装着手時に各公式サイトで最新版を再確認すること。

## 選定技術とバージョン

バージョン欄は2026-12-09時点の選定時バージョン、括弧内は2026-12-18時点の実際の固定バージョン(npmパッケージは`package.json`、Supabase側のPostgres/PostgREST/Authはダッシュボードの「Infrastructure」で確認)。

| 項目 | 技術 | バージョン | 選定理由 |
|---|---|---|---|
| フロントエンド | [Next.js](https://nextjs.org/) | 16.4系で選定(実装時点の固定版: 16.5.1) | 学習リソースが豊富。Vercelとの統合が強く無料でホスティングまで完結 |
| UIライブラリ | [React](https://react.dev/) / React DOM | 19.3系(Next.js 16.5にバンドル、固定版: 19.3.1) | Next.js 16系の必須要件 |
| 言語 | [TypeScript](https://www.typescriptlang.org/) | 5.x(5.1.0以上、Next.js 16の必須要件。固定版: 5.9.3) | 型チェックによりテスト前にバグを検出できる |
| 実行環境 | [Node.js](https://nodejs.org/) | 22 LTS以上(`package.json`の`engines.node`で強制。開発機の実バージョン: v24.21.0) | Next.js単体の要件は20.9+だが、Supabase JSクライアントがNode 20非対応になったため22以上に統一(下記「整合性チェック」参照) |
| バックエンド | Next.js API Routes + [Supabase](https://supabase.com/) | - | 自前サーバー管理が不要(サーバーレス)。Supabaseが認証・DB・画像ストレージをまとめて無料提供 |
| DBクライアント | [@supabase/supabase-js](https://github.com/supabase/supabase-js) | 2.120系(固定版: 2.120.0) | Supabaseへの標準クライアント |
| SSR用Supabaseクライアント | [@supabase/ssr](https://github.com/supabase/ssr) | 0.12系(固定版: 0.12.7) | Next.js App Router(Server Components/Server Actions/Route Handler)でCookieベースのセッションを扱うための公式ラッパー。`proxy.ts`・`lib/supabase/`・`server/supabase.ts`で使用 |
| DB | Supabase(PostgreSQL) | Postgres 17.12.0.002(Supabaseダッシュボードで確認、2026-12-18時点) | [ER図](database.md)の関係構造に合致するリレーショナルDB。無料枠あり |
| REST API | PostgREST(Supabaseが内部で使用) | 17.1(Supabaseダッシュボードで確認、2026-12-18時点) | テーブルへのREST APIを自動生成。`@supabase/supabase-js`・`@supabase/ssr`経由で利用するため直接操作はしない |
| 認証 | Supabase Auth(GoTrue) | 2.200.0(Supabaseダッシュボードで確認、2026-12-18時点) | メール/パスワード認証を標準機能で提供し、パスワードのハッシュ化も標準対応 |
| 画像ストレージ | Supabase Storage | - | 無料枠1GB、5MB以下のアップロード制限(要件定義書8章)も設定可能 |
| ホスティング | [Vercel](https://vercel.com/)(フロントエンド/APIルート) + Supabase(DB/Auth/Storage) | - | いずれも無料プランで24時間稼働(要件定義書8章)を満たせる |
| 外部API | [Spoonacular API](https://spoonacular.com/food-api) | - | アカウント登録のみで無料プラン(Hobby、150ポイント/日)が利用可能。[F-009](features.md#f-009-気分診断型レシピ検索should)の気分診断検索に利用。**当初は[楽天レシピAPI](https://webservice.rakuten.co.jp/documentation/recipe-category-list)(楽天ウェブサービス)を選定していたが、2026年12月時点でアプリID発行ページが長期間503エラーで利用できず`RAKUTEN_APP_ID`を取得できなかったため、2026-12-18にSpoonacular APIへ切り替えた。楽天連携コード(`server/moodSearch/rakuten.ts`)は削除せず無効化のまま残置し、将来`RAKUTEN_APP_ID`が取得できた場合の二重化に備える**。Spoonacularの`complexSearch`は`cuisine`(料理のジャンル)と自由文検索`query`をAND条件で絞り込むため、組み合わせるとほぼ0件になることを実機確認した。そのため「肉/魚」は`includeIngredients`(材料名絞り込み、`cuisine`と組み合わせても機能する)で実装している |
| 翻訳(候補タイトル) | [MyMemory Translation API](https://mymemory.translated.net/) | - | Spoonacularのデータは英語のため、候補タイトルを日本語に機械翻訳して表示するために利用。無料・サインアップ不要(任意でメールアドレスを設定すると無料枠の上限が上がる)。機械翻訳のため訳文の精度は完全ではない |
| 翻訳(外部サイト遷移) | Google翻訳のページ翻訳プロキシ(`translate.google.com/translate?sl=en&tl=ja&u=...`) | - | 候補クリック時、外部サイトの内容をCookShare側に取り込まず、元サイトをそのまま日本語表示で開くためにURLを変換する。追加のアカウント登録・APIキー不要 |
| 単体テスト | [Vitest](https://vitest.dev/) + [React Testing Library](https://testing-library.com/) | Vitest 5系(固定版: 5.1.2)、@testing-library/react 16系(固定版: 16.3.3)、@testing-library/jest-dom 8系(固定版: 8.0.0) | Next.js公式ドキュメントが新規App Routerプロジェクト向けに推奨。Jestより高速でServer Componentsとの相性も良い(下記「整合性チェック」参照) |
| E2Eテスト | [Playwright](https://playwright.dev/) | 1.65系(固定版: 1.65.2) | 無料・OSS。ブラウザ操作を伴うE2Eテストが可能 |
| Lint | [ESLint](https://eslint.org/) + `eslint-config-next` | ESLint 10系(固定版: 10.16.0)、`eslint-config-next` 16.5.1(Next.jsのバージョンに追従) | Next.js公式のLint構成。CIの`lint-typecheck-build-test`ジョブで必須チェックとして実行 |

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

- Spoonacular APIの無料プラン枠(150ポイント/日)を超過しないか、運用開始後に実際のリクエスト数で確認する
- 楽天ウェブサービスが復旧した場合、楽天レシピAPIとの二重化(どちらか設定されている方を使う)を別途検討する
- 上表の固定バージョンは2026-12-18時点のもの。依存関係を更新する際は `npm view <package> version` で最新を確認し、本表も合わせて更新する

## 関連ドキュメント

- [機能要件(ユースケース)](features.md)
- [画面設計](screens.md)
- [データベース設計](database.md)
