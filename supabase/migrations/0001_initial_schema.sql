create extension if not exists "pgcrypto";

create table if not exists items (
  id uuid primary key default gen_random_uuid(),
  url text not null check (length(trim(url)) > 0),
  title text not null check (length(trim(title)) > 0),
  type text not null default 'unknown'
    check (type in ('x_post', 'web_article', 'youtube_video', 'unknown')),
  status text not null default 'unorganized'
    check (status in ('unorganized', 'organized', 'pending', 'discarded')),
  note text,
  quote_text text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists tags (
  id uuid primary key default gen_random_uuid(),
  name text not null unique check (length(trim(name)) > 0),
  created_at timestamptz not null default now()
);

create table if not exists item_tags (
  item_id uuid not null references items(id) on delete cascade,
  tag_id uuid not null references tags(id) on delete cascade,
  primary key (item_id, tag_id)
);

create index if not exists items_status_created_at_idx on items(status, created_at desc);
create index if not exists item_tags_tag_id_idx on item_tags(tag_id);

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
