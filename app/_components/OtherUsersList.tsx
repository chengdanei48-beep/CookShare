import Link from "next/link";
import type { OtherUser } from "@/server/profiles/listOthers";

export default function OtherUsersList({ users }: { users: OtherUser[] }) {
  return (
    <section>
      <h2>登録済み他ユーザー名一覧</h2>
      {users.length === 0 ? (
        <p>他のユーザーはまだいません</p>
      ) : (
        <ul className="user-list">
          {users.map((otherUser) => (
            <li key={otherUser.id}>
              <Link href={`/users/${otherUser.id}`} className="user-chip">
                {otherUser.nickname}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
