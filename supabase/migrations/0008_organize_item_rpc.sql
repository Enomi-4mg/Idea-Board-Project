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
