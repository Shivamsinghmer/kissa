-- Run on a development project after the rooms migration. No persistent data.
begin;
insert into auth.users(id) values ('00000000-1111-4111-8111-111111111111');
set local role authenticated;
set local request.jwt.claims = '{"sub":"00000000-1111-4111-8111-111111111111","is_anonymous":false}';
insert into public.rooms(title) values ('Kissa fictional test');
do $$ begin
if (select count(*) from public.rooms) <> 1 then raise exception 'owner read failed'; end if;
end $$;
set local request.jwt.claims = '{"sub":"00000000-2222-4222-8222-222222222222","is_anonymous":false}';
do $$ begin
if exists(select 1 from public.rooms) then raise exception 'unrelated user read failed'; end if;
end $$;
rollback;
