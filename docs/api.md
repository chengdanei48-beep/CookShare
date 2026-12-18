# CookShare API仕様書

- 作成日: 2026-12-10
- 版: 1.3(気分診断検索の候補に「決定」操作を追加。自分の過去レシピの候補は編集画面へ、外部APIの候補はタイトル入力済みの投稿フォームへ遷移する)
- 関連: [要件定義書](requirements.md)、[機能要件](features.md)、[画面設計](screens.md)、[データベース設計](database.md)、[実装ロードマップ](roadmap.md)

[実装ロードマップ](roadmap.md)の方針どおり、DBスキーマ確定直後にエンドポイント一覧の骨子を作成し、以降の各フェーズで実装直前に詳細(パラメータ・レスポンス例・エラーケース)を追記する(API-first)。

## 設計方針

- 認証・プロフィール・レシピ本体などの基本的なCRUDは、Supabaseクライアント(`lib/supabase/client.ts`・`server/supabase.ts`)を通じて直接操作し、RLS([データベース設計](database.md#rlsポリシー方針))でアクセス制御する。ここではその操作の「契約」をエンドポイント相当の単位で記述する(Server Actionsとして`server/`配下に実装する。[技術スタック](tech-stack.md#ディレクトリ構成バックエンドフロントエンドの分離)参照)。
- 外部API(Spoonacular API)を呼び出す気分診断検索のみ、APIキーをクライアントに露出させないため**必ずNext.jsのサーバー側(Route Handler)を経由する**([技術スタック](tech-stack.md))。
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
| `/api/mood-search` | POST | 気分診断検索(チェック項目を受け取り、自分の過去レシピ+Spoonacular APIの候補を返す) | F-009 | Phase 8 | [詳細](#気分診断検索phase-8-f-009-s-005) |

各エンドポイントの詳細は、該当フェーズの実装直前にこのファイルへ追記する(リクエスト/レスポンスのスキーマ、エラーケース、認証要件)。

## 認証(Phase 2, F-001)

Supabase Authの標準クライアントメソッドをそのまま使う。自前のAPI Routeは設けない。

### クライアント側の入力検証

Supabase呼び出し前に、`lib/validation/auth.ts`の純粋関数でフォーム入力を検証する。

| 関数 | 検証内容 | 不正時のエラーメッセージ |
|---|---|---|
| `validateEmail(email)` | `@`と`.`を含む簡易形式チェック、空文字不可 | 「メールアドレスの形式が正しくありません」 |
| `validatePassword(password)` | 8文字以上(Supabase Authの最小文字数設定と一致させる) | 「パスワードは8文字以上で入力してください」 |
| `validateNickname(nickname)` | 50文字以内(任意項目。`profiles.nickname`の`varchar(50)`制約と一致させる) | 「ニックネームは50文字以内で入力してください」 |

### `supabase.auth.signUp()` (新規登録)

- 呼び出し: `supabase.auth.signUp({ email, password, options: { data: { nickname } } })`
- `nickname`は新規登録フォームの任意入力項目。未入力時は渡さない(`handle_new_user`トリガーがメールアドレスの`@`前をフォールバックとして使う。いずれも`profiles.nickname`の上限(50文字)に切り詰めて保存する)
- 成功時: ログイン状態になり、マイページ相当のトップ(`/`)へリダイレクトする
- エラーケース:
  | ケース | Supabaseエラー | 画面表示 |
  |---|---|---|
  | メールアドレス重複 | `User already registered` (400) | 「このメールアドレスは既に登録されています」 |
  | クライアント側検証エラー | - | `validateEmail`/`validatePassword`/`validateNickname`のメッセージをそのまま表示 |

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

- `proxy.ts`(Next.js 16の`middleware.ts`後継規約)で`supabase.auth.getUser()`を呼び、トークンが期限切れの場合にリフレッシュしたクッキーをレスポンスへ反映する(`@supabase/ssr`の標準パターン)。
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
| `validatePostedDate(value, todayDateKey)` | `"YYYY-MM-DD"`形式・未入力不可・`todayDateKey`より未来不可(2026-12-18〜) | 「投稿日を入力してください」/「投稿日の形式が正しくありません」/「未来の日付は選択できません」 |

### `createRecipe()` (POST /api/recipes 相当)

- 呼び出し元: `/recipes/new`(S-003、新規投稿)
- 入力: タイトル、投稿日(`"YYYY-MM-DD"`、今日がデフォルト、過去日可・未来日不可)、材料(名前・量の配列)、手順(配列)、調理時間(分、任意)、カロリー(kcal、任意)、画像(5MB以下、任意)、この料理を選んだ理由(任意)
- 処理: 入力検証(`todayDateKey`はServer Action実行時のサーバー日付) → (画像があれば)Supabase Storageの`recipe-images`バケットへアップロード → `recipes`に1行INSERT(`user_id`はログインユーザー、`posted_at`は入力された投稿日) → `ingredients`・`steps`を関連行としてINSERT
- 成功時: 作成したレシピの編集画面(`/recipes/:id/edit`)へリダイレクト(S-002詳細画面はPhase 4で実装のため暫定)
- エラーケース: 入力検証エラーはそのままフォームに表示。Storage/DBエラーは「投稿に失敗しました。時間をおいて再度お試しください」

### `updateRecipe()` (PUT /api/recipes/:id 相当)

- 呼び出し元: `/recipes/:id/edit`(S-003、編集)
- 権限: 投稿者本人のみ(`recipes.user_id`とログインユーザーが一致しない場合は実行前に拒否し、「このレシピを編集する権限がありません」を返す。RLSでも二重に保護)
- 処理: 入力検証 → (新しい画像が指定されていれば)アップロードし直し`image_url`を更新 → `recipes`をUPDATE(投稿日を含む。投稿日を変更すると`posted_at`が更新され、カレンダー上のマーク位置も新しい日付に移動する) → `ingredients`・`steps`は既存行を削除して入力内容で再INSERT(シンプルな差分なし更新)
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

## 気分診断検索(Phase 8, F-009, S-005)

唯一、クライアントに`SPOONACULAR_API_KEY`を露出させないため、Supabaseクライアント直接呼び出しではなく**Next.jsのRoute Handler**(`app/api/mood-search/route.ts`)として実装する([技術スタック](tech-stack.md))。チェック項目の組み立て・絞り込み・候補のページングはDB・ネットワークに依存しない純粋関数(`lib/moodSearch.ts`)に分離し、Vitestでテストファーストで作る。

> **経緯**: 当初は楽天レシピAPIを使う設計だったが、楽天ウェブサービス(アプリID発行ページ)の長期障害で`RAKUTEN_APP_ID`を取得できず、長期間保留となった([要件定義書](requirements.md)11章リスク#5)。2026-12-18、復旧見込みが立たないため[Spoonacular API](https://spoonacular.com/food-api)(無料プラン、150ポイント/日)へ切り替えた。楽天連携コード(`server/moodSearch/rakuten.ts`)は削除せず無効化のまま残しており、将来`RAKUTEN_APP_ID`が取得できた場合の二重化に備える。
>
> Spoonacularのデータは英語のため、候補タイトルは[MyMemory Translation API](https://mymemory.translated.net/)(無料・サインアップ不要)で日本語に機械翻訳して表示し、クリック後の遷移先はGoogle翻訳のページ翻訳プロキシ(`translate.google.com/translate?sl=en&tl=ja&u=...`)経由のURLに変換して、外部サイトも日本語表示で開けるようにしている(2026-12-18追加)。機械翻訳のため訳文の精度は完全ではない。

### `POST /api/mood-search`

- 呼び出し元: `/mood-search`(S-005、気分診断検索フォーム)
- 権限: ログイン済みユーザーのみ(未ログインは401)

#### リクエストボディ(JSON)

| フィールド | 型 | 必須 | 説明 |
|---|---|---|---|
| `wantsPreviousRecipes` | boolean | ○ | 「前回登録した料理」チェック |
| `wantsHearty` | boolean | ○ | 「モリモリ食べたい」チェック |
| `hasNoAppetite` | boolean | ○ | 「食欲が出ない」チェック |
| `calorieLimit` | number \| null | ○ | 「ダイエット(カロリー制限)」チェック時の上限値(kcal)。未チェック時は`null` |
| `cuisine` | `"japanese"` \| `"western"` \| `"chinese"` \| `null` | ○ | 「和食/洋食/中華」の選択。いずれもチェックなしは`null` |
| `wantsRich` | boolean | ○ | 「こってり系」チェック(外部API検索条件には使わない。下記参照) |
| `mainIngredient` | `"meat"` \| `"fish"` \| `null` | ○ | 「肉/魚」の選択。いずれもチェックなしは`null` |

#### 検索条件の組み立て(`lib/moodSearch.ts`)

| 関数 | 内容 |
|---|---|
| `filterByCalorieLimit(recipes, limit)` | `limit`が`null`なら絞り込まない。`limit`が指定されている場合、`calorie`が`limit`を超える(`calorie > limit`)候補を除外する。`calorie`が`null`(未入力)の候補は除外しない(判定不能なため) |
| `buildSpoonacularQuery(input)` | `cuisine`・`mainIngredient`から、Spoonacularの`complexSearch`に渡す`{ cuisines: string[], includeIngredients: string[] }`を組み立てる。`cuisine`が`japanese`→`["Japanese"]`、`chinese`→`["Chinese"]`、`western`→`["European", "American", "Thai", "Vietnamese", "Korean"]`(SpoonacularにWestern相当の区分が無いため、洋食ボタンの裏側で非日中のAsian系も混ぜて候補の幅を広げる。UIの選択肢自体は増やさない)。`mainIngredient`(`meat`/`fish`)は`includeIngredients`に積む。`wantsRich`/`wantsHearty`/`hasNoAppetite`は外部API検索条件には含めない(Spoonacularの自由文検索`query`と`cuisine`をAND条件で組み合わせるとほぼ0件になることを実機確認したため。[技術スタック](tech-stack.md)参照)。すべて未指定なら`{ cuisines: [], includeIngredients: [] }`(この場合は外部APIを呼ばない) |
| `buildGoogleTranslateProxyUrl(url)` | 外部候補のクリック先URLを、Google翻訳のページ翻訳プロキシ経由のURL(`https://translate.google.com/translate?sl=en&tl=ja&u=<元URLをURLエンコード>`)に変換する。`url`が空文字なら空文字を返す |
| `paginateCandidates(candidates, page, pageSize = 3)` | 候補配列を`pageSize`件ずつに分割し、`{ items, hasMore }`を返す。`hasMore`は次ページが存在するかどうか(「他の候補」ボタンの有効/無効に使う) |
| `buildExternalKeywords(input)`(無効化中) | 旧・楽天レシピAPI用。カテゴリ名マッチ用の日本語キーワード配列を組み立てる。`server/moodSearch/rakuten.ts`と対で残置(現在どこからも呼ばれない) |

#### 候補タイトルの日本語翻訳(`server/moodSearch/translate.ts`)

| 関数 | 内容 |
|---|---|
| `translateToJapanese(text)` | [MyMemory Translation API](https://mymemory.translated.net/)の`GET /get?q=<text>&langpair=en&#124;ja`を呼び出し、英語の`text`を日本語に機械翻訳して返す。`text`が空文字ならAPIを呼ばず空文字を返す。APIエラー・タイムアウト(5秒)・訳文が空の場合は元の`text`をそのまま返す(呼び出し元を落とさないフォールバック) |

#### サーバー側の処理(`app/api/mood-search/route.ts`)

1. 認証確認(未ログインは401)
2. `wantsPreviousRecipes`が`true`の場合、ログインユーザーの`recipes`(`id`, `title`, `calorie`)を`posted_at`降順で取得し、`filterByCalorieLimit`で絞り込む。これを最優先候補として候補配列の先頭に積む(自分のレシピのタイトルは元々日本語のため翻訳しない)
3. `buildSpoonacularQuery(input)`の`cuisines`または`includeIngredients`が空でない場合、`server/moodSearch/spoonacular.ts`経由でSpoonacularの`GET /recipes/complexSearch`(`cuisine`・`includeIngredients`・`addRecipeInformation=true`・`number=5`)を呼び出す。結果の各候補について`translateToJapanese`でタイトルを日本語化し、`buildGoogleTranslateProxyUrl`で遷移先URL(`sourceUrl`優先、無ければ`spoonacularSourceUrl`)を翻訳プロキシ経由に変換したうえで、正規化した候補(`id`, `title`, `url`)を候補配列の末尾に積む。どちらも空の場合は外部APIを呼ばない
4. 候補配列全体(ページングはクライアント側)をレスポンスとして返す

#### レスポンス(200)

```json
{
  "candidates": [
    { "source": "own", "id": "<recipe-uuid>", "title": "<タイトル>", "url": "/recipes/<recipe-uuid>" },
    { "source": "external", "id": "<spoonacular-recipe-id>", "title": "<日本語訳したタイトル>", "url": "<レシピ元サイトまたはSpoonacularの詳細URLをGoogle翻訳プロキシ経由にしたURL>" }
  ]
}
```

- `candidates`が空配列の場合、画面側は「候補が見つかりませんでした」を表示する

#### エラーケース

| ケース | レスポンス | 画面表示 |
|---|---|---|
| 未ログイン | 401 | ログイン画面へリダイレクト(middlewareで到達しないため通常発生しない) |
| Spoonacular APIがタイムアウト(5秒)・エラーを返す | 200(外部候補のみ空で返す。`wantsPreviousRecipes`の候補があれば表示される) | 外部候補が無い旨は表示せず、取得できた候補のみ表示 |
| MyMemory Translation APIがタイムアウト(5秒)・エラーを返す、または訳文が空 | 200(該当候補のタイトルは英語の原文のまま) | タイトルが英語のまま表示される(処理は失敗させない) |
| リクエストボディが不正 | 400 | 「検索条件が正しくありません」 |

#### 候補の「決定」(2026-12-18追加)

候補一覧の各候補に「決定」リンクを表示し、クリックするとその候補を今日の投稿として扱う(API Routeの追加呼び出しはなく、いずれもクライアント側の画面遷移のみ)。

- `source: "own"`(自分の過去レシピ)の候補: 「決定(今日の投稿にする)」リンクで`/recipes/<id>/edit`(S-003編集画面)へ遷移する。レシピを複製せず、ユーザーが投稿日を今日に変更して保存する想定(`updateRecipe`、[画面設計](screens.md)のS-003投稿日入力を使う)
- `source: "external"`(Spoonacularの候補)の候補: 「決定(この内容で投稿する)」リンクで`/recipes/new?title=<タイトル>&source=external`(S-003投稿フォーム)へ遷移する。`title`クエリパラメータでタイトル欄を事前入力し、`source=external`のとき理由欄に「気分診断検索(外部)で見つけたレシピです」を事前入力したうえで、画面上部に「気分診断検索の外部候補から選んだレシピです」という案内文を表示する(外部検索由来であることが分かるようにするため)。材料・手順は空のまま、ユーザーが入力してから投稿する(`createRecipe`)

### 候補タイトルクリック時の遷移

- `source: "own"` → `url`(`/recipes/:id`、S-002)へ遷移
- `source: "external"` → `url`(Spoonacularのレシピ元サイトまたは詳細ページを、Google翻訳のページ翻訳プロキシ経由にしたURL)へ新しいタブで遷移。開いたページは日本語に自動翻訳された状態で表示される(機械翻訳のため精度は完全ではない)

### チェック組み合わせ×結果件数のデシジョンテーブル

| `wantsPreviousRecipes` | その他のチェック | 想定結果件数 | 画面の挙動 |
|---|---|---|---|
| true | なし | 自分の過去レシピのみ(0件の場合あり) | 0件なら「候補が見つかりませんでした」。1〜3件なら1ページのみ(「他の候補」は無効)。4件以上なら「他の候補」が有効 |
| false | あり(例: 和食+肉) | Spoonacular APIの候補のみ | 同上(件数に応じて「他の候補」の有効/無効が変わる) |
| true | あり | 自分の過去レシピ+Spoonacular APIの候補(自分の候補が優先的に先頭) | 同上 |
| false | なし | 候補なし(外部APIを呼ばない) | 「候補が見つかりませんでした」 |

### 境界値テスト(カロリー上限)

| `calorieLimit` | レシピの`calorie` | 期待結果 |
|---|---|---|
| 1500 | 1499(上限未満) | 候補に含む |
| 1500 | 1500(上限と同値、境界) | 候補に含む |
| 1500 | 1501(上限+1) | 候補から除外 |
| 1500 | `null`(未入力) | 候補に含む(判定不能なため除外しない) |
| `null`(チェックなし) | 任意 | 絞り込みなし(全件候補に含む) |

## 関連ドキュメント

- [機能要件(ユースケース)](features.md)
- [画面設計](screens.md)
- [データベース設計](database.md)
- [技術スタック](tech-stack.md)
- [実装ロードマップ](roadmap.md)
