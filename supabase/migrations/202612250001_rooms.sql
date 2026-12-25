create table public.rooms (
 id uuid primary key default gen_random_uuid(),
 owner_id uuid not null default auth.uid() references auth.users on delete cascade,
 title text not null check (length(title) between 1 and 120),
 revision bigint not null default 0,
 scene jsonb not null default '[]',
 created_at timestamptz not null default now()
);
alter table public.rooms enable row level security;
revoke all on public.rooms from anon, authenticated;
grant select, insert(title) on public.rooms to authenticated;
create policy owner_read on public.rooms for select to authenticated using (owner_id=auth.uid());
create policy host_create on public.rooms for insert to authenticated with check (
 owner_id=auth.uid() and (auth.jwt()->>'is_anonymous')::boolean is false
);
