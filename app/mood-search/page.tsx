import { redirect } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/server/supabase";
import MoodSearchForm from "./_components/MoodSearchForm";

export default async function MoodSearchPage() {
  const supabase = await createClient();
  const { data: userData } = await supabase.auth.getUser();
  if (!userData.user) {
    redirect("/login");
  }

  return (
    <main>
      <h1>気分診断検索</h1>
      <MoodSearchForm />
      <p>
        <Link href="/">マイページへ戻る</Link>
      </p>
    </main>
  );
}
