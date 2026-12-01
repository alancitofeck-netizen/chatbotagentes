-- Mudanza de Vercel a Netlify: los jobs de pg_cron dejan de apuntar a una URL
-- fija y bajan de frecuencia.
--
-- Por qué:
--  1. Todos los jobs que salen de la base llamaban a la URL fija
--     https://chatbotagentes.vercel.app/api/cron/... (ver
--     docs/mobile/cron-en-branches.md). Esa URL desaparece cuando se da de
--     baja Vercel. Ahora la URL base sale de private.app_config
--     (key = 'app_base_url'), así la próxima mudanza no requiere otra
--     migración. Esto implementa la "Opción B" de cron-en-branches.md: un
--     branch sin esa key no llama a ningún lado (url null → pg_net falla sin
--     efectos).
--  2. En el plan gratis de Netlify cada invocación consume créditos (300 por
--     mes, límite duro: al agotarse, el sitio queda pausado hasta el mes
--     siguiente). Con la cadencia anterior (flush cada 15 s + imports cada
--     10 s + KPIs y calendario cada 3 min) eran unas 460.000 invocaciones por
--     mes, muy por encima de ese cupo. Es el mismo problema que ya pausó el
--     deployment en Vercel Hobby (ver 0150_advisor_sheets_cron_15min.sql).
--     Nueva cadencia, en torno a 90.000 invocaciones por mes:
--       flush-conversation-buffers   15 s     → cada 1 min
--       process-cartera-imports      10 s     → cada 1 min
--       sync-kpi-sheets              3 min    → cada 30 min
--       sync-google-calendar         3 min    → cada 15 min
--       *-automations-check / referral-followups: sin cambios (horarios)
--  3. vercel.json se elimina, así que los 4 Vercel Cron diarios pasan acá.
--     flush-buffers, sync-kpis y process-imports ya tenían job propio (el de
--     Vercel era solo red de seguridad). recompute-health-scores solo existía
--     en vercel.json, así que se agrega como job diario (12:00 UTC, el mismo
--     horario que tenía).
--
-- Secretos: no cambian. Cada job sigue leyendo su Bearer de Vault con el
-- mismo nombre que ya usaba. recompute-health-scores usa
-- cron_flush_buffers_bearer, el mismo que ya usan los jobs horarios (todos
-- valen lo mismo que CRON_SECRET).
--
-- Dominio: https://www.growthlink.uk hoy apunta a Vercel y después de la
-- mudanza va a apuntar a Netlify. Con eso los crons siguen funcionando antes,
-- durante y después del cambio de DNS, sin ventana de corte.

do $gate$
declare
  job record;
begin
  -- Sólo producción programa jobs (ver docs/mobile/cron-en-branches.md).
  if to_regclass('private.app_config') is null then
    return;
  end if;
  if not exists (select 1 from private.app_config where key = 'environment' and value = 'production') then
    return;
  end if;

  insert into private.app_config (key, value)
  values ('app_base_url', 'https://www.growthlink.uk')
  on conflict (key) do nothing;

  for job in
    select * from (values
      -- (nombre, schedule, ruta, método, secreto de Vault)
      ('flush-conversation-buffers',   '* * * * *',    '/api/cron/flush-buffers',           'get',  'cron_flush_buffers_bearer'),
      ('process-cartera-imports',      '* * * * *',    '/api/cron/process-imports',         'get',  'cron_process_imports_bearer'),
      ('sync-kpi-sheets',              '*/30 * * * *', '/api/cron/sync-kpis',               'get',  'cron_sync_kpis_bearer'),
      ('sync-google-calendar',         '*/15 * * * *', '/api/cron/sync-calendar',           'get',  'cron_sync_calendar_bearer'),
      ('policy-automations-check',     '0 * * * *',    '/api/cron/policy-automations',      'post', 'cron_flush_buffers_bearer'),
      ('collection-automations-check', '15 * * * *',   '/api/cron/collection-automations',  'post', 'cron_flush_buffers_bearer'),
      ('run-automations-check',        '30 * * * *',   '/api/cron/run-automations',         'post', 'cron_flush_buffers_bearer'),
      ('referral-followups-check',     '0 * * * *',    '/api/cron/referral-followups',      'post', 'cron_flush_buffers_bearer'),
      ('recompute-health-scores',      '0 12 * * *',   '/api/cron/recompute-health-scores', 'get',  'cron_flush_buffers_bearer')
    ) as t(name, schedule, path, method, secret)
  loop
    if exists (select 1 from cron.job where jobname = job.name) then
      perform cron.unschedule(job.name);
    end if;

    perform cron.schedule(
      job.name,
      job.schedule,
      format(
        $cmd$
        select net.http_%s(
          url := (select value from private.app_config where key = 'app_base_url') || %L,
          headers := jsonb_build_object(
            'Authorization', 'Bearer ' || (select decrypted_secret from vault.decrypted_secrets where name = %L),
            'Content-Type', 'application/json'
          ),
          timeout_milliseconds := 30000
        );
        $cmd$,
        job.method, job.path, job.secret
      )
    );
  end loop;
end
$gate$;
