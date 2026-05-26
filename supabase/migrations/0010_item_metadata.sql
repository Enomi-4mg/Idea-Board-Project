alter table items
  add column if not exists source_title text,
  add column if not exists source_description text,
  add column if not exists site_name text,
  add column if not exists thumbnail_url text,
  add column if not exists metadata_fetched_at timestamptz,
  add column if not exists metadata_error text;
