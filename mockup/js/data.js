/*
 * シードデータ(docs/database.md のテーブル構造をJSオブジェクトで模倣)。
 * DB・サーバーは使わず、store.js が初回アクセス時に localStorage へコピーする。
 */
const SEED_DATA = {
  // シードデータを変更したらこの値も上げる(store.js がlocalStorageの中身を作り直す基準になる)
  version: "1.1",

  users: [
    { id: "user-1", nickname: "自分(山田)" },
    { id: "user-2", nickname: "佐藤さん" },
    { id: "user-3", nickname: "鈴木さん" }
  ],

  recipes: [
    {
      id: "r1",
      userId: "user-1",
      title: "豚の生姜焼き",
      postedAt: "2026-12-02",
      cookingTime: 20,
      calorie: 450,
      emoji: "🍖",
      reason: "疲れた日にすぐ作れるので",
      ingredients: [
        { name: "豚肉", amount: "200g" },
        { name: "生姜", amount: "1片" },
        { name: "醤油", amount: "大さじ2" },
        { name: "みりん", amount: "大さじ2" }
      ],
      steps: [
        "豚肉に生姜・醤油・みりんで下味をつける",
        "フライパンで両面を焼く",
        "器に盛り付ける"
      ],
      tags: ["和食", "肉", "こってり系"]
    },
    {
      id: "r2",
      userId: "user-1",
      title: "きのこの味噌汁",
      postedAt: "2026-12-07",
      cookingTime: 15,
      calorie: 80,
      emoji: "🍲",
      reason: "野菜不足を解消したかったので",
      ingredients: [
        { name: "しめじ", amount: "1パック" },
        { name: "味噌", amount: "大さじ2" },
        { name: "だし汁", amount: "400ml" }
      ],
      steps: ["だし汁を温める", "きのこを入れて煮る", "味噌を溶く"],
      tags: ["和食", "ダイエット"]
    },
    {
      id: "r3",
      userId: "user-1",
      title: "鮭の塩焼き",
      postedAt: "2026-12-07",
      cookingTime: 15,
      calorie: 220,
      emoji: "🐟",
      reason: "同じ日にもう一品作ったので",
      ingredients: [
        { name: "鮭", amount: "1切れ" },
        { name: "塩", amount: "少々" }
      ],
      steps: ["鮭に塩を振る", "グリルで焼く"],
      tags: ["和食", "魚"]
    },
    {
      id: "r4",
      userId: "user-1",
      title: "カレーライス",
      postedAt: "2026-11-20",
      cookingTime: 40,
      calorie: 650,
      emoji: "🍛",
      reason: "みんなが好きなので作り置き",
      ingredients: [
        { name: "豚肉", amount: "300g" },
        { name: "カレールー", amount: "1/2箱" },
        { name: "にんじん・じゃがいも・玉ねぎ", amount: "適量" }
      ],
      steps: ["野菜と肉を炒める", "水を加えて煮込む", "ルーを溶かす"],
      tags: ["洋食", "肉", "こってり系"]
    },
    {
      id: "r5",
      userId: "user-2",
      title: "麻婆豆腐",
      postedAt: "2026-12-03",
      cookingTime: 25,
      calorie: 480,
      emoji: "🌶️",
      reason: "辛いものが食べたい気分だったので",
      ingredients: [
        { name: "豆腐", amount: "1丁" },
        { name: "挽肉", amount: "100g" },
        { name: "豆板醤", amount: "小さじ1" }
      ],
      steps: ["豆腐を下茹でする", "挽肉と調味料を炒める", "豆腐を加えて煮る"],
      tags: ["中華", "肉", "こってり系"]
    },
    {
      id: "r6",
      userId: "user-2",
      title: "ナポリタン",
      postedAt: "2026-12-09",
      cookingTime: 20,
      calorie: 550,
      emoji: "🍝",
      reason: "懐かしい味が食べたくて",
      ingredients: [
        { name: "パスタ", amount: "100g" },
        { name: "ケチャップ", amount: "大さじ3" },
        { name: "ウインナー", amount: "3本" }
      ],
      steps: ["パスタを茹でる", "ウインナーと野菜を炒める", "ケチャップで味付けして絡める"],
      tags: ["洋食", "こってり系"]
    },
    {
      id: "r7",
      userId: "user-3",
      title: "餃子",
      postedAt: "2026-12-05",
      cookingTime: 30,
      calorie: 500,
      emoji: "🥟",
      reason: "モリモリ食べたい日だったので",
      ingredients: [
        { name: "餃子の皮", amount: "20枚" },
        { name: "挽肉", amount: "150g" },
        { name: "キャベツ", amount: "1/4個" }
      ],
      steps: ["具材を混ぜる", "皮で包む", "焼いて蒸し焼きにする"],
      tags: ["中華", "肉", "モリモリ"]
    },
    {
      id: "r8",
      userId: "user-3",
      title: "親子丼",
      postedAt: "2026-12-04",
      cookingTime: 20,
      calorie: 600,
      emoji: "🍚",
      reason: "食欲が出ない日でもさらっと食べられるので",
      ingredients: [
        { name: "鶏肉", amount: "150g" },
        { name: "卵", amount: "2個" },
        { name: "ご飯", amount: "1杯" }
      ],
      steps: ["鶏肉を煮る", "卵でとじる", "ご飯にのせる"],
      tags: ["和食", "肉", "食欲が出ない"]
    }
  ],

  comments: [
    {
      id: "c1",
      recipeId: "r1",
      userId: "user-2",
      content: "生姜焼き美味しそう!今度作ってみます。",
      rating: 5,
      createdAt: "2026-12-02T20:00:00"
    },
    {
      id: "c2",
      recipeId: "r5",
      userId: "user-1",
      content: "辛さがちょうどよさそう!",
      rating: 4,
      createdAt: "2026-12-03T21:00:00"
    }
  ],

  favorites: [{ userId: "user-1", recipeId: "r5" }],

  likes: [{ userId: "user-1", recipeId: "r7" }],

  views: [{ userId: "user-1", recipeId: "r1", viewedAt: "2026-12-02T21:00:00" }],

  /* 気分診断検索(F-009)で「外部レシピAPI(楽天レシピAPI)」の結果を模したダミー候補 */
  externalCandidates: [
    {
      title: "(外部)豆乳キムチ鍋",
      tags: ["ダイエット", "こってり系"],
      calorie: 350,
      ingredients: [
        { name: "豆乳", amount: "400ml" },
        { name: "キムチ", amount: "150g" },
        { name: "豚肉", amount: "150g" }
      ],
      steps: ["鍋に豆乳とだしを入れて温める", "キムチと豚肉を加えて煮る"]
    },
    {
      title: "(外部)野菜たっぷり中華丼",
      tags: ["中華", "ダイエット"],
      calorie: 520,
      ingredients: [
        { name: "白菜", amount: "1/4個" },
        { name: "豚肉", amount: "100g" },
        { name: "片栗粉", amount: "適量" }
      ],
      steps: ["野菜と肉を炒める", "スープを加えてとろみをつける", "ご飯にかける"]
    },
    {
      title: "(外部)さっぱり梅おろしうどん",
      tags: ["和食", "食欲が出ない"],
      calorie: 380,
      ingredients: [
        { name: "うどん", amount: "1玉" },
        { name: "大根おろし", amount: "適量" },
        { name: "梅干し", amount: "1個" }
      ],
      steps: ["うどんを茹でる", "大根おろしと梅干しをのせる", "めんつゆをかける"]
    },
    {
      title: "(外部)こってり味噌ラーメン",
      tags: ["中華", "こってり系", "モリモリ"],
      calorie: 750,
      ingredients: [
        { name: "中華麺", amount: "1玉" },
        { name: "味噌", amount: "大さじ2" },
        { name: "チャーシュー", amount: "2枚" }
      ],
      steps: ["スープを作る", "麺を茹でる", "具材をのせる"]
    },
    {
      title: "(外部)鶏むね肉のサラダチキン",
      tags: ["ダイエット", "肉", "食欲が出ない"],
      calorie: 180,
      ingredients: [
        { name: "鶏むね肉", amount: "1枚" },
        { name: "塩", amount: "少々" },
        { name: "レモン", amount: "少々" }
      ],
      steps: ["鶏むね肉に塩をすり込む", "低温でじっくり茹でる", "冷やしてスライスする"]
    }
  ]
};
