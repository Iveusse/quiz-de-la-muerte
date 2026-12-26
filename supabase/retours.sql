-- Retours des joueurs. Le site peut seulement en ajouter, jamais les lire.
create table muerte.reports (
  id bigint generated always as identity primary key,
  at timestamptz not null default now(),
  genre text not null check (genre in ('probleme', 'idee')),
  message text not null default '',
  infos jsonb,
  ecran text,
  traite boolean not null default false
);
create index reports_at on muerte.reports (at);
alter table muerte.reports enable row level security;

create function public.muerte_report(genre text, message text, infos jsonb, ecran text) returns boolean language plpgsql security definer set search_path = '' as $$
begin
  if muerte_report.genre is null or muerte_report.genre not in ('probleme', 'idee') or length(coalesce(muerte_report.message, '')) > 2000
    or length(coalesce(muerte_report.infos::text, '')) > 60000 or length(coalesce(muerte_report.ecran, '')) > 80000 then return false; end if;
  -- 200 par jour au plus : la clé du site est publique
  if (select count(*) from muerte.reports r where r.at > now() - interval '1 day') >= 200 then return false; end if;
  -- Au bout de 90 jours on garde le commentaire, plus l'écran ni les détails (prénoms, réponses)
  update muerte.reports r set ecran = null, infos = null where r.at < now() - interval '90 days' and (r.ecran is not null or r.infos is not null);
  insert into muerte.reports (genre, message, infos, ecran) values (muerte_report.genre, coalesce(muerte_report.message, ''), muerte_report.infos, muerte_report.ecran);
  return true;
end $$;
revoke all on function public.muerte_report(text, text, jsonb, text) from public, authenticated;
grant execute on function public.muerte_report(text, text, jsonb, text) to anon;
