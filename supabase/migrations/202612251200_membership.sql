-- Membership, single-use invitations, revisions and the event log.
-- Applies on top of 202612250001_rooms.sql. Additive only: rooms keeps its
-- owner columns and legacy scene array so the current studio keeps working.

create table public.profiles (
  id uuid primary key references auth.users on delete cascade,
  display_name text,
  preferences jsonb not null default '{"interface":"en","speech":"hi","captions":"en","prompt":"hi"}'::jsonb,
  created_at timestamptz not null default now()
);

create table public.room_members (
  room_id uuid not null references public.rooms on delete cascade,
  user_id uuid not null references auth.users on delete cascade,
  role text not null check (role in ('host','guest')),
  active boolean not null default true,
  created_at timestamptz not null default now(),
  revoked_at timestamptz,
  primary key (room_id, user_id)
);

create table public.room_invitations (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.rooms on delete cascade,
  token_digest text not null unique,
  created_by uuid not null references auth.users on delete cascade,
  expires_at timestamptz not null,
  redeemed_at timestamptz,
  redeemed_by uuid references auth.users on delete set null,
  created_at timestamptz not null default now()
);

create table public.room_proposals (
  id uuid primary key default gen_random_uuid(),
  room_id uuid not null references public.rooms on delete cascade,
  author_id uuid not null references auth.users on delete cascade,
  base_revision bigint not null,
  changes jsonb not null,
  status text not null default 'pending' check (status in ('pending','accepted','discarded')),
  created_at timestamptz not null default now(),
  decided_at timestamptz,
  decided_by uuid references auth.users on delete set null
);

create table public.room_events (
  id bigserial primary key,
  room_id uuid not null references public.rooms on delete cascade,
  revision bigint not null,
  actor_id uuid references auth.users on delete set null,
  kind text not null check (kind in ('create','accept','undo','revoke','join')),
  payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- One event per revision, but only for the kinds that move the layout on.
-- Joining a room does not change the layout, so a join event carries the room's
-- current revision, and a plain unique (room_id, revision) made the second
-- person unable to accept an invitation: the join collided with whatever event
-- already sat on that revision. Membership events may share a revision.
create unique index room_events_layout_revision_once
  on public.room_events (room_id, revision)
  where kind in ('create','accept','undo');

create index room_members_user_idx on public.room_members (user_id) where active;
create index room_invitations_room_idx on public.room_invitations (room_id);
create index room_proposals_room_status_idx on public.room_proposals (room_id, status);
create index room_events_room_revision_idx on public.room_events (room_id, revision desc);

alter table public.profiles enable row level security;
alter table public.room_members enable row level security;
alter table public.room_invitations enable row level security;
alter table public.room_proposals enable row level security;
alter table public.room_events enable row level security;

revoke all on public.profiles, public.room_members, public.room_invitations,
  public.room_proposals, public.room_events from anon, authenticated;
grant select, insert, update on public.profiles to authenticated;
grant select on public.room_members, public.room_events to authenticated;
grant select on public.room_proposals to authenticated;
grant select on public.room_invitations to authenticated;
grant usage, select on sequence public.room_events_id_seq to authenticated;

-- Membership checks run through a security-definer function: a policy that
-- queried room_members from inside a room_members policy would recurse.
create or replace function public.kissa_is_member(p_room uuid)
returns boolean language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from room_members m
    where m.room_id = p_room and m.user_id = auth.uid() and m.active
  );
$$;

revoke all on function public.kissa_is_member(uuid) from anon, authenticated;
grant execute on function public.kissa_is_member(uuid) to authenticated;

create policy profile_self_read on public.profiles for select to authenticated
  using (id = auth.uid());
create policy profile_self_write on public.profiles for insert to authenticated
  with check (id = auth.uid());
create policy profile_self_update on public.profiles for update to authenticated
  using (id = auth.uid()) with check (id = auth.uid());

create policy member_reads_room on public.rooms for select to authenticated
  using (public.kissa_is_member(id));
create policy member_reads_own_rows on public.room_members for select to authenticated
  using (user_id = auth.uid() or public.kissa_is_member(room_id));
create policy member_reads_proposals on public.room_proposals for select to authenticated
  using (public.kissa_is_member(room_id));
create policy member_reads_events on public.room_events for select to authenticated
  using (public.kissa_is_member(room_id));
create policy host_reads_invites on public.room_invitations for select to authenticated
  using (created_by = auth.uid());

create or replace function public.kissa_create_room(p_title text)
returns public.rooms language plpgsql security definer set search_path = public as $$
declare r public.rooms;
begin
  if auth.uid() is null then raise exception 'unauthenticated' using errcode = '28000'; end if;
  if coalesce((auth.jwt()->>'is_anonymous')::boolean, false) then
    raise exception 'guest accounts cannot create rooms' using errcode = '42501';
  end if;
  if length(btrim(p_title)) < 1 or length(btrim(p_title)) > 120 then
    raise exception 'title must be 1 to 120 characters' using errcode = '22023';
  end if;
  insert into rooms (title) values (btrim(p_title)) returning * into r;
  insert into room_members (room_id, user_id, role) values (r.id, auth.uid(), 'host');
  insert into room_events (room_id, revision, actor_id, kind, payload)
    values (r.id, 0, auth.uid(), 'create', jsonb_build_object('title', r.title));
  return r;
