alter table public.workspaces drop constraint if exists workspaces_level_check;
alter table public.workspaces add constraint workspaces_level_not_blank
  check (length(btrim(level)) > 0);

create table public.workspace_hierarchies (
  workspace_code text primary key references public.workspaces(code) on delete cascade,
  levels jsonb not null check (jsonb_typeof(levels) = 'array')
);

alter table public.workspace_hierarchies enable row level security;
grant select, insert, update on public.workspace_hierarchies to authenticated;

create policy "members can read hierarchy" on public.workspace_hierarchies
for select to authenticated using (exists (
  select 1 from public.workspace_members m
  where m.workspace_code = workspace_hierarchies.workspace_code and m.user_id = auth.uid()
));

create policy "administrators can manage hierarchy" on public.workspace_hierarchies
for all to authenticated using (exists (
  select 1 from public.workspace_members m
  where m.workspace_code = workspace_hierarchies.workspace_code
    and m.user_id = auth.uid() and m.role in ('owner', 'admin')
)) with check (exists (
  select 1 from public.workspace_members m
  where m.workspace_code = workspace_hierarchies.workspace_code
    and m.user_id = auth.uid() and m.role in ('owner', 'admin')
));
