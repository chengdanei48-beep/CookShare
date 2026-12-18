# CookShare

**本番環境**: https://cookshare-six.vercel.app(登録済みの少数グループ内限定の運用を想定しており、一般公開はしていません)

家族・友人の少人数グループで、作った料理のレシピを記録・共有するWebアプリです。学習目的で、要件定義から設計・実装まで一通り作ります。レシピを投稿(画像・材料・手順・調理時間つき)し、グループ内で閲覧・コメント・評価・お気に入り登録ができます。食べたいものが決まらないときは、気分診断型のチェック式質問に答えると、自分の過去のレシピと外部レシピAPIの候補から3件を提案してくれます。

- 全体公開はせず、**登録済みの少数グループ内限定**で利用します(SNSのような全体公開のタイムラインは持ちません)。
- フォロー・タイムライン機能は対象外です(詳細は [要件定義書](docs/requirements.md) 2.2節)。
- 要件定義・設計(`docs/`)に基づき、Next.js/Supabaseでの本実装を[実装ロードマップ](docs/roadmap.md)のフェーズに沿って進めています。画面確認用に`mockup/`配下へHTML/CSS/JSのみの静的プロトタイプ(DB不使用)も作成済みですが、仕様のたたき台であり正ではありません。詳細な前提・制約は [要件定義書](docs/requirements.md) を参照してください。

## 画面

| ログイン | マイページ | レシピ詳細 |
|---|---|---|
| ![ログイン画面](docs/screenshots/login.png) | ![マイページ画面](docs/screenshots/mypage.png) | ![レシピ詳細画面](docs/screenshots/recipe-detail.png) |

| 気分診断検索 | お気に入り一覧 | レシピ投稿 |
|---|---|---|
| ![気分診断検索画面](docs/screenshots/mood-search.png) | ![お気に入り一覧画面](docs/screenshots/favorites.png) | ![レシピ投稿画面](docs/screenshots/recipe-new.png) |

## 主な機能

| 区分 | 内容 | 優先度 |
|---|---|---|
| ユーザー登録・ログイン | メールアドレス/パスワードによる登録・ログイン(Supabase Auth) | Must |
| レシピ投稿 | タイトル・材料・手順・調理時間・画像・この料理を選んだ理由を投稿 | Must |
| レシピ閲覧・詳細表示 | カレンダー形式の一覧から日付をクリックして詳細表示 | Must |
| レシピ検索・絞り込み | キーワード・材料・タグで検索 | Should |
| お気に入り・保存 | レシピをお気に入り登録し、マイページで一覧確認 | Should |
| コメント・評価 | 星1〜5の評価とコメント投稿 | Could |
| 気分診断型レシピ検索 | 「前回登録した料理」「モリモリ食べたい」「ダイエット(カロリー上限値)」「和食/洋食/中華」「肉/魚」等のチェック式質問から、自分の登録済みレシピを最優先に、外部API(Spoonacular API)の候補を含めて3件をタイトルで提示。外部候補のタイトルは日本語に機械翻訳し、クリック時は翻訳済みの外部ページを表示。「他の候補」ボタンで次の3件を表示 | Should |
| いいね機能 | 他ユーザーのレシピに「いいね」を付けられる(件数表示、自分のレシピには表示しない) | Should |

機能の詳細(ユースケース)は [機能要件](docs/features.md)、画面は [画面設計](docs/screens.md) を参照してください。

**対象外**: フォロー・タイムライン機能、通報・管理機能の詳細設計(詳細は要件定義書2.2節・5章)。

## 技術スタック

無料枠で完結し、1人開発でも運用しやすい構成を選定しています。バージョンと選定理由・組み合わせ上の整合性チェックは [技術スタック](docs/tech-stack.md) を参照してください。

| 区分 | 技術 |
|---|---|
| フロントエンド | Next.js(React + TypeScript) |
| バックエンド | Next.js API Routes + Supabase |
| データベース | Supabase(PostgreSQL) |
| 認証 | Supabase Auth |
| 画像ストレージ | Supabase Storage |
| ホスティング | Vercel(フロントエンド/APIルート)+ Supabase(DB/Auth/Storage) |
| 外部API | Spoonacular API(2026-12-18、楽天レシピAPIから切替)+ MyMemory Translation API(候補タイトルの日本語翻訳) |
| テスト | Vitest + React Testing Library(単体)、Playwright(E2E) |

