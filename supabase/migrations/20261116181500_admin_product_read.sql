-- Let an administrator read every product row, including drafts.
-- This does not grant insert, update, or delete.
-- A user is an administrator only when app_metadata.role is "admin".
-- user_metadata is ignored because users can edit it themselves.
--
-- Before this policy matches anyone:
-- 1. Create the user in Supabase Auth.
-- 2. Set that user's app_metadata to {"role":"admin"}.
--
-- Public visitors still match only products_public_read (status = published).

create policy products_admin_read
on public.products
for select
to authenticated
using (
  (select auth.jwt() -> 'app_metadata' ->> 'role') = 'admin'
);
