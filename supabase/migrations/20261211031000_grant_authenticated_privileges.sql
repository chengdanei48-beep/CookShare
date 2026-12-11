-- Phase1のRLSポリシーだけではテーブル操作が拒否される不備の修正
-- (RLSはpublic.*テーブルへのGRANTとは別物で、authenticatedロールへの
--  テーブルレベル権限付与が漏れていたため "permission denied" になっていた)
-- 参照: docs/database.md

grant usage on schema public to authenticated;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant usage, select on all sequences in schema public to authenticated;

-- 今後追加されるテーブルにも同じ権限を自動付与する
alter default privileges in schema public
  grant select, insert, update, delete on tables to authenticated;
alter default privileges in schema public
  grant usage, select on sequences to authenticated;
