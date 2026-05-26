-- Historical prototype migration.
-- These permissive anon policies are removed and replaced by owner-only
-- authenticated policies in 0004_auth_ownership_rls.sql.

alter table items enable row level security;
alter table tags enable row level security;
alter table item_tags enable row level security;

drop policy if exists "prototype anon select items" on items;
drop policy if exists "prototype anon insert items" on items;
drop policy if exists "prototype anon update items" on items;
drop policy if exists "prototype anon delete items" on items;

create policy "prototype anon select items"
on items for select
to anon
using (true);

create policy "prototype anon insert items"
on items for insert
to anon
with check (true);

create policy "prototype anon update items"
on items for update
to anon
using (true)
with check (true);

create policy "prototype anon delete items"
on items for delete
to anon
using (true);

drop policy if exists "prototype anon select tags" on tags;
drop policy if exists "prototype anon insert tags" on tags;
drop policy if exists "prototype anon update tags" on tags;
drop policy if exists "prototype anon delete tags" on tags;

create policy "prototype anon select tags"
on tags for select
to anon
using (true);

create policy "prototype anon insert tags"
on tags for insert
to anon
with check (true);

create policy "prototype anon update tags"
on tags for update
to anon
using (true)
with check (true);

create policy "prototype anon delete tags"
on tags for delete
to anon
using (true);

drop policy if exists "prototype anon select item_tags" on item_tags;
drop policy if exists "prototype anon insert item_tags" on item_tags;
drop policy if exists "prototype anon update item_tags" on item_tags;
drop policy if exists "prototype anon delete item_tags" on item_tags;

create policy "prototype anon select item_tags"
on item_tags for select
to anon
using (true);

create policy "prototype anon insert item_tags"
on item_tags for insert
to anon
with check (true);

create policy "prototype anon update item_tags"
on item_tags for update
to anon
using (true)
with check (true);

create policy "prototype anon delete item_tags"
on item_tags for delete
to anon
using (true);
