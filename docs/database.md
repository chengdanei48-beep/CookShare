# CookShare データベース設計

- 作成日: 2026-12-09
- 版: 1.8
- 関連: [要件定義書](requirements.md)、[技術スタック](tech-stack.md)(Supabase/PostgreSQL)

[requirements.md](requirements.md) の「7. データ要件」の詳細版。[技術スタック](tech-stack.md)でSupabase Authを採用するため、認証情報はSupabase管理の`auth.users`に委ね、アプリ側の`profiles`テーブルで紐づける構成とする。

> **変更(v1.1)**: いいね機能用の`likes`テーブルと、カレンダーマークの閲覧済み状態を永続化する`recipe_views`テーブルを追加。`comments`に280文字以内の制約を追加([画面設計](screens.md)参照)。
> **変更(v1.4)**: Phase 1(本実装)でマイグレーション(`supabase/migrations/`)として実体化。頻繁に絞り込む列へのインデックスを追加。
> **変更(v1.5)**: Phase 3でレシピ画像用のSupabase Storageバケット`recipe-images`とそのポリシーを追加(下記「Storageポリシー方針」)。
> **変更(v1.6)**: Phase 3のRLS検証で、`service_role`にも`GRANT`権限が漏れていたことが判明し修正(下記の注意参照)。
> **変更(v1.7、2026-12-18)**: `recipes.posted_at`をS-003の投稿日入力欄から明示的に設定するよう変更(過去日の投稿・編集に対応)。
> **変更(v1.8、2026-12-18)**: `handle_new_user()`トリガーで、ニックネーム未入力時のフォールバック(メールアドレスの`@`前)および`raw_user_meta_data`由来のニックネームを`profiles.nickname`の上限(50文字)に切り詰めてから保存するよう修正(50文字を超えると新規登録全体が失敗する不具合の修正。`supabase/migrations/20261218130000_fix_nickname_length_overflow.sql`)。あわせてアプリ側の新規登録フォームにも50文字の入力検証を追加。

## ER図

```mermaid
erDiagram
    AUTH_USERS ||--|| PROFILES : "1対1"
    PROFILES ||--o{ RECIPES : "投稿する"
    PROFILES ||--o{ COMMENTS : "投稿する"
    PROFILES ||--o{ FAVORITES : "登録する"
    PROFILES ||--o{ LIKES : "いいねする"
    PROFILES ||--o{ RECIPE_VIEWS : "閲覧する"
    RECIPES ||--o{ INGREDIENTS : "含む"
    RECIPES ||--o{ STEPS : "含む"
    RECIPES ||--o{ COMMENTS : "付けられる"
    RECIPES ||--o{ FAVORITES : "登録される"
    RECIPES ||--o{ LIKES : "いいねされる"
    RECIPES ||--o{ RECIPE_VIEWS : "閲覧される"

    AUTH_USERS {
        uuid id
        string email
        string encrypted_password
    }
    PROFILES {
        uuid id
        string nickname
        timestamp created_at
    }
    RECIPES {
        uuid id
        uuid user_id
        string title
        timestamp posted_at
        int cooking_time
        int calorie
        string image_url
        text reason
        timestamp created_at
        timestamp updated_at
    }
    INGREDIENTS {
        uuid id
        uuid recipe_id
        string name
        string amount
        int sort_order
    }
    STEPS {
        uuid id
        uuid recipe_id
        int step_number
        text content
    }
    COMMENTS {
        uuid id
        uuid recipe_id
        uuid user_id
        text content
        int rating
        timestamp created_at
    }
    FAVORITES {
        uuid id
        uuid user_id
        uuid recipe_id
        timestamp created_at
    }
    LIKES {
        uuid id
        uuid user_id
        uuid recipe_id
        timestamp created_at
    }
    RECIPE_VIEWS {
        uuid id
        uuid user_id
        uuid recipe_id
        timestamp viewed_at
    }
```

## テーブル定義

### auth.users(Supabase管理)

Supabase Authが自動管理するテーブル。アプリ側では直接操作せず、`id`を外部キーとして参照する。

| 列名 | 型 | 制約 | 説明 |
|---|---|---|---|
| id | uuid | PK | ユーザーID |
| email | varchar | UNIQUE, NOT NULL | メールアドレス |
| encrypted_password | varchar | NOT NULL | ハッシュ化済みパスワード(Supabase管理) |

### profiles

| 列名 | 型 | 制約 | 説明 |
|---|---|---|---|
| id | uuid | PK, FK → auth.users.id | ユーザーID(認証ユーザーと1対1) |
| nickname | varchar(50) | NOT NULL | ニックネーム |
| created_at | timestamp | NOT NULL, DEFAULT now() | 作成日時 |

### recipes

