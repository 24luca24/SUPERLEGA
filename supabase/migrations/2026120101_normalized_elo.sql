-- Preserve full precision: per-game averages are not rounded in the ledger.
alter table public.players alter column current_elo type numeric;
alter table public.players add column initial_elo numeric;
update public.players set initial_elo=100;
alter table public.players alter column initial_elo set not null;
alter table public.players add constraint initial_elo_nonnegative check (initial_elo>=0);

alter table public.elo_events
  alter column elo_before type numeric,
  alter column elo_after type numeric,
  alter column actual_delta type numeric,
  alter column total_requested_delta type numeric,
  alter column challenge_gap_before type numeric;
alter table public.elo_events add column normalized_performance_delta numeric;
update public.elo_events set normalized_performance_delta=performance_result_delta;
alter table public.elo_events alter column normalized_performance_delta set not null;

create index elo_events_player_idx on public.elo_events(player_id);
create view public.player_elo_totals with (security_invoker=true) as
  select player_id,count(*)::int as rating_matches,
    sum(performance_result_delta) as performance_total,sum(challenge_delta) as challenge_total
  from public.elo_events group by player_id;
revoke all on public.player_elo_totals from anon,authenticated;

-- The original roster has a fixed base of 100. Later entrants start below the
-- lowest active rating at admission; their base stays fixed during recalculation.
create function public.initialize_player_elo() returns trigger language plpgsql as $$
begin
  if new.initial_elo is null then
    perform pg_advisory_xact_lock(731809);
    select greatest(0,coalesce(min(current_elo)-10,100)) into new.initial_elo
      from public.players where active;
    new.current_elo:=new.initial_elo;
  end if;
  return new;
end;
$$;
create trigger initialize_player_elo before insert on public.players
  for each row execute function public.initialize_player_elo();
