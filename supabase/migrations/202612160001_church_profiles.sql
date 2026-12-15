create table public.church_profiles (
  workspace_code text primary key references public.workspaces(code) on delete cascade,
  contact_email text not null default '' check (length(contact_email) <= 254),
  phone text not null default '' check (length(phone) <= 40),
  address text not null default '' check (length(address) <= 300),
  website text not null default '' check (length(website) <= 300),
  logo_data_url text check (
    length(logo_data_url) <= 180000
    and logo_data_url ~ '^data:image/(webp|png|jpeg);base64,[A-Za-z0-9+/]+={0,2}$'
  )
);

alter table public.church_profiles enable row level security;
grant select, insert, update on public.church_profiles to authenticated;

create policy "workspace members can read church profiles"
on public.church_profiles for select to authenticated
using (exists (
  select 1 from public.workspace_members m where m.workspace_code = church_profiles.workspace_code and m.user_id = auth.uid()
));

create policy "workspace administrators can create church profiles"
on public.church_profiles for insert to authenticated
with check (exists (
  select 1 from public.workspace_members m where m.workspace_code = church_profiles.workspace_code
    and m.user_id = auth.uid() and m.role in ('owner', 'admin')
));

create policy "workspace administrators can update church profiles"
on public.church_profiles for update to authenticated
using (exists (
  select 1 from public.workspace_members m where m.workspace_code = church_profiles.workspace_code
    and m.user_id = auth.uid() and m.role in ('owner', 'admin')
))
with check (exists (
  select 1 from public.workspace_members m where m.workspace_code = church_profiles.workspace_code
    and m.user_id = auth.uid() and m.role in ('owner', 'admin')
));
