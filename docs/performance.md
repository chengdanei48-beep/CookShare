# CookShare 性能確認(Phase 9)

- 作成日: 2026-12-12
- 関連: [実装ロードマップ](roadmap.md)、[要件定義書](requirements.md)(非機能要件「性能: 特になし」)

[実装ロードマップ](roadmap.md)のPhase 9「性能テスト」に基づく、本番相当ビルド(`npm run build && npm run start`、既定ポート3000)に対する軽量な確認結果。家族・友人の少人数グループ利用規模のため、要件定義書の非機能要件では性能目標値を定めていない。ここでの計測は「明らかな遅延が無いか」の確認が目的。

## ページ表示性能(Chrome DevTools Performanceトレース、LCP/TTFB)

ログイン済み状態で実ページを計測(デスクトップ、スロットリングなし)。

| ページ | URL | LCP | TTFB | 備考 |
|---|---|---|---|---|
| マイページ(S-004) | `/` | 1,279ms | 230ms | カレンダー+検索フォームの初期表示 |
| レシピ詳細(S-002)・改善前 | `/recipes/:id` | 1,477ms | 1,432ms | `getRecipeDetail`内の逐次クエリ+ページ側の逐次`await`が原因(下記「対応した指摘」参照) |
| レシピ詳細(S-002)・改善後 | `/recipes/:id` | 891ms | 835ms | 同上の並列化後(約40%短縮) |
| 気分診断検索(S-005) | `/mood-search` | 454ms | 406ms | フォーム表示のみ(検索実行はクライアント側フェッチのため別計測) |

### 対応した指摘: レシピ詳細ページの逐次Supabase呼び出し

計測で判明した非効率を修正済み(このPhase 9のPRに含む)。

- `server/recipes/getDetail.ts`: `recipes`本体の取得を`ingredients`/`steps`/`comments`と逐次(本体→3並列)で行っていたのを、4クエリとも`Promise.all`で並列化
- `app/recipes/[id]/page.tsx`: `getRecipeDetail()`と`supabase.auth.getUser()`、および`recordRecipeView`/`isFavorite`/`getLikeInfo`をそれぞれ`Promise.all`で並列化(従来は全て逐次`await`)

## 簡易負荷テスト(autocannon、ローカルビルド・未認証経路)

```
npx autocannon -c 10 -d 10 http://localhost:3000/login
npx autocannon -c 10 -d 10 -m POST -H "Content-Type: application/json" -b '{}' http://localhost:3000/api/mood-search
```

| 対象 | 同時接続数 | 平均レイテンシ | 平均req/sec | 備考 |
|---|---|---|---|---|
| `/login`(静的ページ) | 10 | 7.81ms | 1,206.7 | 問題なし |
| `/api/mood-search`(未認証) | 10 | 5.16ms | 1,780.3 | 未ログインのため全件401(認証チェックのみの経路)。認証済み経路(自分のレシピ+Spoonacular API呼び出し)の応答時間は下記「気分診断検索の実応答時間」で計測済み |

`/api/recipes`等の他の「エンドポイント」はServer Actionsとして実装されており([API仕様書](api.md)参照)、HTTPエンドポイントとして直接autocannonで叩けないため、ページ単位のLighthouseトレースで代替確認した。

## 気分診断検索(`/api/mood-search`)の実応答時間(Spoonacular API呼び出しあり)

`SPOONACULAR_API_KEY`設定後、ログイン済み状態でブラウザから`fetch("/api/mood-search", ...)`を直接実行し、`performance.now()`で計測(本番相当ビルド、ローカル)。

| cuisine | mainIngredient | 応答時間 | 候補件数 | 備考 |
|---|---|---|---|---|
| 指定なし | 指定なし | 399ms | 0件 | Spoonacular呼び出しなし(早期リターン) |
| 中華 | 肉 | 1,622ms | 5件 | cuisine1件 |
| 和食 | 魚 | 2,444ms | 5件 | cuisine1件 |
| 洋食 | 魚 | 2,517ms | 5件 | cuisine5件(European/American/Thai/Vietnamese/Korean) |
| 洋食 | 肉 | 4,131ms / 4,480ms(2回計測) | 5件 | cuisine5件。候補タイトルの日本語翻訳(MyMemory、5件並列)を含む |

- 「洋食」はcuisineを5件(Asian系含む)指定する仕様([要件定義書](requirements.md)参照)のため、Spoonacular側の検索対象が広く、他のcuisineより応答時間が長くなる傾向がある。
- `server/moodSearch/spoonacular.ts`のSpoonacular呼び出し自体のタイムアウトは5秒(`AbortController`)だが、その後に行う候補タイトルの日本語翻訳(`translateToJapanese`、MyMemory API呼び出し、各5秒タイムアウトの`Promise.all`)が直列的に加算されるため、合計の応答時間は最大で10秒近くまで伸びる可能性がある。今回の計測(最大4.48秒)では明らかな遅延は見られなかったが、Spoonacular・MyMemoryのどちらかが遅い場合に合計時間が長くなる構造的な余地があることが分かった。現時点ではユーザー影響は確認されていないため修正は行わないが、体感の遅さが報告された場合はSpoonacular呼び出しと翻訳の合計タイムアウトを短く見直すことを検討する。

## インデックス確認

`supabase/migrations/20261210120000_init_schema.sql`に、絞り込みで多用する列へのインデックスが存在することを確認済み。

- `recipes_user_id_idx`(`recipes.user_id`)
- `recipes_posted_at_idx`(`recipes.posted_at`)
- `ingredients_recipe_id_idx`・`steps_recipe_id_idx`・`comments_recipe_id_idx`・`likes_recipe_id_idx`

## 未実施・追って行う項目

- Lighthouse CIのCIパイプラインへの組み込み: 認証が必要なページの自動監査にはテスト用ログインフローの用意が必要なため、今回は手動計測に留めた。継続的な計測が必要になった時点で別途Issue化する
