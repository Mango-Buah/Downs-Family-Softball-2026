create extension if not exists "pgcrypto";

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text,
  display_name text,
  created_at timestamptz not null default now()
);

create table public.pools (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  invite_code text not null unique,
  password text,
  lock_deadline timestamptz,
  admin_id uuid not null references public.profiles(id) on delete cascade,
  created_at timestamptz not null default now()
);

create table public.pool_members (
  pool_id uuid not null references public.pools(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  role text not null default 'participant' check (role in ('admin', 'participant')),
  joined_at timestamptz not null default now(),
  primary key (pool_id, user_id)
);

create table public.teams (
  id uuid primary key default gen_random_uuid(),
  pool_id uuid not null references public.pools(id) on delete cascade,
  seed int not null check (seed between 1 and 64),
  name text not null,
  logo_url text,
  created_at timestamptz not null default now(),
  unique (pool_id, seed)
);

create table public.brackets (
  id uuid primary key default gen_random_uuid(),
  pool_id uuid not null references public.pools(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  status text not null default 'draft' check (status in ('draft', 'submitted')),
  submitted_at timestamptz,
  updated_at timestamptz not null default now(),
  unique (pool_id, user_id)
);

create table public.bracket_picks (
  id uuid primary key default gen_random_uuid(),
  bracket_id uuid not null references public.brackets(id) on delete cascade,
  pool_id uuid not null references public.pools(id) on delete cascade,
  round int not null check (round between 1 and 4),
  matchup_index int not null check (matchup_index >= 0),
  winner_team_id uuid not null references public.teams(id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (bracket_id, round, matchup_index)
);

create table public.actual_results (
  id uuid primary key default gen_random_uuid(),
  pool_id uuid not null references public.pools(id) on delete cascade,
  round int not null check (round between 1 and 4),
  matchup_index int not null check (matchup_index >= 0),
  winner_team_id uuid not null references public.teams(id) on delete cascade,
  updated_at timestamptz not null default now(),
  unique (pool_id, round, matchup_index)
);

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, email, display_name)
  values (new.id, new.email, coalesce(new.raw_user_meta_data ->> 'display_name', split_part(new.email, '@', 1)));
  return new;
end;
$$;

create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_user();

create or replace function public.touch_bracket()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger brackets_touch_updated_at
before update on public.brackets
for each row execute function public.touch_bracket();

alter table public.profiles enable row level security;
alter table public.pools enable row level security;
alter table public.pool_members enable row level security;
alter table public.teams enable row level security;
alter table public.brackets enable row level security;
alter table public.bracket_picks enable row level security;
alter table public.actual_results enable row level security;

create policy "Profiles are readable by authenticated users" on public.profiles
  for select to authenticated using (true);

create policy "Users update own profile" on public.profiles
  for update to authenticated using (auth.uid() = id) with check (auth.uid() = id);

create policy "Authenticated users create pools" on public.pools
  for insert to authenticated with check (auth.uid() = admin_id);

create policy "Authenticated users can read pools" on public.pools
  for select to authenticated using (true);

create policy "Admins update pools" on public.pools
  for update to authenticated using (auth.uid() = admin_id) with check (auth.uid() = admin_id);

create policy "Members can be read" on public.pool_members
  for select to authenticated using (true);

create policy "Users can join pools" on public.pool_members
  for insert to authenticated with check (auth.uid() = user_id);

create policy "Users can update own membership" on public.pool_members
  for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);

create policy "Teams readable by authenticated users" on public.teams
  for select to authenticated using (true);

create policy "Pool admins insert teams" on public.teams
  for insert to authenticated with check (exists (select 1 from public.pools where pools.id = pool_id and pools.admin_id = auth.uid()));

create policy "Pool admins update teams" on public.teams
  for update to authenticated using (exists (select 1 from public.pools where pools.id = pool_id and pools.admin_id = auth.uid()))
  with check (exists (select 1 from public.pools where pools.id = pool_id and pools.admin_id = auth.uid()));

create policy "Brackets readable by authenticated users" on public.brackets
  for select to authenticated using (true);

create policy "Users create own brackets" on public.brackets
  for insert to authenticated with check (auth.uid() = user_id);

create policy "Users update own unlocked brackets" on public.brackets
  for update to authenticated
  using (auth.uid() = user_id and not exists (select 1 from public.pools where pools.id = pool_id and pools.lock_deadline is not null and pools.lock_deadline <= now()))
  with check (auth.uid() = user_id);

create policy "Picks readable by authenticated users" on public.bracket_picks
  for select to authenticated using (true);

create policy "Users insert own unlocked picks" on public.bracket_picks
  for insert to authenticated with check (
    exists (
      select 1 from public.brackets
      join public.pools on pools.id = brackets.pool_id
      where brackets.id = bracket_id
        and brackets.user_id = auth.uid()
        and (pools.lock_deadline is null or pools.lock_deadline > now())
    )
  );

create policy "Users delete own unlocked picks" on public.bracket_picks
  for delete to authenticated using (
    exists (
      select 1 from public.brackets
      join public.pools on pools.id = brackets.pool_id
      where brackets.id = bracket_id
        and brackets.user_id = auth.uid()
        and (pools.lock_deadline is null or pools.lock_deadline > now())
    )
  );

create policy "Results readable by authenticated users" on public.actual_results
  for select to authenticated using (true);

create policy "Pool admins insert results" on public.actual_results
  for insert to authenticated with check (exists (select 1 from public.pools where pools.id = pool_id and pools.admin_id = auth.uid()));

create policy "Pool admins delete results" on public.actual_results
  for delete to authenticated using (exists (select 1 from public.pools where pools.id = pool_id and pools.admin_id = auth.uid()));

comment on table public.actual_results is 'Official winners used by app scoring. Round points live in lib/bracket.ts for easy changes.';
