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

create index if not exists projects_user_status_name_idx
  on projects(user_id, status, name);

create index if not exists item_projects_user_item_id_idx
  on item_projects(user_id, item_id);

create index if not exists item_projects_user_project_id_idx
  on item_projects(user_id, project_id);

drop trigger if exists set_projects_updated_at on projects;
create trigger set_projects_updated_at
before update on projects
for each row
execute function set_updated_at();

alter table projects enable row level security;
alter table item_projects enable row level security;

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