end $$;

create or replace function public.kissa_create_invite(p_room uuid, p_digest text, p_hours int default 24)
returns public.room_invitations language plpgsql security definer set search_path = public as $$
declare i public.room_invitations;
begin
  if not exists (
    select 1 from room_members m
    where m.room_id = p_room and m.user_id = auth.uid() and m.active and m.role = 'host'
  ) then raise exception 'only the host can invite' using errcode = '42501'; end if;
  insert into room_invitations (room_id, token_digest, created_by, expires_at)
    values (p_room, p_digest, auth.uid(), now() + make_interval(hours => greatest(1, least(p_hours, 72))))
    returning * into i;
  return i;
end $$;

create or replace function public.kissa_redeem_invite(p_digest text)
returns uuid language plpgsql security definer set search_path = public as $$
declare i public.room_invitations;
begin
  if auth.uid() is null then raise exception 'unauthenticated' using errcode = '28000'; end if;
  select * into i from room_invitations
    where token_digest = p_digest for update;
  if i.id is null then raise exception 'invite_not_found' using errcode = 'P0002'; end if;
  if i.redeemed_at is not null then raise exception 'invite_used' using errcode = 'P0001'; end if;
  if i.expires_at <= now() then raise exception 'invite_expired' using errcode = 'P0001'; end if;
  update room_invitations set redeemed_at = now(), redeemed_by = auth.uid() where id = i.id;
  insert into room_members (room_id, user_id, role) values (i.room_id, auth.uid(), 'guest')
    on conflict (room_id, user_id) do update set active = true, revoked_at = null, role = 'guest';
  insert into room_events (room_id, revision, actor_id, kind, payload)
    select i.room_id, r.revision, auth.uid(), 'join', '{}'::jsonb from rooms r where r.id = i.room_id;
  return i.room_id;
end $$;

create or replace function public.kissa_propose(p_room uuid, p_base bigint, p_changes jsonb)
returns public.room_proposals language plpgsql security definer set search_path = public as $$
declare r public.rooms; p public.room_proposals;
begin
  if not kissa_is_member(p_room) then raise exception 'denied' using errcode = '42501'; end if;
  if jsonb_typeof(p_changes) <> 'array' or jsonb_array_length(p_changes) = 0 then
    raise exception 'changes must be a non-empty array' using errcode = '22023';
  end if;
  select * into r from rooms where id = p_room;
  if r.revision <> p_base then raise exception 'stale_revision' using errcode = 'P0001'; end if;
  insert into room_proposals (room_id, author_id, base_revision, changes)
    values (p_room, auth.uid(), p_base, p_changes) returning * into p;
  return p;
end $$;

create or replace function public.kissa_decide_proposal(p_proposal uuid, p_decision text)
returns bigint language plpgsql security definer set search_path = public as $$
declare p public.room_proposals; r public.rooms;
begin
  if p_decision not in ('accept','discard') then
    raise exception 'decision must be accept or discard' using errcode = '22023';
  end if;
  select * into p from room_proposals where id = p_proposal for update;
  if p.id is null then raise exception 'proposal_not_found' using errcode = 'P0002'; end if;
  if not kissa_is_member(p.room_id) then raise exception 'denied' using errcode = '42501'; end if;
  if p.status <> 'pending' then
    return (select revision from rooms where id = p.room_id);
  end if;
  select * into r from rooms where id = p.room_id for update;
  if p_decision = 'discard' then
    update room_proposals set status = 'discarded', decided_at = now(), decided_by = auth.uid()
      where id = p.id;
    return r.revision;
  end if;
  if r.revision <> p.base_revision then raise exception 'stale_revision' using errcode = 'P0001'; end if;
  update rooms set revision = r.revision + 1 where id = r.id returning * into r;
  update room_proposals set status = 'accepted', decided_at = now(), decided_by = auth.uid()
    where id = p.id;
  insert into room_events (room_id, revision, actor_id, kind, payload)
    values (r.id, r.revision, auth.uid(), 'accept',
      jsonb_build_object('proposal', p.id, 'changes', p.changes));
  return r.revision;
end $$;

create or replace function public.kissa_undo(p_room uuid, p_base bigint)
returns bigint language plpgsql security definer set search_path = public as $$
declare r public.rooms;
begin
  if not kissa_is_member(p_room) then raise exception 'denied' using errcode = '42501'; end if;
  select * into r from rooms where id = p_room for update;
  if r.id is null then raise exception 'room_not_found' using errcode = 'P0002'; end if;
  if r.revision <> p_base then raise exception 'stale_revision' using errcode = 'P0001'; end if;
  update rooms set revision = r.revision + 1 where id = r.id returning * into r;
  insert into room_events (room_id, revision, actor_id, kind, payload)
    values (r.id, r.revision, auth.uid(), 'undo', jsonb_build_object('restored', p_base));
  return r.revision;
end $$;

grant execute on function public.kissa_create_room(text) to authenticated;
grant execute on function public.kissa_create_invite(uuid, text, int) to authenticated;
grant execute on function public.kissa_redeem_invite(text) to authenticated;
grant execute on function public.kissa_propose(uuid, bigint, jsonb) to authenticated;
grant execute on function public.kissa_decide_proposal(uuid, text) to authenticated;
grant execute on function public.kissa_undo(uuid, bigint) to authenticated;
