-- Ménage automatique des retours, à lancer une fois dans la base, après retours.sql. Peut être relancé sans risque.
-- Chaque nuit à 3 h 17 (heure GMT), même si aucun retour n'arrive : on garde le commentaire, plus l'écran ni les détails (email, prénoms, réponses).
-- 89 jours et non 90 : le ménage passe une fois par jour, rien ne dépasse donc les 90 jours promis dans le formulaire.
create extension if not exists pg_cron with schema pg_catalog;

select cron.schedule('muerte-menage-retours', '17 3 * * *', $$
  update muerte.reports set ecran = null, infos = null
  where at < now() - interval '89 days' and (ecran is not null or infos is not null)
$$);

-- Vérifier les derniers passages :
--   select status, start_time from cron.job_run_details where jobid = (select jobid from cron.job where jobname = 'muerte-menage-retours') order by start_time desc limit 5;
-- Arrêter le ménage :
--   select cron.unschedule('muerte-menage-retours');
