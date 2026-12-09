create extension if not exists "pgcrypto";

create table if not exists public.workspaces (
  code text primary key,
  name text not null,
  level text not null check (level in ('Field', 'Area', 'District', 'Assembly')),
  parent_code text references public.workspaces(code),
  fac_code text unique not null,
  created_at timestamptz not null default now()
);

create table if not exists public.workspace_members (
  workspace_code text not null references public.workspaces(code) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null default 'viewer',
  permissions text[] not null default '{}',
  created_at timestamptz not null default now(),
  primary key (workspace_code, user_id)
);

create table if not exists public.records (
  id text primary key,
  workspace_code text not null references public.workspaces(code) on delete cascade,
  module text not null,
  workflow text not null,
  title text not null,
  reference text not null,
  church_unit text not null,
  status text not null,
  record_date date not null,
  details text not null default '',
  attachment_path text,
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.activity_audit (
  id uuid primary key default gen_random_uuid(),
  workspace_code text not null references public.workspaces(code) on delete cascade,
  user_id uuid references auth.users(id),
  action text not null,
  module text not null,
  record_id text references public.records(id) on delete set null,
  details jsonb not null default '{}',
  occurred_at timestamptz not null default now()
);

create or replace function public.audit_record_change()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.activity_audit (workspace_code, user_id, action, module, record_id, details)
  values (
    new.workspace_code,
    auth.uid(),
    case when tg_op = 'INSERT' then 'Created record' else 'Updated record' end,
    new.module,
    new.id,
    jsonb_build_object('reference', new.reference, 'title', new.title, 'status', new.status)
  );
  return new;
end;
$$;

drop trigger if exists records_audit_trigger on public.records;
create trigger records_audit_trigger after insert or update on public.records
for each row execute function public.audit_record_change();

alter table public.workspaces enable row level security;
alter table public.workspace_members enable row level security;
alter table public.records enable row level security;
alter table public.activity_audit enable row level security;

create policy "members can read their workspaces" on public.workspaces for select using (
  exists (select 1 from public.workspace_members m where m.workspace_code = code and m.user_id = auth.uid())
);
create policy "members can read workspace membership" on public.workspace_members for select using (user_id = auth.uid());
create policy "members can read records" on public.records for select using (
  exists (select 1 from public.workspace_members m where m.workspace_code = records.workspace_code and m.user_id = auth.uid())
);
create policy "editors can create records" on public.records for insert with check (
  exists (select 1 from public.workspace_members m where m.workspace_code = records.workspace_code and m.user_id = auth.uid() and m.role in ('owner','admin','editor'))
);
create policy "editors can update records" on public.records for update using (
  exists (select 1 from public.workspace_members m where m.workspace_code = records.workspace_code and m.user_id = auth.uid() and m.role in ('owner','admin','editor'))
);
create policy "members can read activity audit" on public.activity_audit for select using (
  exists (select 1 from public.workspace_members m where m.workspace_code = activity_audit.workspace_code and m.user_id = auth.uid())
);

insert into storage.buckets (id, name, public)
values ('church-records', 'church-records', false)
on conflict (id) do nothing;

create policy "workspace members can read stored records" on storage.objects for select using (
  bucket_id = 'church-records' and exists (
    select 1 from public.workspace_members m
    where m.user_id = auth.uid() and m.workspace_code = (storage.foldername(name))[1]
  )
);
create policy "workspace editors can upload stored records" on storage.objects for insert with check (
  bucket_id = 'church-records' and exists (
    select 1 from public.workspace_members m
    where m.user_id = auth.uid() and m.role in ('owner','admin','editor') and m.workspace_code = (storage.foldername(name))[1]
  )
);