| 列名 | 型 | 制約 | 説明 |
|---|---|---|---|
| id | uuid | PK, DEFAULT gen_random_uuid() | レシピID |
| user_id | uuid | FK → profiles.id, NOT NULL | 投稿者 |
| title | varchar(100) | NOT NULL | タイトル |
| posted_at | date | NOT NULL, DEFAULT now() | 投稿日(カレンダー表示に使用。同一日に複数件可)。`DEFAULT now()`は投稿フォーム未入力時の保険で、通常はS-003の投稿日入力欄(今日がデフォルト、過去日に変更可)の値をアプリ側から明示的に設定する(2026-12-18〜) |
| cooking_time | int | NULL | 調理時間(分) |
| calorie | int | NULL | 1食あたりのカロリー(kcal)。気分診断検索(F-009)のダイエット(カロリー制限)の絞り込みと、レシピ詳細(S-002)の常時表示に使用 |
| image_url | varchar | NULL | 画像URL(Supabase Storage、5MB以下) |
| reason | text | NULL | この料理を選んだ理由 |
| created_at | timestamp | NOT NULL, DEFAULT now() | 作成日時 |
| updated_at | timestamp | NOT NULL, DEFAULT now() | 更新日時 |

### ingredients

| 列名 | 型 | 制約 | 説明 |
|---|---|---|---|
| id | uuid | PK, DEFAULT gen_random_uuid() | 材料ID |
| recipe_id | uuid | FK → recipes.id, NOT NULL | 対象レシピ |
| name | varchar(100) | NOT NULL | 材料名(調味料を含む) |
| amount | varchar(50) | NULL | 量 |
| sort_order | int | NOT NULL, DEFAULT 0 | 表示順 |

### steps

| 列名 | 型 | 制約 | 説明 |
|---|---|---|---|
| id | uuid | PK, DEFAULT gen_random_uuid() | 手順ID |
| recipe_id | uuid | FK → recipes.id, NOT NULL | 対象レシピ |
| step_number | int | NOT NULL | 手順番号 |
| content | text | NOT NULL | 手順内容 |

### comments

評価・コメントは投稿者本人・他ユーザーのどちらでも行える([画面設計](screens.md)の権限ルール参照)。

| 列名 | 型 | 制約 | 説明 |
|---|---|---|---|
| id | uuid | PK, DEFAULT gen_random_uuid() | コメントID |
| recipe_id | uuid | FK → recipes.id, NOT NULL | 対象レシピ |
| user_id | uuid | FK → profiles.id, NOT NULL | コメント投稿者 |
| content | text | NULL, CHECK (char_length(content) <= 280) | コメント内容(280文字以内) |
| rating | int | NOT NULL, CHECK (rating BETWEEN 1 AND 5) | 評価(星1〜5) |
| created_at | timestamp | NOT NULL, DEFAULT now() | 投稿日時 |

### favorites

