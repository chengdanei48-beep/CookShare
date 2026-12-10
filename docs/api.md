# CookShare API仕様書

- 作成日: 2026-12-10
- 版: 0.1(骨子)
- 関連: [要件定義書](requirements.md)、[機能要件](features.md)、[画面設計](screens.md)、[データベース設計](database.md)、[実装ロードマップ](roadmap.md)

[実装ロードマップ](roadmap.md)の方針どおり、DBスキーマ確定直後にエンドポイント一覧の骨子を作成し、以降の各フェーズで実装直前に詳細(パラメータ・レスポンス例・エラーケース)を追記する(API-first)。

## 設計方針

- 認証・プロフィール・レシピ本体などの基本的なCRUDは、Supabaseクライアント(`lib/supabase/client.ts`・`lib/supabase/server.ts`)を通じて直接操作し、RLS([データベース設計](database.md#rlsポリシー方針))でアクセス制御する。ここではその操作の「契約」をエンドポイント相当の単位で記述する(Server Actionsまたは Route Handler として実装する想定)。
- 外部API(楽天レシピAPI)を呼び出す気分診断検索のみ、アプリIDをクライアントに露出させないため**必ずNext.jsのサーバー側(Route Handler)を経由する**([技術スタック](tech-stack.md))。
- 認証はSupabase Authの標準フロー(サインアップ・ログイン・ログアウト)をそのまま利用し、自前のAPIは設けない(Phase 2で詳細化)。

## エンドポイント一覧(骨子)

| エンドポイント | メソッド | 概要 | 関連機能 | 実装フェーズ | 詳細 |
|---|---|---|---|---|---|
| (Supabase Auth標準) | - | 新規登録・ログイン・ログアウト | F-001 | Phase 2 | 追記予定 |
| `/api/recipes` | GET | レシピ一覧取得(カレンダー表示・検索用、クエリパラメータで期間・キーワード・材料・タグを指定) | F-003, F-004 | Phase 4, 5 | 追記予定 |
| `/api/recipes` | POST | レシピ新規投稿 | F-002 | Phase 3 | 追記予定 |
| `/api/recipes/:id` | GET | レシピ詳細取得 | F-003 | Phase 4 | 追記予定 |
| `/api/recipes/:id` | PUT | レシピ編集(投稿者本人のみ) | F-002 | Phase 3 | 追記予定 |
| `/api/recipes/:id` | DELETE | レシピ削除(投稿者本人のみ) | F-002 | Phase 3 | 追記予定 |
| `/api/recipe-views` | POST | 閲覧済み記録(UPSERT) | F-003 | Phase 4 | 追記予定 |
| `/api/favorites` | GET | 自分のお気に入り一覧取得 | F-005 | Phase 5 | 追記予定 |
| `/api/favorites` | POST | お気に入り登録 | F-005 | Phase 5 | 追記予定 |
| `/api/favorites/:recipeId` | DELETE | お気に入り解除 | F-005 | Phase 5 | 追記予定 |
| `/api/comments` | GET | レシピに対するコメント一覧取得 | F-006 | Phase 6 | 追記予定 |
| `/api/comments` | POST | コメント・評価投稿 | F-006 | Phase 6 | 追記予定 |
| `/api/likes` | POST | いいね登録 | F-010 | Phase 7 | 追記予定 |
| `/api/likes/:recipeId` | DELETE | いいね取り消し | F-010 | Phase 7 | 追記予定 |
| `/api/mood-search` | POST | 気分診断検索(チェック項目を受け取り、自分の過去レシピ+楽天レシピAPIの候補を返す) | F-009 | Phase 8 | 追記予定 |

各エンドポイントの詳細は、該当フェーズの実装直前にこのファイルへ追記する(リクエスト/レスポンスのスキーマ、エラーケース、認証要件)。

## 関連ドキュメント

- [機能要件(ユースケース)](features.md)
- [画面設計](screens.md)
- [データベース設計](database.md)
- [技術スタック](tech-stack.md)
- [実装ロードマップ](roadmap.md)