## ディレクトリ構成

```
CookShare/
├─ docs/
│  ├─ requirements.md    … 要件定義書(背景・スコープ・非機能要件・制約・リスク・変更履歴。ハブドキュメント)
│  ├─ features.md         … 機能要件(F-001〜F-010をユースケース形式で記述)
│  ├─ screens.md           … 画面設計(画面一覧・画面遷移図)
│  ├─ database.md          … データベース設計(ER図・テーブル定義)
│  ├─ tech-stack.md        … 技術スタック(バージョン・選定理由・整合性チェック結果)
│  ├─ roadmap.md           … 本実装のフェーズ計画
│  ├─ api.md               … APIエンドポイント一覧・契約
│  └─ performance.md       … Phase 9の性能確認・応答時間計測結果
├─ mockup/                 … 画面確認用の静的プロトタイプ(HTML/CSS/JSのみ、DB不使用、仕様の正ではない)
├─ app/                    … Next.jsアプリ本体(App Router)
├─ lib/                    … 共通ロジック(カレンダー計算・レシピ検索・バリデーション等)、lib/supabase/はブラウザ用クライアントのみ
├─ server/                 … サーバー側処理本体(auth/comments/favorites/likes/profiles/recipes/recipeViews、Supabaseサーバークライアント)
├─ server/moodSearch/       … 気分診断検索の外部API連携(Spoonacular・翻訳)、自分のレシピ取得
├─ proxy.ts                … Next.js 16のミドルウェア相当(認証チェック等)
├─ supabase/migrations/     … DBスキーマ・RLSのマイグレーションSQL
├─ tests/                   … Playwright E2Eテスト
├─ .github/workflows/       … CI(lint/typecheck/build/単体テスト/E2Eテスト)
├─ .claude/                … Claude Code の設定とスキル(quality-review)
└─ CLAUDE.md               … 開発ルール(Claude Code 向け)
```

## ドキュメント

| ファイル | 内容 |
|---|---|
| [docs/requirements.md](docs/requirements.md) | 要件定義書(背景・目的・スコープ・ペルソナ・非機能要件・制約・リスク・マイルストーン・変更履歴。各詳細ドキュメントへのハブ) |
| [docs/features.md](docs/features.md) | 機能要件(F-001〜F-010のユースケース: アクター・事前条件・基本フロー・事後条件) |
| [docs/screens.md](docs/screens.md) | 画面一覧(S-002〜S-006)・画面遷移図(Mermaid) |
| [docs/database.md](docs/database.md) | ER図・テーブル定義(auth.users / profiles / recipes / ingredients / steps / comments / favorites / likes / recipe_views) |
| [docs/tech-stack.md](docs/tech-stack.md) | 技術スタックのバージョン・選定理由・組み合わせの整合性チェック結果 |
| [docs/roadmap.md](docs/roadmap.md) | 本実装のフェーズ計画・テスト方針・API仕様書作成タイミング・性能テスト・CI方針 |
| [docs/api.md](docs/api.md) | APIエンドポイント一覧・契約(骨子、各フェーズで詳細を追記) |
| [docs/performance.md](docs/performance.md) | Phase 9で実施した性能確認・レシピ詳細ページ並列化・気分診断検索(Spoonacular API)の実応答時間計測結果 |
| [CLAUDE.md](CLAUDE.md) | 開発フロー・ポート規約などの開発ルール |

## 画面

| ID | 画面名 | 概要 |
|---|---|---|
| S-002 | レシピ詳細 | 材料・手順・画像・カロリー(常時表示)・評価・コメントを表示。本人のみ編集可、他ユーザーのレシピにはいいねを表示 |
| S-003 | レシピ投稿 | 新規投稿・編集・削除 |
| S-004 | マイページ | ログイン後の最初の画面。カレンダー(投稿日にマーク、閲覧済みで色変化)・レシピ検索・登録済み他ユーザー一覧・お気に入りへのリンク |
| S-005 | 気分診断検索 | チェック式質問(ダイエット選択時はカロリー上限値も入力可)→候補3件のタイトル表示→「他の候補」で次の3件→クリックで詳細。候補ごとの「決定」ボタンで、自分の過去レシピは編集画面へ、外部APIの候補はタイトル入力済みの投稿フォームへ遷移し、今日の投稿として扱える |
| S-006 | 他ユーザーのレシピカレンダー | 閲覧専用カレンダー。いいね可、編集・写真投稿は不可 |

