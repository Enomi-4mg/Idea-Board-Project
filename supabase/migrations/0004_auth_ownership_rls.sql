-- Adds private-app ownership to the earlier prototype schema.
-- Existing rows intentionally start with nullable user_id so operators can
-- backfill only after identifying the correct Supabase Auth user.

create or replace function public.current_app_user_id()
returns uuid
language sql
stable
as $$
  select auth.uid()
$$;

create or replace function public.is_owned_by_current_user(owner_id uuid)
returns boolean
language sql
stable
as $$
  select owner_id = public.current_app_user_id()
$$;

alter table items
  add column if not exists user_id uuid references auth.users(id) on delete cascade;

alter table tags
  add column if not exists user_id uuid references auth.users(id) on delete cascade;

alter table item_tags
  add column if not exists user_id uuid references auth.users(id) on delete cascade;

comment on column items.user_id is
  'Owner auth.users.id. Existing prototype rows are intentionally left null until explicitly backfilled for the correct user.';

comment on column tags.user_id is
  'Owner auth.users.id. Existing prototype rows are intentionally left null until explicitly backfilled for the correct user.';

comment on column item_tags.user_id is
  'Owner auth.users.id. Existing prototype rows are intentionally left null until explicitly backfilled for the correct user.';

-- Backfill existing prototype data only after identifying the correct owner:
-- update items set user_id = '<auth.users.id>' where user_id is null;
-- update tags set user_id = '<auth.users.id>' where user_id is null;
-- update item_tags set user_id = '<auth.users.id>' where user_id is null;
-- After verifying no null owner rows remain, you can enforce not null:
-- alter table items alter column user_id set not null;
-- alter table tags alter column user_id set not null;
-- alter table item_tags alter column user_id set not null;

drop index if exists items_status_created_at_idx;
create index if not exists items_user_status_created_at_idx
  on items(user_id, status, created_at desc);

create index if not exists items_user_type_created_at_idx
  on items(user_id, type, created_at desc);

do $$
begin
  if exists (
    select 1
    from pg_constraint
    where conname = 'tags_name_key'
      and conrelid = 'tags'::regclass
  ) then
    alter table tags drop constraint tags_name_key;
  end if;
end;
$$;

create unique index if not exists tags_user_id_name_key
  on tags(user_id, name)
  where user_id is not null;

create index if not exists item_tags_user_id_idx on item_tags(user_id);
create index if not exists item_tags_user_tag_id_idx on item_tags(user_id, tag_id);

alter table items enable row level security;
alter table tags enable row level security;
alter table item_tags enable row level security;

drop policy if exists "prototype anon select items" on items;
drop policy if exists "prototype anon insert items" on items;
drop policy if exists "prototype anon update items" on items;
drop policy if exists "prototype anon delete items" on items;
drop policy if exists "owner select items" on items;
drop policy if exists "owner insert items" on items;
drop policy if exists "owner update items" on items;
drop policy if exists "owner delete items" on items;

create policy "owner select items"
on items for select
to authenticated
using (public.is_owned_by_current_user(user_id));

create policy "owner insert items"
on items for insert
to authenticated
with check (public.is_owned_by_current_user(user_id));

create policy "owner update items"
on items for update
to authenticated
using (public.is_owned_by_current_user(user_id))
with check (public.is_owned_by_current_user(user_id));

create policy "owner delete items"
on items for delete
to authenticated
using (public.is_owned_by_current_user(user_id));

drop policy if exists "prototype anon select tags" on tags;
drop policy if exists "prototype anon insert tags" on tags;
drop policy if exists "prototype anon update tags" on tags;
drop policy if exists "prototype anon delete tags" on tags;
drop policy if exists "owner select tags" on tags;
drop policy if exists "owner insert tags" on tags;
drop policy if exists "owner update tags" on tags;
drop policy if exists "owner delete tags" on tags;

create policy "owner select tags"
on tags for select
to authenticated
using (public.is_owned_by_current_user(user_id));

create policy "owner insert tags"
on tags for insert
to authenticated
with check (public.is_owned_by_current_user(user_id));

create policy "owner update tags"
on tags for update
to authenticated
using (public.is_owned_by_current_user(user_id))
with check (public.is_owned_by_current_user(user_id));

create policy "owner delete tags"
on tags for delete
to authenticated
using (public.is_owned_by_current_user(user_id));

drop policy if exists "prototype anon select item_tags" on item_tags;
drop policy if exists "prototype anon insert item_tags" on item_tags;
drop policy if exists "prototype anon update item_tags" on item_tags;
drop policy if exists "prototype anon delete item_tags" on item_tags;
drop policy if exists "owner select item_tags" on item_tags;
drop policy if exists "owner insert item_tags" on item_tags;
drop policy if exists "owner update item_tags" on item_tags;
drop policy if exists "owner delete item_tags" on item_tags;

create policy "owner select item_tags"
on item_tags for select
to authenticated
using (public.is_owned_by_current_user(user_id));

create policy "owner insert item_tags"
on item_tags for insert
to authenticated
with check (
  public.is_owned_by_current_user(user_id)
  and exists (
    select 1 from items
    where items.id = item_tags.item_id
      and public.is_owned_by_current_user(items.user_id)
  )
  and exists (
    select 1 from tags
    where tags.id = item_tags.tag_id
      and public.is_owned_by_current_user(tags.user_id)
  )
);

create policy "owner update item_tags"
on item_tags for update
to authenticated
using (public.is_owned_by_current_user(user_id))
with check (
  public.is_owned_by_current_user(user_id)
  and exists (
    select 1 from items
    where items.id = item_tags.item_id
      and public.is_owned_by_current_user(items.user_id)
  )
  and exists (
    select 1 from tags
    where tags.id = item_tags.tag_id
      and public.is_owned_by_current_user(tags.user_id)
  )
);

create policy "owner delete item_tags"
on item_tags for delete
to authenticated
using (public.is_owned_by_current_user(user_id));
