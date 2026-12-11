-- service_role(管理者用キー)にも public スキーマのテーブル権限が
-- 付与されておらず、"permission denied for table ..." になっていた不備の修正。
-- 20261211031000 で authenticated には付与済みだったが、service_role には
-- 未付与だったため、RLSをバイパスする管理操作(RLS検証スクリプト・将来の
-- 管理用バッチ処理など)が失敗していた。
-- 参照: docs/database.md

grant usage on schema public to service_role;
grant select, insert, update, delete on all tables in schema public to service_role;
grant usage, select on all sequences in schema public to service_role;

alter default privileges in schema public
  grant select, insert, update, delete on tables to service_role;
alter default privileges in schema public
  grant usage, select on sequences to service_role;
