do $$
begin
  if exists (select 1 from items where user_id is null) then
    raise exception 'Cannot enforce items.user_id not null while null owner rows exist. Backfill them before running this migration.';
  end if;

  if exists (select 1 from tags where user_id is null) then
    raise exception 'Cannot enforce tags.user_id not null while null owner rows exist. Backfill them before running this migration.';
  end if;

  if exists (select 1 from item_tags where user_id is null) then
    raise exception 'Cannot enforce item_tags.user_id not null while null owner rows exist. Backfill them before running this migration.';
  end if;
end;
$$;

alter table items
  alter column user_id set not null;

alter table tags
  alter column user_id set not null;

alter table item_tags
  alter column user_id set not null;

alter table projects
  alter column user_id set not null;

alter table item_projects
  alter column user_id set not null;

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conrelid = 'tags'::regclass
      and conname = 'tags_user_id_name_key'
  ) then
    drop index if exists tags_user_id_name_key;

    alter table tags
      add constraint tags_user_id_name_key unique (user_id, name);
  end if;
end;
$$;

drop policy if exists "prototype anon select items" on items;
drop policy if exists "prototype anon insert items" on items;
drop policy if exists "prototype anon update items" on items;
drop policy if exists "prototype anon delete items" on items;

drop policy if exists "prototype anon select tags" on tags;
drop policy if exists "prototype anon insert tags" on tags;
drop policy if exists "prototype anon update tags" on tags;
drop policy if exists "prototype anon delete tags" on tags;

drop policy if exists "prototype anon select item_tags" on item_tags;
drop policy if exists "prototype anon insert item_tags" on item_tags;
drop policy if exists "prototype anon update item_tags" on item_tags;
drop policy if exists "prototype anon delete item_tags" on item_tags;

drop policy if exists "prototype anon select projects" on projects;
drop policy if exists "prototype anon insert projects" on projects;
drop policy if exists "prototype anon update projects" on projects;
drop policy if exists "prototype anon delete projects" on projects;

drop policy if exists "prototype anon select item_projects" on item_projects;
drop policy if exists "prototype anon insert item_projects" on item_projects;
drop policy if exists "prototype anon update item_projects" on item_projects;
drop policy if exists "prototype anon delete item_projects" on item_projects;
