update items
set title = url
where title is null or length(trim(title)) = 0;

alter table items
  alter column url set not null,
  alter column title set not null,
  alter column type set default 'unknown',
  alter column status set default 'unorganized';

alter table tags
  alter column name set not null;

do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'items_url_check'
  ) then
    alter table items add constraint items_url_check check (length(trim(url)) > 0);
  end if;

  if not exists (
    select 1 from pg_constraint where conname = 'items_title_check'
  ) then
    alter table items add constraint items_title_check check (length(trim(title)) > 0);
  end if;

  if not exists (
    select 1 from pg_constraint where conname = 'tags_name_check'
  ) then
    alter table tags add constraint tags_name_check check (length(trim(name)) > 0);
  end if;
end;
$$;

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
