-- CookShare 初期スキーマ
-- 参照: docs/database.md (ER図・テーブル定義・RLSポリシー方針)

-- =========================================
-- profiles
-- =========================================
create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  nickname varchar(50) not null,
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

create policy "profiles_select_all" on public.profiles
  for select to authenticated using (true);

create policy "profiles_insert_own" on public.profiles
  for insert to authenticated with check (id = auth.uid());

create policy "profiles_update_own" on public.profiles
  for update to authenticated using (id = auth.uid());

create policy "profiles_delete_own" on public.profiles
  for delete to authenticated using (id = auth.uid());

-- 新規登録時にprofilesを自動作成するトリガー(docs/database.md 7章の前提)
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, nickname)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'nickname', split_part(new.email, '@', 1)));
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- =========================================
-- recipes
-- =========================================
create table if not exists public.recipes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  title varchar(100) not null,
  posted_at date not null default now(),
  cooking_time int,
  calorie int,
  image_url varchar,
  reason text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists recipes_user_id_idx on public.recipes (user_id);
create index if not exists recipes_posted_at_idx on public.recipes (posted_at);

alter table public.recipes enable row level security;

create policy "recipes_select_all" on public.recipes
  for select to authenticated using (true);

create policy "recipes_insert_own" on public.recipes
  for insert to authenticated with check (user_id = auth.uid());

create policy "recipes_update_own" on public.recipes
  for update to authenticated using (user_id = auth.uid());

create policy "recipes_delete_own" on public.recipes
  for delete to authenticated using (user_id = auth.uid());

-- =========================================
-- ingredients
-- =========================================
create table if not exists public.ingredients (
  id uuid primary key default gen_random_uuid(),
  recipe_id uuid not null references public.recipes (id) on delete cascade,
  name varchar(100) not null,
  amount varchar(50),
  sort_order int not null default 0
);

create index if not exists ingredients_recipe_id_idx on public.ingredients (recipe_id);

alter table public.ingredients enable row level security;

create policy "ingredients_select_all" on public.ingredients
  for select to authenticated using (true);

create policy "ingredients_write_owner" on public.ingredients
  for all to authenticated
  using (
    exists (select 1 from public.recipes r where r.id = recipe_id and r.user_id = auth.uid())
  )
  with check (
    exists (select 1 from public.recipes r where r.id = recipe_id and r.user_id = auth.uid())
  );

-- =========================================
-- steps
-- =========================================
create table if not exists public.steps (
  id uuid primary key default gen_random_uuid(),
  recipe_id uuid not null references public.recipes (id) on delete cascade,
  step_number int not null,
  content text not null
);

create index if not exists steps_recipe_id_idx on public.steps (recipe_id);

alter table public.steps enable row level security;

create policy "steps_select_all" on public.steps
  for select to authenticated using (true);

create policy "steps_write_owner" on public.steps
  for all to authenticated
  using (
    exists (select 1 from public.recipes r where r.id = recipe_id and r.user_id = auth.uid())
  )
  with check (
    exists (select 1 from public.recipes r where r.id = recipe_id and r.user_id = auth.uid())
  );

-- =========================================
-- comments
-- =========================================
create table if not exists public.comments (
  id uuid primary key default gen_random_uuid(),
  recipe_id uuid not null references public.recipes (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  content text check (char_length(content) <= 280),
  rating int not null check (rating between 1 and 5),
  created_at timestamptz not null default now()
);

create index if not exists comments_recipe_id_idx on public.comments (recipe_id);

alter table public.comments enable row level security;

create policy "comments_select_all" on public.comments
  for select to authenticated using (true);

create policy "comments_insert_all" on public.comments
  for insert to authenticated with check (user_id = auth.uid());

create policy "comments_update_own" on public.comments
  for update to authenticated using (user_id = auth.uid());

create policy "comments_delete_own" on public.comments
  for delete to authenticated using (user_id = auth.uid());

-- =========================================
-- favorites(非公開: 本人のみ)
-- =========================================
create table if not exists public.favorites (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  recipe_id uuid not null references public.recipes (id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (user_id, recipe_id)
);

alter table public.favorites enable row level security;

create policy "favorites_all_own" on public.favorites
  for all to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

-- =========================================
-- likes(公開: 件数表示用にSELECTは全員、書き込みは本人のみ)
-- =========================================
create table if not exists public.likes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  recipe_id uuid not null references public.recipes (id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (user_id, recipe_id)
);

create index if not exists likes_recipe_id_idx on public.likes (recipe_id);

alter table public.likes enable row level security;

create policy "likes_select_all" on public.likes
  for select to authenticated using (true);

create policy "likes_insert_own" on public.likes
  for insert to authenticated with check (user_id = auth.uid());

create policy "likes_delete_own" on public.likes
  for delete to authenticated using (user_id = auth.uid());

-- =========================================
-- recipe_views(非公開: 本人のみ。再閲覧時はUPSERTでviewed_atを更新)
-- =========================================
create table if not exists public.recipe_views (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  recipe_id uuid not null references public.recipes (id) on delete cascade,
  viewed_at timestamptz not null default now(),
  unique (user_id, recipe_id)
);

alter table public.recipe_views enable row level security;

create policy "recipe_views_all_own" on public.recipe_views
  for all to authenticated
  using (user_id = auth.uid())
  with check (user_id = auth.uid());