自分だけに見える保存リスト(ブックマーク的な機能)。[いいね](#likes)とは別の概念。

| 列名 | 型 | 制約 | 説明 |
|---|---|---|---|
| id | uuid | PK, DEFAULT gen_random_uuid() | お気に入りID |
| user_id | uuid | FK → profiles.id, NOT NULL | 登録したユーザー |
| recipe_id | uuid | FK → recipes.id, NOT NULL | 対象レシピ |
| created_at | timestamp | NOT NULL, DEFAULT now() | 登録日時 |
| | | UNIQUE (user_id, recipe_id) | 同じレシピの重複登録を防止 |

### likes

他ユーザーのレシピに対する「いいね」。件数を全ユーザーに表示する公開情報([お気に入り](#favorites)とは別の概念)。自分のレシピには表示しない([画面設計](screens.md)の権限ルール参照)。

| 列名 | 型 | 制約 | 説明 |
|---|---|---|---|
| id | uuid | PK, DEFAULT gen_random_uuid() | いいねID |
| user_id | uuid | FK → profiles.id, NOT NULL | いいねしたユーザー |
| recipe_id | uuid | FK → recipes.id, NOT NULL | 対象レシピ |
| created_at | timestamp | NOT NULL, DEFAULT now() | いいねした日時 |
| | | UNIQUE (user_id, recipe_id) | 同一レシピへの重複いいねを防止(取り消しはレコード削除) |

### recipe_views

カレンダーのマークが「閲覧済みで色が変わる」状態を、ユーザー×レシピ単位で永続化するテーブル。端末を変えても状態が引き継がれる。

| 列名 | 型 | 制約 | 説明 |
|---|---|---|---|
| id | uuid | PK, DEFAULT gen_random_uuid() | 閲覧記録ID |
| user_id | uuid | FK → profiles.id, NOT NULL | 閲覧したユーザー |
| recipe_id | uuid | FK → recipes.id, NOT NULL | 閲覧されたレシピ |
| viewed_at | timestamp | NOT NULL, DEFAULT now() | 最終閲覧日時 |
| | | UNIQUE (user_id, recipe_id) | 同一レシピの閲覧記録は1件に集約(再閲覧時はUPSERTで`viewed_at`を更新) |

## インデックス

- `recipes.user_id`: マイページのカレンダー・検索(F-003/F-004)で頻繁に絞り込むため作成
- `recipes.posted_at`: カレンダーの月表示(F-003)で頻繁に絞り込むため作成
- `ingredients.recipe_id` / `steps.recipe_id` / `comments.recipe_id` / `likes.recipe_id`: レシピ詳細表示時の関連データ取得のため作成

## RLSポリシー方針

[画面設計](screens.md)の権限ルール(評価・コメントは誰でも可、編集・写真投稿・削除は本人のみ、お気に入り・閲覧済み状態は非公開)をSupabaseのRow Level Security(RLS)で実現する方針。

| テーブル | SELECT(閲覧) | INSERT/UPDATE/DELETE(変更) |
|---|---|---|
| profiles | 認証済みユーザー全員 | 本人のみ |
| recipes | 認証済みユーザー全員 | 本人のみ |
| ingredients / steps | 認証済みユーザー全員(親レシピ経由) | 親レシピの投稿者本人のみ |
| comments | 認証済みユーザー全員 | INSERT: 認証済みユーザー全員 / DELETE: 本人のみ |
| likes | 認証済みユーザー全員(件数表示用) | 本人の行のみ(INSERT/DELETE) |
| favorites | 本人のみ(非公開) | 本人のみ |
| recipe_views | 本人のみ(非公開) | 本人のみ |

いずれのテーブルもRLSを有効化し、上記方針に沿ったポリシーをSQLで定義する(`supabase/migrations/20261210120000_init_schema.sql`)。

> **注意(Phase 3で修正)**: RLSポリシーはテーブルレベルの`GRANT`権限とは別物であり、両方が必要。Phase 1の時点では`authenticated`ロールへの`GRANT`が漏れており、RLSが許可していても`permission denied for table ...`で操作が拒否される状態だった。`supabase/migrations/20261211031000_grant_authenticated_privileges.sql`で`authenticated`への`SELECT/INSERT/UPDATE/DELETE`権限と、今後のテーブルにも自動付与されるデフォルト権限を設定して修正した。同様に`service_role`(管理者用キー。RLSはバイパスするがテーブルレベルの`GRANT`は別に必要)にも同じ権限漏れがあり、RLS検証スクリプトの実行時に`permission denied`で発覚した。`supabase/migrations/20261211032000_grant_service_role_privileges.sql`で`service_role`にも同様の権限を付与して修正した。

### RLSの検証方法

マイグレーション適用直後は、SupabaseダッシュボードのSQL Editorから以下を手動確認する(実装が進み認証・API Routesが揃ったPhase 2以降は、Vitestの結合テストとして自動化する)。

1. 2つのテストユーザーをAuth > Usersで作成する(例: userA, userB)
2. `set local role authenticated; set local "request.jwt.claims" = '{"sub":"<userAのUUID>"}';` のように`auth.uid()`をなりすまして実行し、userAが自分の`favorites`/`recipe_views`のみ見えること、userBの行は見えないことを確認する
3. userAとして他人(userB)のレシピへの`UPDATE`/`DELETE`が拒否されることを確認する
4. userAとして`comments`/`likes`への`INSERT`は成功し、他人の`comments`/`likes`の`DELETE`は拒否されることを確認する

上記と同じ内容を、本物のSupabase Auth JWTを使って自動で検証するスクリプトを`scripts/verify-rls.mjs`に用意している。`.env.local`に`SUPABASE_SERVICE_ROLE_KEY`を設定した上で`npm run verify:rls`で実行する(テストユーザー・テストデータは実行後に自動削除される)。

## Storageポリシー方針

レシピ画像は`recipe-images`バケット(Supabase Storage)に保存する。ファイルパスは`<user_id>/<ファイル名>`とし、パスの先頭(`user_id`)でアクセス制御する。

| 操作 | ポリシー |
|---|---|
| SELECT(読み取り) | 認証済みユーザー全員(グループ内公開) |
| INSERT/UPDATE/DELETE(書き込み) | パス先頭の`user_id`が自分(`auth.uid()`)と一致する場合のみ |

アップロード容量は要件定義書8章の「画像アップロードは5MB以下に制限」に従い、バケットの`file_size_limit`を5MB(5242880バイト)に設定する(クライアント側の検証と二重に防御)。

## 関連ドキュメント

- [機能要件(ユースケース)](features.md)
- [画面設計](screens.md)
- [技術スタック](tech-stack.md)