画面遷移図は [docs/screens.md](docs/screens.md) を参照してください。

## データ設計

テーブルは `auth.users`(Supabase管理)/ `profiles` / `recipes` / `ingredients` / `steps` / `comments` / `favorites` / `likes` / `recipe_views` です。認証情報はSupabase Authに委ね、アプリ側では `profiles` でニックネーム等を管理します。詳細は [データベース設計](docs/database.md) を参照してください。

## セットアップ・起動

```powershell
npm install
Copy-Item .env.example .env.local   # SupabaseのURL/anonキー、Spoonacular APIキー等を設定
npm run dev                          # http://localhost:3000
```

### Supabaseマイグレーションの適用

`supabase/migrations/`配下のSQLを、SupabaseダッシュボードのSQL Editorで上から順に実行する(または[Supabase CLI](https://supabase.com/docs/guides/cli)の`supabase db push`でリンクして適用)。テーブル定義・RLSポリシーの詳細は[データベース設計](docs/database.md)を参照。

### 環境変数

| 環境変数 | 意味 |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | SupabaseプロジェクトのURL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Supabaseの公開(anon)キー |
| `SUPABASE_SERVICE_ROLE_KEY` | RLS検証スクリプト等、サーバー側の一時的な管理操作でのみ使用(クライアントへ露出禁止) |
| `SPOONACULAR_API_KEY` | [Spoonacular API](https://spoonacular.com/food-api)のAPIキー(気分診断検索の外部候補取得、サーバー側のみで使用) |
| `SPOONACULAR_API_BASE_URL` | 任意。省略時は`https://api.spoonacular.com` |
| `MYMEMORY_EMAIL` | 任意。[MyMemory Translation API](https://mymemory.translated.net/)の無料枠上限を上げるためのメールアドレス(候補タイトルの日本語翻訳に使用) |
| `MYMEMORY_API_BASE_URL` | 任意。省略時は`https://api.mymemory.translated.net` |
| `RAKUTEN_APP_ID` | 楽天レシピAPIのアプリID(現在は無効化中。長期障害のため未設定でよい。復旧後の二重化用に残置) |
| `RAKUTEN_RECIPE_API_BASE_URL` | 任意。楽天レシピAPIのベースURL上書き用(同上、現在は未使用) |

### 既定ポート

動作確認では、次の既定ポートを使います(ポートが競合したら、別ポートに逃げず、使っているプロセスを止めてから起動します。詳細は [CLAUDE.md](CLAUDE.md))。

| 対象 | ポート |
|---|---|
| フロントエンド/APIルート(Next.js) | 3000 |

## テスト・Lint

```
npm run lint        # ESLint
npm run typecheck    # tsc --noEmit
npm run build        # Next.js ビルド
npm run test         # Vitest(単体テスト)
npx playwright test  # E2Eテスト
```

品質レビューの観点は `.claude/skills/quality-review/SKILL.md`(Claude Code のスキル `quality-review`)にまとめています。

## 開発の進め方

1. 作業前に GitHub Issue を作成する(`gh issue create`)
2. `種別/issue番号-概要` の専用ブランチを作る(例: `feature/3-mood-search`)
3. main へ直接 push せず、PR(本文に `Closes #3` など)経由でマージする

詳細は [CLAUDE.md](CLAUDE.md) を参照してください。

## 今後の展望

気分診断検索(F-009)の外部レシピ候補は、現在はSpoonacular API(海外の一般的なレシピデータベース)を利用している。将来的には、著名な料理研究家やシェフが監修・公開しているレシピAPIとの連携も選択肢に加え、ユーザー一人ひとりの好みや興味関心に寄り添った、より専門性と信頼性のあるレシピ提案へと発展させていきたい。「前回登録した料理」を中心とした提案に加えて、プロの視点から新しい一品との出会いを届けられる仕組みを目指す。
