-- Production ownership hardening.
--
-- Prototype data must be backfilled to the correct Supabase Auth user before
-- this migration is run. This migration intentionally does not guess or
-- silently backfill user_id values.
--
-- Suggested preflight check:
-- select 'items' as table_name, count(*) from items where user_id is null
-- union all select 'tags', count(*) from tags where user_id is null
-- union all select 'item_tags', count(*) from item_tags where user_id is null
-- union all select 'projects', count(*) from projects where user_id is null
-- union all select 'item_projects', count(*) from item_projects where user_id is null;

do $$
begin
  if exists (select 1 from items where user_id is null) then
    raise exception 'Cannot harden ownership: items.user_id contains NULL. Backfill prototype data before running this migration.';
  end if;

  if exists (select 1 from tags where user_id is null) then
    raise exception 'Cannot harden ownership: tags.user_id contains NULL. Backfill prototype data before running this migration.';
  end if;

  if exists (select 1 from item_tags where user_id is null) then
    raise exception 'Cannot harden ownership: item_tags.user_id contains NULL. Backfill prototype data before running this migration.';
  end if;

  if exists (select 1 from projects where user_id is null) then
    raise exception 'Cannot harden ownership: projects.user_id contains NULL. Backfill prototype data before running this migration.';
  end if;

  if exists (select 1 from item_projects where user_id is null) then
    raise exception 'Cannot harden ownership: item_projects.user_id contains NULL. Backfill prototype data before running this migration.';
  end if;
end;
$$;

alter table items alter column user_id set not null;
alter table tags alter column user_id set not null;
alter table item_tags alter column user_id set not null;
alter table projects alter column user_id set not null;
alter table item_projects alter column user_id set not null;

alter table items enable row level security;
alter table tags enable row level security;
alter table item_tags enable row level security;
alter table projects enable row level security;
alter table item_projects enable row level security;

-- Remove any remaining write-capable anon policies from the app tables,
-- including policies with custom names.
do $$
declare
  policy_record record;
begin
  for policy_record in
    select
      namespace.nspname as schema_name,
      relation.relname as table_name,
      policy.polname as policy_name
    from pg_policy policy
    join pg_class relation on relation.oid = policy.polrelid
    join pg_namespace namespace on namespace.oid = relation.relnamespace
    where namespace.nspname = 'public'
      and relation.relname in ('items', 'tags', 'item_tags', 'projects', 'item_projects')
      and policy.polcmd in ('a', 'w', 'd', '*')
      and exists (
        select 1
        from unnest(policy.polroles) as policy_role(role_oid)
        where policy_role.role_oid = 0
          or exists (
            select 1
            from pg_roles database_role
            where database_role.oid = policy_role.role_oid
              and database_role.rolname = 'anon'
          )
      )
  loop
    execute format(
      'drop policy if exists %I on %I.%I',
      policy_record.policy_name,
      policy_record.schema_name,
      policy_record.table_name
    );
  end loop;
end;
$$;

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
      and items.user_id = item_tags.user_id
      and public.is_owned_by_current_user(items.user_id)
  )
  and exists (
    select 1 from tags
    where tags.id = item_tags.tag_id
      and tags.user_id = item_tags.user_id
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
      and items.user_id = item_tags.user_id
      and public.is_owned_by_current_user(items.user_id)
  )
  and exists (
    select 1 from tags
    where tags.id = item_tags.tag_id
      and tags.user_id = item_tags.user_id
      and public.is_owned_by_current_user(tags.user_id)
  )
);

create policy "owner delete item_tags"
on item_tags for delete
to authenticated
using (public.is_owned_by_current_user(user_id));

drop policy if exists "owner select projects" on projects;
drop policy if exists "owner insert projects" on projects;
drop policy if exists "owner update projects" on projects;
drop policy if exists "owner delete projects" on projects;

create policy "owner select projects"
on projects for select
to authenticated
using (public.is_owned_by_current_user(user_id));

create policy "owner insert projects"
on projects for insert
to authenticated
with check (public.is_owned_by_current_user(user_id));

create policy "owner update projects"
on projects for update
to authenticated
using (public.is_owned_by_current_user(user_id))
with check (public.is_owned_by_current_user(user_id));

create policy "owner delete projects"
on projects for delete
to authenticated
using (public.is_owned_by_current_user(user_id));

drop policy if exists "owner select item_projects" on item_projects;
drop policy if exists "owner insert item_projects" on item_projects;
drop policy if exists "owner update item_projects" on item_projects;
drop policy if exists "owner delete item_projects" on item_projects;

create policy "owner select item_projects"
on item_projects for select
to authenticated
using (public.is_owned_by_current_user(user_id));

create policy "owner insert item_projects"
on item_projects for insert
to authenticated
with check (
  public.is_owned_by_current_user(user_id)
  and exists (
    select 1 from items
    where items.id = item_projects.item_id
      and items.user_id = item_projects.user_id
      and public.is_owned_by_current_user(items.user_id)
  )
  and exists (
    select 1 from projects
    where projects.id = item_projects.project_id
      and projects.user_id = item_projects.user_id
      and public.is_owned_by_current_user(projects.user_id)
  )
);

create policy "owner update item_projects"
on item_projects for update
to authenticated
using (public.is_owned_by_current_user(user_id))
with check (
  public.is_owned_by_current_user(user_id)
  and exists (
    select 1 from items
    where items.id = item_projects.item_id
      and items.user_id = item_projects.user_id
      and public.is_owned_by_current_user(items.user_id)
  )
  and exists (
    select 1 from projects
    where projects.id = item_projects.project_id
      and projects.user_id = item_projects.user_id
      and public.is_owned_by_current_user(projects.user_id)
  )
);

create policy "owner delete item_projects"
on item_projects for delete
to authenticated
using (public.is_owned_by_current_user(user_id));
