# CookShare 実装ロードマップ

- 作成日: 2026-12-10
- 版: 1.0
- 関連: [要件定義書](requirements.md)、[機能要件](features.md)、[画面設計](screens.md)、[データベース設計](database.md)、[技術スタック](tech-stack.md)

プロトタイプ(`mockup/`)での画面・操作確認を終え、Next.js + Supabaseでの本実装に進むためのフェーズ計画。CLAUDE.mdの開発フロー(Issue→専用ブランチ→PR)に従い、各フェーズを1つ以上のGitHub Issueに対応させて進める。`mockup/`はUIの参考にするが、コードは引き継がず書き直す。

## テスト方針(全フェーズ共通)

テストレベルごとに、ブラックボックス技法とホワイトボックス技法を組み合わせて設計する。

| レベル | 技法 | 対象 | 具体例 |
|---|---|---|---|
| 単体(Vitest) | **ホワイトボックス**: 分岐・条件網羅 | ロジック関数(カロリー絞り込み、候補のページング、カレンダーの月計算、文字数チェック等)を純粋関数として切り出してテスト | カロリー絞り込み: 上限値未満/上限値と同値(境界)/上限値+1を通して期待通り除外されるか |
| 単体(Vitest) | **ブラックボックス**: 同値分割・境界値分析 | 入力検証(文字数、ファイルサイズ、数値範囲) | コメント: 0文字/1文字/280文字/281文字。画像: 4.9MB/5.0MB/5.1MB |
| 結合(Vitest + Supabaseテスト用プロジェクトor ローカルスタック) | ブラックボックス中心 | API Route⇔Supabase(RLS含む)のやり取り | 本人以外が他ユーザーのレシピをUPDATEしようとして拒否されるか(RLS) |
| E2E(Playwright) | **ブラックボックス**: ユースケース単位+デシジョンテーブル | features.mdの基本/代替フローそのまま | 気分診断検索で「ダイエット」チェックON×カロリー値あり/なし、「前回登録した料理」チェックON/OFFの組み合わせ |
| 性能 | 負荷・応答時間 | 下記「性能テスト」参照 | - |

各フェーズでは**テストを先に書いて(失敗を確認してから)実装する**(TDDのRed→Green→Refactor)。ロジック関数(フィルタ・検証・集計)は必ずテストファーストで作る。

## API仕様書の作成タイミング

- `docs/api.md`を新設し、Next.js API Routes(例: `POST /api/recipes`, `GET /api/recipes/:id`, `POST /api/comments`, `POST /api/mood-search` 等)をエンドポイント・メソッド・リクエスト/レスポンス形式・エラーケースの表形式でまとめる。
- Phase 1終了時: features.md/screens.mdから判明している範囲でAPIエンドポイントの一覧と概要だけ先に書く(骨子)。
- 各フェーズ(Phase 3以降)でそのフェーズのエンドポイントを実装する**前に**、該当箇所の詳細をapi.mdに書き、それに対するテストケースを作ってから実装する(API-first)。
- 楽天レシピAPI呼び出し部分(Phase 8)も、自前のサーバーAPI(`/api/mood-search`)の入出力としてapi.mdに記載する(外部APIの生レスポンスはサーバー内に隠蔽)。

## 性能テスト

- **各フェーズ内の軽量確認**: カレンダー表示(Phase 4、件数が多い月)、気分診断検索(Phase 8、外部API呼び出しの応答時間・タイムアウト処理)は実装直後に軽く確認する。
- **Phase 9での通し確認**: Lighthouse CIでページ表示性能(マイページ・レシピ詳細・気分診断検索)、`autocannon`/`k6`で`/api/mood-search`・`/api/recipes`の応答時間・簡易負荷、`recipes.user_id`・`recipes.posted_at`等のインデックス確認。結果は[性能確認](performance.md)参照。

## CI(Playwright E2Eの自動実行)

- Phase 0で`.github/workflows/ci.yml`を作成し、PR作成時に`npm run lint`/`npm run typecheck`/`npm run build`/`npm run test`(Vitest)を自動実行する。
- Playwright E2Eはテスト用Supabaseプロジェクト(またはローカルスタック)に対してCIジョブで`npx playwright test`を自動実行する(環境変数はGitHub Secretsに登録)。
- Phase 9で、PR上でlint/typecheck/build/単体テスト/Playwright E2Eが全て自動実行され緑になることを確認する。
- E2Eが作成するテストユーザー(`tests/helpers/testUsers.ts`の`uniqueTestEmail()`、`cookshare.*@example.com`形式)は各テストの`afterEach`で削除するが、テスト失敗時はこの後始末が走らないことがある。保険として、CIのe2eジョブ末尾で`scripts/cleanup-test-users.mjs`を`if: always()`で実行し、残存テストユーザーを一括掃除する(ローカルでは`npm run test:e2e:cleanup`で同様に掃除できる)。

## フェーズ一覧

### Phase 0: 開発環境セットアップ + CI
- Next.js(App Router, TypeScript)作成、`engines.node >= 22`
- ESLint・Vitest・React Testing Library・Playwright導入
- Supabaseプロジェクト作成、`.env.local`/`.env.example`、楽天レシピAPIの最新仕様を再確認
- `.github/workflows/ci.yml`を作成し、lint/typecheck/build/単体テストをPR時に自動実行。Playwright用ジョブも用意(実体のあるテストはPhase1以降に追加)
- 空のアプリがポート3000で起動し、CIが緑になることを確認

### Phase 1: DBスキーマ・RLS + API仕様書の骨子
- `database.md`どおりに全テーブルをマイグレーションとして作成、RLSポリシー方針どおりに設定
- Supabase Auth有効化、`profiles`自動作成の仕組み
- `docs/api.md`を新設し、全エンドポイントの一覧(骨子)を記載
- RLSの単体/結合テスト(ホワイトボックス: 各ポリシーのALLOW/DENYの分岐を網羅)

