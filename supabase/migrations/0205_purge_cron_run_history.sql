-- Limpieza diaria del historial de pg_cron.
--
-- cron.job_run_details guarda una fila por cada corrida de cada job y nunca se
-- borra solo. Con los jobs que corrían cada 10-15 segundos llegó a 1,43 GB de
-- una base de 1,5 GB (los datos reales ocupaban unos 85 MB), y eso impedía
-- entrar en el plan gratis de Supabase (500 MB). El 2026-12-01 se vació a mano
-- (truncate) antes de bajar de Pro a Free.
--
-- Este job borra todos los días lo que tenga más de 3 días. No toca ningún
-- dato del CRM: es solo el log de ejecuciones de los crons.
-- (net._http_response ya se limpia solo: pg_net lo poda cada 6 horas.)

do $$
begin
  if exists (select 1 from cron.job where jobname = 'purge-cron-run-history') then
    perform cron.unschedule('purge-cron-run-history');
  end if;
  perform cron.schedule(
    'purge-cron-run-history',
    '17 3 * * *',
    $cmd$delete from cron.job_run_details where end_time < now() - interval '3 days'$cmd$
  );
end
$$;
