alter table public.workspaces
  add column hierarchy_level_id text,
  add column workspace_kind text check (workspace_kind in ('oversight', 'congregation', 'individual'));

create index if not exists workspaces_parent_idx on public.workspaces(parent_code);

create function public.workspace_root(p_workspace text)
returns text language sql stable set search_path = '' as $$
  with recursive ancestors as (
    select w.code, w.parent_code from public.workspaces w where w.code = p_workspace
    union
    select w.code, w.parent_code from public.workspaces w join ancestors a on w.code = a.parent_code
  )
  select code from ancestors where parent_code is null;
$$;
revoke all on function public.workspace_root(text) from public, anon, authenticated;

create function public.workspace_structure(p_workspace text)
returns jsonb language plpgsql stable security definer set search_path = '' as $$
declare
  v_root text;
  v_levels jsonb;
begin
  if not exists (select 1 from public.workspace_members m where m.workspace_code = p_workspace and m.user_id = auth.uid())
    then raise exception 'You do not have access to this workspace.'; end if;
  v_root := public.workspace_root(p_workspace);
  select h.levels into v_levels from public.workspace_hierarchies h where h.workspace_code = v_root;
  return coalesce(v_levels, '[{"id":"headquarters","name":"Headquarters","description":""},{"id":"branch","name":"Branch","description":""}]'::jsonb);
end;
$$;
revoke all on function public.workspace_structure(text) from public, anon, authenticated;
grant execute on function public.workspace_structure(text) to authenticated;

create function public.create_tier_workspace(p_parent text, p_level text, p_name text)
returns text language plpgsql security definer set search_path = '' as $$
declare
  v_parent public.workspaces%rowtype;
  v_levels jsonb;
  v_position bigint;
  v_parent_position bigint;
  v_label text;
  v_kind text;
  v_code text;
begin
  if not exists (
    select 1 from public.workspace_members m
    where m.workspace_code = p_parent and m.user_id = auth.uid() and m.role in ('owner', 'admin')
  ) then raise exception 'Only a workspace owner or admin can create a child workspace.'; end if;
  if p_name is null or char_length(btrim(p_name)) not between 2 and 100 then raise exception 'Enter a unit name between 2 and 100 characters.'; end if;
  perform 1 from public.workspaces where code = public.workspace_root(p_parent) for no key update;
  select * into v_parent from public.workspaces where code = p_parent for no key update;
  if v_parent.workspace_kind = 'individual' then raise exception 'Individual workspaces cannot have child workspaces.'; end if;
  v_levels := public.workspace_structure(p_parent);
  if v_parent.parent_code is null then
    v_parent_position := 1;
  else
    select item.position into v_parent_position from jsonb_array_elements(v_levels) with ordinality item(level, position)
    where item.level->>'id' = v_parent.hierarchy_level_id
      or (v_parent.hierarchy_level_id is null and lower(item.level->>'name') = lower(v_parent.level))
    limit 1;
  end if;
  if p_level = '__individual' and v_parent_position = jsonb_array_length(v_levels) then
    v_label := 'Individual';
    v_kind := 'individual';
  else
    select item.position, item.level->>'name' into v_position, v_label
    from jsonb_array_elements(v_levels) with ordinality item(level, position) where item.level->>'id' = p_level;
    if v_parent_position is null or v_position is null or v_position <= v_parent_position or v_label is null then
      raise exception 'Choose a tier below the current workspace.';
    end if;
    v_kind := case when v_position = jsonb_array_length(v_levels) then 'congregation' else 'oversight' end;
  end if;
  if exists (select 1 from public.workspaces w where w.parent_code = p_parent and lower(w.name) = lower(btrim(p_name))) then
    raise exception 'A workspace with that name already exists under this unit.';
  end if;
  v_code := 'church-' || gen_random_uuid()::text;
  insert into public.workspaces (code, name, level, parent_code, fac_code, hierarchy_level_id, workspace_kind)
  values (v_code, btrim(p_name), v_label, p_parent, 'SL-' || gen_random_uuid()::text, p_level, v_kind);
  insert into public.workspace_members (workspace_code, user_id, role) values (v_code, auth.uid(), 'owner');
  return v_code;
end;
$$;
revoke all on function public.create_tier_workspace(text, text, text) from public, anon, authenticated;
grant execute on function public.create_tier_workspace(text, text, text) to authenticated;

-- Provide the current tier label and layout without changing workspace IDs on rename.
create function public.my_workspace_tiers()
returns table (workspace_code text, level_id text, scope text, level_name text)
language sql stable security definer set search_path = '' as $$
  select w.code, w.hierarchy_level_id,
    case
      when w.parent_code is null then 'headquarters'
      when w.workspace_kind = 'individual' then 'individual'
      when item.position is null then coalesce(w.workspace_kind, 'congregation')
      when item.position = jsonb_array_length(h.levels) then 'congregation'
      else 'oversight'
    end,
    coalesce(item.level->>'name', w.level)
  from public.workspace_members m
  join public.workspaces w on w.code = m.workspace_code
  left join public.workspace_hierarchies h on h.workspace_code = public.workspace_root(w.code)
  left join lateral (
    select tier.level, tier.position
    from jsonb_array_elements(h.levels) with ordinality tier(level, position)
    where tier.level->>'id' = w.hierarchy_level_id or (w.parent_code is null and tier.position = 1)
    limit 1
  ) item on true
  where m.user_id = auth.uid();
$$;
revoke all on function public.my_workspace_tiers() from public, anon, authenticated;
grant execute on function public.my_workspace_tiers() to authenticated;

create function public.check_workspace_tier_order()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  perform 1 from public.workspaces where code = new.workspace_code for no key update;
  if exists (
    with recursive units as (
      select code, parent_code, hierarchy_level_id from public.workspaces where code = new.workspace_code
      union
      select w.code, w.parent_code, w.hierarchy_level_id from public.workspaces w join units u on w.parent_code = u.code
    ), tiers as (
      select item.level->>'id' as id, item.position
      from jsonb_array_elements(new.levels) with ordinality item(level, position)
    )
    select 1 from units child
    join units parent on parent.code = child.parent_code
    left join tiers c on c.id = child.hierarchy_level_id
    left join tiers p on p.id = parent.hierarchy_level_id
    where child.hierarchy_level_id is not null and child.hierarchy_level_id <> '__individual'
      and (c.position is null or c.position <= coalesce(p.position, 1))
  ) then raise exception 'Keep tiers used by existing workspaces below their parent tiers.'; end if;
  return new;
end;
$$;
revoke all on function public.check_workspace_tier_order() from public, anon, authenticated;
create trigger check_workspace_tier_order before insert or update of levels on public.workspace_hierarchies
for each row execute function public.check_workspace_tier_order();
