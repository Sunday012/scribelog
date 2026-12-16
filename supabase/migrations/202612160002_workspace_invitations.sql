-- Links are single-use, expire after seven days and require the invited, verified email.
create table public.workspace_invitations (
  token_hash bytea primary key,
  workspace_code text not null references public.workspaces(code) on delete cascade,
  email text not null,
  role text not null check (role in ('viewer', 'admin')),
  invited_by uuid references auth.users(id) on delete set null,
  expires_at timestamptz not null default now() + interval '7 days',
  accepted_by uuid references auth.users(id) on delete set null,
  accepted_at timestamptz
);
alter table public.workspace_invitations enable row level security;
revoke all on public.workspace_invitations from anon, authenticated;

create function public.create_workspace_invitations(p_workspace text, p_invites jsonb)
returns table (email text, token text)
language plpgsql security definer set search_path = ''
as $$
declare
  v_owner uuid := auth.uid();
  v_entry jsonb;
  v_role text;
  v_seen text[] := '{}';
begin
  if v_owner is null or not exists (
    select 1 from public.workspace_members m
    where m.workspace_code = p_workspace and m.user_id = v_owner and m.role = 'owner'
  ) then raise exception 'Only the workspace owner can create invitations.'; end if;
  if jsonb_typeof(p_invites) is distinct from 'array' then raise exception 'Invalid invitations.'; end if;
  if jsonb_array_length(p_invites) not between 1 and 10 then raise exception 'Add between 1 and 10 invitations.'; end if;

  -- Serialize invitation batches for this workspace. Reissuing a link replaces the
  -- prior pending link, so changing a recipient's role invalidates the old link.
  perform 1 from public.workspaces w where w.code = p_workspace for no key update;

  foreach v_entry in array array(select jsonb_array_elements(p_invites)) loop
    email := lower(btrim(v_entry->>'email'));
    v_role := v_entry->>'role';
    if email is null or length(email) > 254 or email !~ '^[^[:space:]@]+@[^[:space:]@]+\.[^[:space:]@]+$'
       or email = any(v_seen) or v_role is null or v_role not in ('viewer', 'admin') then
      raise exception 'Check the email addresses and roles. Each email must be unique.';
    end if;
    if exists (
      select 1 from public.workspace_members m join auth.users u on u.id = m.user_id
      where m.workspace_code = p_workspace and lower(u.email) = create_workspace_invitations.email
    ) then raise exception 'An invited email already belongs to this workspace.'; end if;
    v_seen := array_append(v_seen, email);
    delete from public.workspace_invitations i where i.workspace_code = p_workspace
      and i.email = create_workspace_invitations.email and i.accepted_at is null;
    token := replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
    insert into public.workspace_invitations (token_hash, workspace_code, email, role, invited_by)
    values (sha256(convert_to(token, 'UTF8')), p_workspace, email, v_role, v_owner);
    return next;
  end loop;
end;
$$;
revoke all on function public.create_workspace_invitations(text, jsonb) from public, anon, authenticated;
grant execute on function public.create_workspace_invitations(text, jsonb) to authenticated;

create function public.accept_workspace_invitation(p_token text)
returns text
language plpgsql security definer set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
  v_email text;
  v_invite public.workspace_invitations%rowtype;
begin
  select lower(u.email) into v_email from auth.users u where u.id = v_user and u.email_confirmed_at is not null;
  if v_email is null then raise exception 'Sign in with your verified invitation email.'; end if;
  if p_token is null or p_token !~ '^[0-9a-f]{64}$' then raise exception 'Invalid invitation link.'; end if;
  select i.* into v_invite from public.workspace_invitations i
    where i.token_hash = sha256(convert_to(p_token, 'UTF8')) for update;
  if not found or v_invite.email <> v_email or v_invite.expires_at <= now()
     or (v_invite.accepted_at is not null and v_invite.accepted_by is distinct from v_user) then
    raise exception 'This invitation is unavailable for the signed-in email.';
  end if;
  if v_invite.accepted_at is null then
    if not exists (
      select 1 from public.workspace_members m
      where m.workspace_code = v_invite.workspace_code and m.user_id = v_invite.invited_by and m.role = 'owner'
    ) then raise exception 'This invitation is no longer available.'; end if;
    insert into public.workspace_members (workspace_code, user_id, role)
    values (v_invite.workspace_code, v_user, v_invite.role)
    on conflict (workspace_code, user_id) do nothing;
    update public.workspace_invitations set accepted_by = v_user, accepted_at = now()
      where token_hash = v_invite.token_hash;
  elsif not exists (
    select 1 from public.workspace_members m where m.workspace_code = v_invite.workspace_code and m.user_id = v_user
  ) then raise exception 'This invitation has already been used.'; end if;
  return v_invite.workspace_code;
end;
$$;
revoke all on function public.accept_workspace_invitation(text) from public, anon, authenticated;
grant execute on function public.accept_workspace_invitation(text) to authenticated;
