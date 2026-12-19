alter table public.workspace_invitations
  alter column email drop not null,
  add column invitation_id uuid not null unique default gen_random_uuid(),
  add column created_at timestamptz,
  add column revoked_at timestamptz;

update public.workspace_invitations set created_at = expires_at - interval '7 days';
alter table public.workspace_invitations alter column created_at set default now(), alter column created_at set not null;
alter table public.workspace_invitations add constraint code_only_viewer check (email is not null or role = 'viewer');
create index workspace_invitation_history_idx on public.workspace_invitations (workspace_code, created_at desc, invitation_id desc);

create or replace function public.create_workspace_invitations(p_workspace text, p_invites jsonb)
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
    update public.workspace_invitations i set revoked_at = now() where i.workspace_code = p_workspace
      and i.email = create_workspace_invitations.email and i.accepted_at is null
      and i.revoked_at is null and i.expires_at > now();
    token := replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
    insert into public.workspace_invitations (token_hash, workspace_code, email, role, invited_by)
    values (sha256(convert_to(token, 'UTF8')), p_workspace, email, v_role, v_owner);
    return next;
  end loop;
end;
$$;
create or replace function public.accept_workspace_invitation(p_token text)
returns text
language plpgsql security definer set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
  v_email text;
  v_phone_verified boolean;
  v_invite public.workspace_invitations%rowtype;
begin
  select case when u.email_confirmed_at is not null then lower(u.email) end,
         nullif(u.phone, '') is not null and u.phone_confirmed_at is not null
  into v_email, v_phone_verified
  from auth.users u where u.id = v_user;
  if v_email is null and v_phone_verified is not true then
    raise exception 'Sign in with a verified email address or phone number.';
  end if;
  if p_token is null or p_token !~ '^[0-9a-f]{64}$' then raise exception 'Invalid invitation link.'; end if;
  select i.* into v_invite from public.workspace_invitations i
    where i.token_hash = sha256(convert_to(p_token, 'UTF8')) for update;
  if not found or (v_invite.email is not null and v_invite.email is distinct from v_email)
     or v_invite.revoked_at is not null or v_invite.expires_at <= now()
     or (v_invite.accepted_at is not null and v_invite.accepted_by is distinct from v_user) then
    raise exception 'This invitation is unavailable for the signed-in account.';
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

create function public.create_workspace_invitation_code(p_workspace text)
returns text
language plpgsql security definer set search_path = ''
as $$
declare
  v_owner uuid := auth.uid();
  v_token text;
begin
  if not exists (
    select 1 from public.workspace_members
    where workspace_code = p_workspace and user_id = v_owner and role = 'owner'
  ) then raise exception 'Only the workspace owner can create invitation codes.'; end if;

  v_token := replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '');
  insert into public.workspace_invitations (token_hash, workspace_code, role, invited_by)
  values (sha256(convert_to(v_token, 'UTF8')), p_workspace, 'viewer', v_owner);
  return v_token;
end;
$$;

create function public.list_workspace_invitation_history(p_workspace text, p_offset integer default 0)
returns table (id uuid, email text, role text, created_at timestamptz, expires_at timestamptz, status text)
language plpgsql stable security definer set search_path = ''
as $$
begin
  if not exists (
    select 1 from public.workspace_members m
    where m.workspace_code = p_workspace and m.user_id = auth.uid() and m.role = 'owner'
  ) then raise exception 'Only the workspace owner can view invitation history.'; end if;

  return query
    select i.invitation_id, i.email, i.role, i.created_at, i.expires_at,
      case
        when i.accepted_at is not null then 'Used'
        when i.revoked_at is not null then 'Revoked'
        when i.expires_at <= now() then 'Expired'
        when not exists (
          select 1 from public.workspace_members m
          where m.workspace_code = p_workspace and m.user_id = i.invited_by and m.role = 'owner'
        ) then 'Inactive'
        else 'Active'
      end
    from public.workspace_invitations i where i.workspace_code = p_workspace
    order by i.created_at desc, i.invitation_id desc
    limit 21 offset greatest(p_offset, 0);
end;
$$;

create function public.revoke_workspace_invitation(p_workspace text, p_id uuid)
returns void
language plpgsql security definer set search_path = ''
as $$
begin
  if not exists (
    select 1 from public.workspace_members m
    where m.workspace_code = p_workspace and m.user_id = auth.uid() and m.role = 'owner'
  ) then raise exception 'Only the workspace owner can revoke invitations.'; end if;

  update public.workspace_invitations set revoked_at = now()
  where workspace_code = p_workspace and invitation_id = p_id
    and accepted_at is null and revoked_at is null and expires_at > now();
  if not found then raise exception 'This invitation is no longer active. Refresh the history.'; end if;
end;
$$;

revoke all on function public.create_workspace_invitation_code(text), public.list_workspace_invitation_history(text, integer), public.revoke_workspace_invitation(text, uuid) from public, anon, authenticated;
grant execute on function public.create_workspace_invitation_code(text), public.list_workspace_invitation_history(text, integer), public.revoke_workspace_invitation(text, uuid) to authenticated;
