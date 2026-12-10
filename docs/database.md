# CookShare データベース設計

- 作成日: 2026-12-09
- 版: 1.3
- 関連: [要件定義書](requirements.md)、[技術スタック](tech-stack.md)(Supabase/PostgreSQL)

[requirements.md](requirements.md) の「7. データ要件」の詳細版。[技術スタック](tech-stack.md)でSupabase Authを採用するため、認証情報はSupabase管理の`auth.users`に委ね、アプリ側の`profiles`テーブルで紐づける構成とする。

> **変更(v1.1)**: いいね機能用の`likes`テーブルと、カレンダーマークの閲覧済み状態を永続化する`recipe_views`テーブルを追加。`comments`に280文字以内の制約を追加([画面設計](screens.md)参照)。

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
| posted_at | date | NOT NULL, DEFAULT now() | 投稿日(カレンダー表示に使用。同一日に複数件可) |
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

いずれのテーブルもRLSを有効化し、上記方針に沿ったポリシーをSQLで定義する(実装時に`supabase/migrations/`等へ記述)。

## 関連ドキュメント

- [機能要件(ユースケース)](features.md)
- [画面設計](screens.md)
- [技術スタック](tech-stack.md)
