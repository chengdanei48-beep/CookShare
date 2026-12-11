# CookShare API仕様書

- 作成日: 2026-12-10
- 版: 0.7(Phase 7: いいねの詳細を追記)
- 関連: [要件定義書](requirements.md)、[機能要件](features.md)、[画面設計](screens.md)、[データベース設計](database.md)、[実装ロードマップ](roadmap.md)

[実装ロードマップ](roadmap.md)の方針どおり、DBスキーマ確定直後にエンドポイント一覧の骨子を作成し、以降の各フェーズで実装直前に詳細(パラメータ・レスポンス例・エラーケース)を追記する(API-first)。

## 設計方針

- 認証・プロフィール・レシピ本体などの基本的なCRUDは、Supabaseクライアント(`lib/supabase/client.ts`・`server/supabase.ts`)を通じて直接操作し、RLS([データベース設計](database.md#rlsポリシー方針))でアクセス制御する。ここではその操作の「契約」をエンドポイント相当の単位で記述する(Server Actionsとして`server/`配下に実装する。[技術スタック](tech-stack.md#ディレクトリ構成バックエンドフロントエンドの分離)参照)。
- 外部API(楽天レシピAPI)を呼び出す気分診断検索のみ、アプリIDをクライアントに露出させないため**必ずNext.jsのサーバー側(Route Handler)を経由する**([技術スタック](tech-stack.md))。
- 認証はSupabase Authの標準フロー(サインアップ・ログイン・ログアウト)をそのまま利用し、自前のAPIは設けない(Phase 2で詳細化)。

## エンドポイント一覧(骨子)

| エンドポイント | メソッド | 概要 | 関連機能 | 実装フェーズ | 詳細 |
|---|---|---|---|---|---|
| (Supabase Auth標準) | - | 新規登録・ログイン・ログアウト | F-001 | Phase 2 | 追記予定 |
| `/api/recipes` | GET | レシピ一覧取得(カレンダー表示・検索用、クエリパラメータで期間・キーワード・材料を指定) | F-003, F-004 | Phase 4, 5 | カレンダー表示は[Phase4詳細](#マイページカレンダーレシピ詳細phase-4-f-003-s-004-s-002)、検索は[Phase5詳細](#レシピ検索お気に入りphase-5-f-004-f-005) |
| `/api/recipes` | POST | レシピ新規投稿 | F-002 | Phase 3 | [詳細](#レシピ投稿phase-3-f-002-s-003) |
| `/api/recipes/:id` | GET | レシピ詳細取得 | F-003 | Phase 4 | [詳細](#マイページカレンダーレシピ詳細phase-4-f-003-s-004-s-002) |
| `/api/recipes/:id` | PUT | レシピ編集(投稿者本人のみ) | F-002 | Phase 3 | [詳細](#レシピ投稿phase-3-f-002-s-003) |
| `/api/recipes/:id` | DELETE | レシピ削除(投稿者本人のみ) | F-002 | Phase 3 | [詳細](#レシピ投稿phase-3-f-002-s-003) |
| `/api/recipe-views` | POST | 閲覧済み記録(UPSERT) | F-003 | Phase 4 | [詳細](#マイページカレンダーレシピ詳細phase-4-f-003-s-004-s-002) |
| `/api/favorites` | GET | 自分のお気に入り一覧取得 | F-005 | Phase 5 | [詳細](#レシピ検索お気に入りphase-5-f-004-f-005) |
| `/api/favorites` | POST | お気に入り登録 | F-005 | Phase 5 | [詳細](#レシピ検索お気に入りphase-5-f-004-f-005) |
| `/api/favorites/:recipeId` | DELETE | お気に入り解除 | F-005 | Phase 5 | [詳細](#レシピ検索お気に入りphase-5-f-004-f-005) |
| `/api/comments` | GET | レシピに対するコメント一覧取得 | F-006 | Phase 6 | [詳細](#コメント評価phase-6-f-006)(`getRecipeDetail`で取得、Phase 4で実装済み) |
| `/api/comments` | POST | コメント・評価投稿 | F-006 | Phase 6 | [詳細](#コメント評価phase-6-f-006) |
| `/api/likes` | POST | いいね登録 | F-010 | Phase 7 | [詳細](#いいねphase-7-f-010-s-006) |
| `/api/likes/:recipeId` | DELETE | いいね取り消し | F-010 | Phase 7 | [詳細](#いいねphase-7-f-010-s-006) |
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

## レシピ投稿(Phase 3, F-002, S-003)

`server/recipes/`配下のServer Actionsとして実装する。いずれも認証必須(未ログイン時はmiddlewareで`/login`へリダイレクトされるため、Server Action自体はログイン済み前提)。

### クライアント側の入力検証

`lib/validation/recipe.ts`の純粋関数でSupabase呼び出し前に検証する。

| 関数 | 検証内容 | 不正時のエラーメッセージ |
|---|---|---|
| `validateTitle(title)` | 1〜100文字(`recipes.title`の`varchar(100)`制約と一致) | 「タイトルは1〜100文字で入力してください」 |
| `validateImageSize(sizeInBytes)` | 5MB(5 \* 1024 \* 1024バイト)以下(要件定義書8章) | 「画像は5MB以下にしてください」 |
| `validateIngredients(ingredients)` | 材料名が1件以上(空行は無視) | 「材料を1つ以上入力してください」 |
| `validateSteps(steps)` | 手順が1件以上(空行は無視) | 「手順を1つ以上入力してください」 |

### `createRecipe()` (POST /api/recipes 相当)

- 呼び出し元: `/recipes/new`(S-003、新規投稿)
- 入力: タイトル、材料(名前・量の配列)、手順(配列)、調理時間(分、任意)、カロリー(kcal、任意)、画像(5MB以下、任意)、この料理を選んだ理由(任意)
- 処理: 入力検証 → (画像があれば)Supabase Storageの`recipe-images`バケットへアップロード → `recipes`に1行INSERT(`user_id`はログインユーザー) → `ingredients`・`steps`を関連行としてINSERT
- 成功時: 作成したレシピの編集画面(`/recipes/:id/edit`)へリダイレクト(S-002詳細画面はPhase 4で実装のため暫定)
- エラーケース: 入力検証エラーはそのままフォームに表示。Storage/DBエラーは「投稿に失敗しました。時間をおいて再度お試しください」

### `updateRecipe()` (PUT /api/recipes/:id 相当)

- 呼び出し元: `/recipes/:id/edit`(S-003、編集)
- 権限: 投稿者本人のみ(`recipes.user_id`とログインユーザーが一致しない場合は実行前に拒否し、「このレシピを編集する権限がありません」を返す。RLSでも二重に保護)
- 処理: 入力検証 → (新しい画像が指定されていれば)アップロードし直し`image_url`を更新 → `recipes`をUPDATE → `ingredients`・`steps`は既存行を削除して入力内容で再INSERT(シンプルな差分なし更新)
- 成功時: 同じ編集画面に留まり、保存完了を表示

### `deleteRecipe()` (DELETE /api/recipes/:id 相当)

- 呼び出し元: `/recipes/:id/edit`(S-003、削除ボタン)
- 権限: 投稿者本人のみ(`updateRecipe`と同じ権限チェック)
- 処理: `recipes`からDELETE(`ingredients`・`steps`は`ON DELETE CASCADE`で追従)。画像ファイルもStorageから削除する
- 成功時: トップ(`/`)へリダイレクト

### 投稿者本人か否か×操作の許可マトリクス

| 操作 | 投稿者本人 | 他ユーザー |
|---|---|---|
| 編集(`updateRecipe`) | 許可 | 拒否(Server Action側のチェック + RLS) |
| 削除(`deleteRecipe`) | 許可 | 拒否(Server Action側のチェック + RLS) |

### Supabase Storage(`recipe-images`バケット)

- 5MB以下の制限はクライアント側の`validateImageSize`に加え、バケットの`file_size_limit`でも設定する(二重防御)
- 読み取り: 認証済みユーザー全員(グループ内公開のため)
- 書き込み(アップロード・削除): 認証済みユーザー本人がアップロードしたファイルのみ(ファイルパスに`user_id`を含めてポリシーで判定)

## マイページ・カレンダー・レシピ詳細(Phase 4, F-003, S-004, S-002)

カレンダー・レシピ一覧取得も、レシピ投稿と同様にSupabaseクライアントを直接呼ぶ`server/`配下の関数として実装する(認証必須)。

### カレンダーの月計算(`lib/calendar.ts`)

DB・ネットワークに依存しない純粋関数。年跨ぎ・閏年を含む分岐をVitestで網羅する(`lib/calendar.test.ts`)。

| 関数 | 内容 |
|---|---|
| `daysInMonth(year, month)` | 指定月の日数(閏年を考慮) |
| `shiftMonth(year, month, delta)` | `delta`ヶ月分シフトした`{year, month}`(年跨ぎを正しく処理) |
| `getCalendarWeeks(year, month)` | 月曜始まりの週単位のカレンダーセル配列(前後月の余白セルを含み、各週は必ず7日分) |
| `toDateKey(year, month, day)` | `recipes.posted_at`と比較するための`"YYYY-MM-DD"`文字列 |

### `listRecipesByMonth(userId, year, month)` (GET /api/recipes 相当、カレンダー用)

- 呼び出し元: `/`(S-004マイページ)
- 処理: `recipes`を`user_id`・`posted_at`(月の範囲)で取得し、日付(`dateKey`)ごとにグルーピングする。該当する`recipe_id`群について`recipe_views`を照会し、1件でも閲覧済みならその日を`viewed: true`とする
- 戻り値: `Map<dateKey, { dateKey, recipes: {id, title}[], viewed: boolean }>`

### `getRecipeDetail(recipeId)` (GET /api/recipes/:id 相当)

- 呼び出し元: `/recipes/:id`(S-002レシピ詳細)
- 処理: レシピ本体・材料・手順・コメント(評価含む、投稿者の`nickname`を`profiles`から結合)を取得。`image_url`がある場合はStorageの署名付きURL(1時間有効)を発行する(バケットが非公開のため)
- 権限: 読み取りは認証済みユーザー全員(RLSで許可)。編集・写真投稿ボタンの表示は呼び出し元のページで`recipe.user_id === ログインユーザーID`を判定して出し分ける

### `recordRecipeView(userId, recipeId)` (POST /api/recipe-views 相当)

- 呼び出し元: `/recipes/:id`表示時(レシピ詳細ページの描画中に呼ぶ)
- 処理: `recipe_views`に`(user_id, recipe_id)`で`UPSERT`し、`viewed_at`を更新する
- 効果: 次回以降のカレンダー表示で該当日のマークが「閲覧済み」表示になる

### カレンダーのマーククリック時の遷移

- その日のレシピが1件 → `/recipes/:id`(S-002)に直接遷移
- その日のレシピが複数件 → `/calendar/:date`(日付ごとの一覧ページ)を経由して選択
- 他ユーザーのレシピカレンダー(S-006、閲覧専用)はPhase 7で追加するため、現時点では自分のカレンダーのみ

## レシピ検索・お気に入り(Phase 5, F-004, F-005)

### `searchRecipes(userId, { keyword, ingredient })` (GET /api/recipes?keyword=...&ingredient=... 相当)

- 呼び出し元: `/`(S-004マイページ下部の検索フォーム)
- 対象: ログインユーザー**本人が投稿したレシピのみ**(他ユーザーのレシピ横断検索は対象外。他ユーザーのレシピはS-006経由でのみ閲覧する方針[画面設計](screens.md)のため)
- 入力: `keyword`(タイトルの部分一致、任意)、`ingredient`(材料名の部分一致、任意)。両方未入力の場合はSupabaseを呼ばず空配列を返す(検索結果欄を表示しない)
- マッチ条件: `keyword`・`ingredient`をどちらも指定した場合はAND。マッチ判定は純粋関数`lib/recipeSearch.ts`の`filterRecipes`に分離し、大文字小文字を区別しない部分一致で判定する(同値分割: キーワードが完全一致/部分一致/ヒットしない、材料のみ一致、両方指定時のAND)
- 実装: `server/recipes/search.ts`がユーザーの全レシピ+材料名をSupabaseから取得し、`filterRecipes`で絞り込む(件数が少ない家族利用規模を想定し、DB側の複雑なJOINクエリではなくアプリ側フィルタで実装)

### `addFavorite(recipeId)` / `removeFavorite(recipeId)` (POST /api/favorites, DELETE /api/favorites/:recipeId 相当)

- 呼び出し元: `/recipes/:id`(S-002レシピ詳細)のお気に入りボタン(登録済みなら「お気に入り解除」、未登録なら「お気に入り登録」を表示)
- 処理: `favorites`に`(user_id, recipe_id)`でUPSERT(`addFavorite`、重複は無視)/DELETE(`removeFavorite`)。未ログインの場合は何もしない
- 成功時: `revalidatePath`でレシピ詳細・お気に入り一覧ページを再検証し、ボタン表示を即時反映する

### `listFavorites(userId)` / `isFavorite(userId, recipeId)` (GET /api/favorites 相当)

- 呼び出し元: `/favorites`(お気に入り一覧ページ)、`/recipes/:id`(ボタンの初期表示判定)
- 処理: `favorites`を`recipes`と結合してタイトル付きで取得する(`listFavorites`)。レシピ詳細表示時は対象レシピが自分のお気に入りに入っているかを1件だけ確認する(`isFavorite`)

## コメント・評価(Phase 6, F-006)

評価・コメントは投稿者本人・他ユーザーのどちらでも投稿できる([画面設計](screens.md)権限ルール)。一覧取得は`server/recipes/getDetail.ts`の`getRecipeDetail()`(Phase 4で実装済み、`comments`を投稿者の`nickname`付きで取得)がそのまま`/api/comments` GET相当を担う。本節ではPOST(投稿)を追加する。

### クライアント側の入力検証

`lib/validation/comment.ts`の純粋関数でSupabase呼び出し前に検証する。

| 関数 | 検証内容 | 不正時のエラーメッセージ |
|---|---|---|
| `validateCommentContent(content)` | 1〜280文字([画面設計](screens.md)・[機能要件](features.md#f-006-コメント評価could)) | 「コメントは1〜280文字で入力してください」 |
| `validateRating(rating)` | 1〜5の整数(`comments.rating`の`CHECK`制約と一致) | 「評価は星1〜5で入力してください」 |

### `createComment()` (POST /api/comments 相当)

- 呼び出し元: `/recipes/:id`(S-002、評価・コメント投稿フォーム)
- 権限: ログイン済みユーザー全員(投稿者本人・他ユーザーいずれも可。RLSの`INSERT`ポリシーと一致)
- 入力: `recipeId`、`rating`(星1〜5、必須)、`content`(1〜280文字、必須)
- 処理: 入力検証 → `comments`に1行INSERT(`user_id`はログインユーザー)
- 成功時: `revalidatePath`でレシピ詳細ページを再検証し、投稿したコメントを一覧に即時反映する
- エラーケース: 入力検証エラーはそのままフォームに表示。未ログインの場合は何もしない(画面側でフォーム自体を非表示にするため通常到達しない)。DBエラーは「コメントの投稿に失敗しました。時間をおいて再度お試しください」

### 境界値テスト

| 入力 | 期待結果 |
|---|---|
| コメント0文字 | 不正(「コメントは1〜280文字で入力してください」) |
| コメント1文字(境界値) | 正当 |
| コメント280文字(境界値) | 正当 |
| コメント281文字(境界値+1) | 不正 |
| 評価0(範囲外) | 不正(「評価は星1〜5で入力してください」) |
| 評価1(境界値) | 正当 |
| 評価5(境界値) | 正当 |
| 評価6(範囲外) | 不正 |

## 他ユーザーのレシピカレンダー(Phase 7, S-006)

マイページ(S-004)の「登録済み他ユーザー名一覧」から遷移する閲覧専用カレンダー。カレンダー自体はマイページと同じ`listRecipesByMonth()`を使うが、「誰のレシピを表示するか(対象ユーザー)」と「誰が閲覧したか(閲覧済みマークの基準)」が異なる人物になるため、`listRecipesByMonth(ownerId, viewerId, year, month)`に`viewerId`引数を追加する(Phase 4時点では`ownerId === viewerId`だったため1引数で足りていた)。

- `listOtherUsers(currentUserId)` (`server/profiles/listOthers.ts`): 自分以外の`profiles`一覧(`id`, `nickname`)を取得する。マイページ・S-006の両方の「登録済み他ユーザー名一覧」で使う
- 権限: 読み取りは認証済みユーザー全員(`profiles`・`recipes`のRLSでいずれも許可済み)。S-006では編集・写真投稿ボタンを表示しない(呼び出し元ページで`isOwner`判定をそもそも行わない)

## いいね(Phase 7, F-010, S-006)

- 呼び出し元: `/recipes/:id`(S-002、他ユーザーのレシピを閲覧した場合のみ表示)
- 対象: 自分以外が投稿したレシピのみ。自分のレシピの場合はいいねボタン自体を表示しない([画面設計](screens.md)権限ルール)
- `getLikeInfo(userId, recipeId)` (`server/likes/get.ts`, GET /api/likes 相当): `likes`の件数(`count`)と、自分が既にいいね済みか(`liked`)を取得する
- `addLike(recipeId)` / `removeLike(recipeId)` (`server/likes/add.ts` / `remove.ts`, POST /api/likes, DELETE /api/likes/:recipeId 相当): `favorites`と同様にUPSERT(重複無視)/DELETEで実装。未ログインの場合は何もしない
- 成功時: `revalidatePath`でレシピ詳細ページを再検証し、件数・ボタン表示を即時反映する

### デシジョンテーブル(自分のレシピか他人のレシピか×いいね済みか否か)

| 条件: 自分のレシピか | 条件: いいね済みか | 表示 | ボタン押下時の動作 |
|---|---|---|---|
| 自分 | - | いいねボタンを表示しない | - |
| 他人 | 未いいね | 「いいねする」+件数 | `addLike`でINSERTし、件数+1・ボタンが「いいね済み」に変わる |
| 他人 | いいね済み | 「いいね済み」+件数 | `removeLike`でDELETEし、件数-1・ボタンが「いいねする」に変わる(冪等) |

## 関連ドキュメント

- [機能要件(ユースケース)](features.md)
- [画面設計](screens.md)
- [データベース設計](database.md)
- [技術スタック](tech-stack.md)
- [実装ロードマップ](roadmap.md)
