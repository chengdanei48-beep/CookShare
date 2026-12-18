-- ニックネーム未指定時、メールアドレスの@前が50文字(profiles.nicknameの上限)を
-- 超えると新規登録全体が失敗する不具合の修正(Issue #63)。
-- raw_user_meta_data由来・メールアドレス由来のどちらも50文字に切り詰めてから保存する。
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, nickname)
  values (
    new.id,
    left(coalesce(new.raw_user_meta_data ->> 'nickname', split_part(new.email, '@', 1)), 50)
  );
  return new;
end;
$$;
