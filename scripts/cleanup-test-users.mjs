// E2Eテスト(tests/helpers/testUsers.tsのuniqueTestEmail())が作成するテストユーザーの一括掃除。
// テスト失敗・タイムアウト時は各specのafterEachによる後始末(deleteTestUserByEmail)が走らず、
// 開発用Supabaseプロジェクトにテストユーザーが蓄積することがあるため、保険として用意する。
//
// 対象はメールアドレスが"cookshare."で始まり"@example.com"で終わるユーザーのみ(uniqueTestEmailの生成形式と一致)。
// それ以外のユーザー(実アカウント)には一切触れない。
//
// ローカル実行: npm run test:e2e:cleanup (.env.localのSUPABASE_SERVICE_ROLE_KEYを使用)
// CI実行: .github/workflows/ci.ymlのe2eジョブ末尾でif: always()で実行する
import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

// service role keyが無い環境では何もしない(本番環境を誤って対象にしないための安全弁)
if (!url || !serviceKey) {
  console.log("NEXT_PUBLIC_SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEYが未設定のためスキップします");
  process.exit(0);
}

function isTestUserEmail(email) {
  return typeof email === "string" && email.startsWith("cookshare.") && email.endsWith("@example.com");
}

async function listAllUsers(admin) {
  let all = [];
  let page = 1;
  while (true) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 200 });
    if (error) {
      throw error;
    }
    all = all.concat(data.users);
    if (data.users.length < 200) {
      break;
    }
    page++;
  }
  return all;
}

const admin = createClient(url, serviceKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

const users = await listAllUsers(admin);
const targets = users.filter((u) => isTestUserEmail(u.email));

console.log(`${users.length}件中、テストユーザー${targets.length}件を削除します`);

let deleted = 0;
let failed = 0;
for (const user of targets) {
  const { error } = await admin.auth.admin.deleteUser(user.id);
  if (error) {
    failed++;
    console.error(`削除失敗: ${user.email} (${error.message})`);
  } else {
    deleted++;
  }
}

console.log(`完了: 削除${deleted}件 / 失敗${failed}件`);
if (failed > 0) {
  process.exit(1);
}
