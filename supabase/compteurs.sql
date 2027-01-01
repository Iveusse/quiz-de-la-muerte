-- Compteurs des Jeux de la muerte. Schéma séparé et non exposé : le site ne passe que par les 3 fonctions ci-dessous.
create schema if not exists muerte;
revoke all on schema muerte from public, anon, authenticated;

create table muerte.visits (
  visitor uuid not null,
  day date not null default (now() at time zone 'Europe/Paris')::date,
  primary key (visitor, day)
);
create index visits_day on muerte.visits (day);
create table muerte.games (
  id uuid primary key,
  game text not null check (game in ('quiz', 'bac')),
  players smallint not null check (players between 1 and 16),
  started_at timestamptz not null default now(),
  finished_at timestamptz
);
create index games_started on muerte.games (started_at);
alter table muerte.visits enable row level security;
alter table muerte.games enable row level security;

-- Plafonds par jour : la clé du site est publique, on évite qu'un plaisantin remplisse la base
create function public.muerte_visit(v uuid) returns void language plpgsql security definer set search_path = '' as $$
begin
  if v is null or (select count(*) from muerte.visits where day = (now() at time zone 'Europe/Paris')::date) >= 5000 then return; end if;
  insert into muerte.visits (visitor) values (v) on conflict do nothing;
end $$;

create function public.muerte_game(g uuid, jeu text, joueurs int, fini boolean) returns void language plpgsql security definer set search_path = '' as $$
begin
  if g is null or jeu is null or jeu not in ('quiz', 'bac') or joueurs is null or joueurs not between 1 and 16 then return; end if;
  if not exists (select 1 from muerte.games where id = g) and (select count(*) from muerte.games where started_at > now() - interval '1 day') >= 2000 then return; end if;
  insert into muerte.games (id, game, players, finished_at) values (g, jeu, joueurs, case when fini then now() end)
  on conflict (id) do update set players = greatest(muerte.games.players, excluded.players), finished_at = coalesce(muerte.games.finished_at, excluded.finished_at);
end $$;

create function public.muerte_stats() returns json language sql stable security definer set search_path = '' as $$
  with d as (select (now() at time zone 'Europe/Paris')::date as t)
  select json_build_object(
    'visiteurs', (select count(distinct visitor) from muerte.visits),
    'visiteurs_jour', (select count(*) from muerte.visits, d where day = d.t),
    'visiteurs_7j', (select count(distinct visitor) from muerte.visits, d where day > d.t - 7),
    'finies', (select count(*) from muerte.games where finished_at is not null),
    'finies_jour', (select count(*) from muerte.games, d where (finished_at at time zone 'Europe/Paris')::date = d.t),
    'finies_7j', (select count(*) from muerte.games, d where (finished_at at time zone 'Europe/Paris')::date > d.t - 7),
    'quiz', (select count(*) from muerte.games where finished_at is not null and game = 'quiz'),
    'bac', (select count(*) from muerte.games where finished_at is not null and game = 'bac'),
    'lancees', (select count(*) from muerte.games),
    'joueurs_moyenne', (select round(avg(players), 1) from muerte.games where finished_at is not null)
  )
$$;

revoke all on function public.muerte_visit(uuid), public.muerte_game(uuid, text, int, boolean), public.muerte_stats() from public, authenticated;
grant execute on function public.muerte_visit(uuid), public.muerte_game(uuid, text, int, boolean), public.muerte_stats() to anon;
