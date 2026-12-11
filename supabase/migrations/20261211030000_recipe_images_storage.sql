-- CookShare レシピ画像用Storageバケット
-- 参照: docs/database.md (Storageポリシー方針)

insert into storage.buckets (id, name, public, file_size_limit)
values ('recipe-images', 'recipe-images', false, 5242880)
on conflict (id) do update set file_size_limit = 5242880;

create policy "recipe_images_select_all" on storage.objects
  for select to authenticated
  using (bucket_id = 'recipe-images');

create policy "recipe_images_insert_own" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'recipe-images' and (storage.foldername(name))[1] = auth.uid()::text);

create policy "recipe_images_update_own" on storage.objects
  for update to authenticated
  using (bucket_id = 'recipe-images' and (storage.foldername(name))[1] = auth.uid()::text);

create policy "recipe_images_delete_own" on storage.objects
  for delete to authenticated
  using (bucket_id = 'recipe-images' and (storage.foldername(name))[1] = auth.uid()::text);