### Phase 2: 認証(F-001)
- テストケース(同値分割): 新規登録成功/メール重複/パスワード不正形式、ログイン成功/失敗
- ログイン・新規登録画面、セッション管理(Supabase任せ)
- 新規登録時は`supabase.auth.signUp()`の`options.data.nickname`にニックネーム入力値を渡す(`handle_new_user`トリガーがこれを`profiles.nickname`に反映。未指定時はメールアドレスの`@`前がフォールバックとして使われる)
- `docs/api.md`に認証関連の仕様を追記

### Phase 3: レシピ投稿(F-002, S-003)
- `docs/api.md`に`/api/recipes`(POST/PUT/DELETE)を先に定義→結合テストのケースを書く→実装(TDD)
- 境界値テスト: 画像サイズ(4.9MB/5.0MB/5.1MB)、タイトル文字数上限
- デシジョンテーブル: 投稿者本人か否か×操作(編集/削除)の許可マトリクス
- 画像はSupabase Storageへアップロード

### Phase 4: マイページ・カレンダー・レシピ詳細(F-003, S-004, S-002)
- `docs/api.md`に`/api/recipes`(GET一覧・カレンダー用)、`/api/recipe-views`を追記
- ホワイトボックス: カレンダーの月計算ロジック(年跨ぎ、閏年)を分岐網羅
- マイページ(当月カレンダー・◀▶)、マーククリック→レシピ一覧→S-002、閲覧済み記録(`recipe_views`)
- 実装直後に軽い性能確認(件数が多い月の表示速度)

### Phase 5: 検索・お気に入り(F-004, F-005)
- `docs/api.md`に`/api/recipes/search`、`/api/favorites`を追記
- 同値分割: 検索キーワードがヒットする/しない/部分一致
- マイページでのキーワード・材料検索、お気に入り登録・解除・一覧

### Phase 6: コメント・評価(F-006)
- `docs/api.md`に`/api/comments`を追記
- 境界値テスト: コメント0/1/280/281文字、評価0/1/5/6(範囲外)
- 星1〜5評価+コメント投稿(本人・他ユーザーどちらも可)

### Phase 7: 他ユーザー閲覧・いいね(S-006, F-010)
- `docs/api.md`に`/api/likes`を追記
- デシジョンテーブル: 自分のレシピか他人のレシピか×いいね済みか否か→ボタン表示/非表示、トグルの動作
- S-006(閲覧専用カレンダー)、いいねボタン・件数表示

### Phase 8: 気分診断検索(F-009, S-005)
- `docs/api.md`に`/api/mood-search`(サーバー経由で楽天レシピAPIを呼ぶ)を追記
- デシジョンテーブル: チェック組み合わせ×結果件数(0件/1〜3件/4件以上でページングあり)
- 境界値: カロリー上限値ちょうど/上限値+1
- 候補3件+「他の候補」ボタン、外部API呼び出しは実装直後に応答時間を軽く確認(タイムアウト設定含む)
- 実装は完了。当初は外部API連携(手順5)に楽天レシピAPIを使う想定だったが、楽天ウェブサービスの長期障害で`RAKUTEN_APP_ID`を取得できなかったため、2026-12-18にSpoonacular APIへ切り替えて実装済み([要件定義書](requirements.md)11章リスク#5、[機能要件](features.md#f-009-気分診断型レシピ検索should)参照)。楽天連携コードは削除せず無効化のまま残置

### Phase 9: 品質固め・性能テスト・デプロイ
- Playwright E2Eで主要ユースケースを通し、CI上で自動実行されることを確認
- Lighthouse CI・`autocannon`/`k6`での性能確認
- `docs/api.md`の最終レビュー(実装との差異がないか)
- `quality-review`スキルで全体を点検
- Vercel+Supabase(本番)へデプロイ、既定ポート・環境変数を確認

### Phase 10: UIスタイリング(mockup見た目の反映)完了
- Phase 0〜9は機能実装(TDD・API仕様優先)を優先し、`app/`配下のページは見た目を作り込んでいなかった(Next.jsデフォルトテンプレートのまま)。本番公開前に、`mockup/`(`mockup/css/style.css`)を見た目の参考にして各画面にスタイルを適用した
- `mockup/`のコードは直接引き継がず(CLAUDE.md方針)、配色・レイアウトの考え方を参考にしつつ、Next.jsのコンポーネント構成に合わせて書き直した
- ページ数が多いため機能単位でIssue・PRを分割した: ①共通レイアウト・認証画面(ログイン/新規登録、#37・PR #38) ②マイページ・カレンダー・レシピ詳細(#39・PR #40) ③レシピ投稿・編集フォーム(#41・PR #42) ④気分診断検索・お気に入り・他ユーザーカレンダー(#43・PR #44)
- 見た目の変更のみでロジック・権限判定は変えておらず、既存のVitest・Playwright E2Eは変更なしで全て通ることを各PRで確認済み

## 進め方の原則
- Phase 0・1は必ず先行させる。各フェーズは「API仕様を書く→テストを書く(失敗を確認)→実装する→テストが通ることを確認」の順で進める。
- 1フェーズが大きい場合は機能単位でIssueを分割してよいが、Issue→専用ブランチ→PRのフローは必ず踏む。
- 各PRはCIが全て緑になってからマージする。

## 関連ドキュメント

- [要件定義書](requirements.md)
- [機能要件(ユースケース)](features.md)
- [画面設計](screens.md)
- [データベース設計](database.md)
- [技術スタック](tech-stack.md)
