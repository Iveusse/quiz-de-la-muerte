-- L'imposteur dans les compteurs. À lancer une fois, après compteurs.sql. Sans lui, le jeu marche mais ses parties ne sont pas comptées.
alter table muerte.games drop constraint games_game_check;
alter table muerte.games add constraint games_game_check check (game in ('quiz', 'bac', 'imposteur'));

create or replace function public.muerte_game(g uuid, jeu text, joueurs int, fini boolean) returns void language plpgsql security definer set search_path = '' as $$
begin
  if g is null or jeu is null or jeu not in ('quiz', 'bac', 'imposteur') or joueurs is null or joueurs not between 1 and 16 then return; end if;
  if not exists (select 1 from muerte.games where id = g) and (select count(*) from muerte.games where started_at > now() - interval '1 day') >= 2000 then return; end if;
  insert into muerte.games (id, game, players, finished_at) values (g, jeu, joueurs, case when fini then now() end)
  on conflict (id) do update set players = greatest(muerte.games.players, excluded.players), finished_at = coalesce(muerte.games.finished_at, excluded.finished_at);
end $$;

create or replace function public.muerte_stats() returns json language sql stable security definer set search_path = '' as $$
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
    'imposteur', (select count(*) from muerte.games where finished_at is not null and game = 'imposteur'),
    'lancees', (select count(*) from muerte.games),
    'joueurs_moyenne', (select round(avg(players), 1) from muerte.games where finished_at is not null)
  )
$$;
