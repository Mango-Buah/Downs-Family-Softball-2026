delete from public.bracket_picks where round > 4;
delete from public.actual_results where round > 4;

do $$
declare
  constraint_name text;
begin
  select conname into constraint_name
  from pg_constraint
  where conrelid = 'public.bracket_picks'::regclass
    and contype = 'c'
    and pg_get_constraintdef(oid) ilike '%round%'
  limit 1;

  if constraint_name is not null then
    execute format('alter table public.bracket_picks drop constraint %I', constraint_name);
  end if;
end $$;

alter table public.bracket_picks
  add constraint bracket_picks_round_1_to_4 check (round between 1 and 4);

do $$
declare
  constraint_name text;
begin
  select conname into constraint_name
  from pg_constraint
  where conrelid = 'public.actual_results'::regclass
    and contype = 'c'
    and pg_get_constraintdef(oid) ilike '%round%'
  limit 1;

  if constraint_name is not null then
    execute format('alter table public.actual_results drop constraint %I', constraint_name);
  end if;
end $$;

alter table public.actual_results
  add constraint actual_results_round_1_to_4 check (round between 1 and 4);
