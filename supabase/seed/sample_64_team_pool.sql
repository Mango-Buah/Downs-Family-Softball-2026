-- Run after creating one authenticated user/profile. Replace the admin id below.
do $$
declare
  admin uuid := '4fe7443c-ab40-44e9-b87b-d66a0bc65a79';
  pool uuid;
begin
  insert into public.pools (name, invite_code, password, lock_deadline, admin_id)
  values ('Sample 64-Team Invitational', 'SAMPLE', null, now() + interval '7 days', admin)
  returning id into pool;

  insert into public.pool_members (pool_id, user_id, role)
  values (pool, admin, 'admin');

  insert into public.teams (pool_id, seed, name)
  select pool, seed, 'Team ' || seed
  from generate_series(1, 64) as seed;
end $$;
