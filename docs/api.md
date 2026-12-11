# CookShare API仕様書

- 作成日: 2026-12-10
- 版: 0.2(Phase 2: 認証の詳細を追記)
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

## 認証(Phase 2, F-001)

Supabase Authの標準クライアントメソッドをそのまま使う。自前のAPI Routeは設けない。

### クライアント側の入力検証

Supabase呼び出し前に、`lib/validation/auth.ts`の純粋関数でフォーム入力を検証する。

| 関数 | 検証内容 | 不正時のエラーメッセージ |
|---|---|---|
| `validateEmail(email)` | `@`と`.`を含む簡易形式チェック、空文字不可 | 「メールアドレスの形式が正しくありません」 |
| `validatePassword(password)` | 8文字以上(Supabase Authの最小文字数設定と一致させる) | 「パスワードは8文字以上で入力してください」 |

### `supabase.auth.signUp()` (新規登録)

- 呼び出し: `supabase.auth.signUp({ email, password, options: { data: { nickname } } })`
- `nickname`は新規登録フォームの任意入力項目。未入力時は渡さない(`handle_new_user`トリガーがメールアドレスの`@`前をフォールバックとして使う)
- 成功時: ログイン状態になり、マイページ相当のトップ(`/`)へリダイレクトする
- エラーケース:
  | ケース | Supabaseエラー | 画面表示 |
  |---|---|---|
  | メールアドレス重複 | `User already registered` (400) | 「このメールアドレスは既に登録されています」 |
  | クライアント側検証エラー | - | `validateEmail`/`validatePassword`のメッセージをそのまま表示 |

### `supabase.auth.signInWithPassword()` (ログイン)

- 呼び出し: `supabase.auth.signInWithPassword({ email, password })`
- 成功時: トップ(`/`)へリダイレクトする
- エラーケース:
  | ケース | Supabaseエラー | 画面表示 |
  |---|---|---|
  | メールアドレス・パスワード不一致 | `Invalid login credentials` (400) | 「メールアドレスまたはパスワードが正しくありません」 |

### `supabase.auth.signOut()` (ログアウト)

- トップのログアウトボタンから呼び出す。成功時はログイン画面(`/login`)へリダイレクトする。

### セッション管理

- `middleware.ts`で`supabase.auth.getUser()`を呼び、トークンが期限切れの場合にリフレッシュしたクッキーをレスポンスへ反映する(`@supabase/ssr`の標準パターン)。
- 未ログイン状態で`/`等の保護対象パスにアクセスした場合は`/login`へリダイレクトする。`/login`・`/signup`は未ログインでもアクセス可能。

## 関連ドキュメント

- [機能要件(ユースケース)](features.md)
- [画面設計](screens.md)
- [データベース設計](database.md)
- [技術スタック](tech-stack.md)
- [実装ロードマップ](roadmap.md)
