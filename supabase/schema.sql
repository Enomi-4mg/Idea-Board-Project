create extension if not exists "pgcrypto";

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

create table if not exists items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  url text not null check (length(trim(url)) > 0),
  title text not null check (length(trim(title)) > 0),
  type text not null default 'unknown'
    check (type in ('x_post', 'web_article', 'youtube_video', 'unknown')),
  status text not null default 'inbox'
    check (status in ('inbox', 'pending', 'organized', 'discarded')),
  note text,
  quote_text text,
  source_title text,
  source_description text,
  site_name text,
  thumbnail_url text,
  metadata_fetched_at timestamptz,
  metadata_error text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists tags (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (length(trim(name)) > 0),
  created_at timestamptz not null default now(),
  unique (user_id, name)
);

create table if not exists item_tags (
  item_id uuid not null references items(id) on delete cascade,
  tag_id uuid not null references tags(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  primary key (item_id, tag_id)
);

create table if not exists projects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (length(trim(name)) > 0),
  description text,
  status text not null default 'active'
    check (status in ('active', 'paused', 'archived')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, name)
);

create table if not exists item_projects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  item_id uuid not null references items(id) on delete cascade,
  project_id uuid not null references projects(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (item_id, project_id)
);

create index if not exists items_user_status_created_at_idx on items(user_id, status, created_at desc);
create index if not exists items_user_type_created_at_idx on items(user_id, type, created_at desc);
create index if not exists item_tags_tag_id_idx on item_tags(tag_id);
create index if not exists item_tags_user_id_idx on item_tags(user_id);
create index if not exists item_tags_user_tag_id_idx on item_tags(user_id, tag_id);
create index if not exists projects_user_status_name_idx on projects(user_id, status, name);
create index if not exists item_projects_user_item_id_idx on item_projects(user_id, item_id);
create index if not exists item_projects_user_project_id_idx on item_projects(user_id, project_id);

create or replace function set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists set_items_updated_at on items;
create trigger set_items_updated_at
before update on items
for each row
execute function set_updated_at();

drop trigger if exists set_projects_updated_at on projects;
create trigger set_projects_updated_at
before update on projects
for each row
execute function set_updated_at();

alter table items enable row level security;
alter table tags enable row level security;
alter table item_tags enable row level security;
alter table projects enable row level security;
alter table item_projects enable row level security;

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

create or replace function public.organize_item(
  p_item_id uuid,
  p_title text,
  p_note text,
  p_quote_text text,
  p_tag_names text[],
  p_project_ids uuid[],
  p_project_names text[],
  p_status text
)
returns void
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
  v_tag_ids uuid[];
  v_project_ids uuid[];
begin
  if v_user_id is null then
    raise exception 'Authentication required.';
  end if;

  if p_status not in ('inbox', 'pending', 'organized', 'discarded') then
    raise exception 'Invalid item status.';
  end if;

  if p_title is null or length(trim(p_title)) = 0 then
    raise exception 'Title is required.';
  end if;

  if not exists (
    select 1
    from items
    where id = p_item_id
      and user_id = v_user_id
  ) then
    raise exception 'Item not found.';
  end if;

  if exists (
    select 1
    from unnest(coalesce(p_project_ids, array[]::uuid[])) as submitted_projects(submitted_project_id)
    where not exists (
      select 1
      from projects
      where projects.id = submitted_project_id
        and projects.user_id = v_user_id
    )
  ) then
    raise exception 'Project not found.';
  end if;

  update items
  set
    title = trim(p_title),
    note = nullif(trim(coalesce(p_note, '')), ''),
    quote_text = nullif(trim(coalesce(p_quote_text, '')), '')
  where id = p_item_id
    and user_id = v_user_id;

  insert into tags (user_id, name)
  select v_user_id, tag_name
  from (
    select distinct trim(tag_name) as tag_name
    from unnest(coalesce(p_tag_names, array[]::text[])) as submitted_tags(tag_name)
  ) as normalized_tags
  where length(tag_name) > 0
  on conflict (user_id, name) do nothing;

  select coalesce(array_agg(id), array[]::uuid[])
  into v_tag_ids
  from tags
  where user_id = v_user_id
    and name in (
      select trim(tag_name)
      from unnest(coalesce(p_tag_names, array[]::text[])) as submitted_tags(tag_name)
    );

  insert into projects (user_id, name, status)
  select v_user_id, project_name, 'active'
  from (
    select distinct trim(project_name) as project_name
    from unnest(coalesce(p_project_names, array[]::text[])) as submitted_project_names(project_name)
  ) as normalized_project_names
  where length(project_name) > 0
  on conflict (user_id, name) do nothing;

  select coalesce(array_agg(id), array[]::uuid[])
  into v_project_ids
  from (
    select submitted_project_id as id
    from unnest(coalesce(p_project_ids, array[]::uuid[])) as submitted_projects(submitted_project_id)
    union
    select id
    from projects
    where user_id = v_user_id
      and name in (
        select trim(project_name)
        from unnest(coalesce(p_project_names, array[]::text[])) as submitted_project_names(project_name)
      )
  ) as submitted_projects;

  delete from item_tags
  where item_id = p_item_id
    and user_id = v_user_id;

  insert into item_tags (item_id, tag_id, user_id)
  select p_item_id, tag_id, v_user_id
  from unnest(v_tag_ids) as submitted_tags(tag_id);

  delete from item_projects
  where item_id = p_item_id
    and user_id = v_user_id;

  insert into item_projects (item_id, project_id, user_id)
  select p_item_id, project_id, v_user_id
  from unnest(v_project_ids) as submitted_projects(project_id);

  update items
  set status = p_status
  where id = p_item_id
    and user_id = v_user_id;
end;
$$;

grant execute on function public.organize_item(uuid, text, text, text, text[], uuid[], text[], text) to authenticated;
