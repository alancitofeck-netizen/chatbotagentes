-- Crons que solo llaman a Netlify cuando hay trabajo pendiente.
--
-- Problema (diciembre 2026, plan gratis de Netlify): en 13 días los crons
-- consumieron 18 GB-hora de funciones (≈180 de los 300 créditos del mes).
-- flush-conversation-buffers y process-cartera-imports llamaban a Netlify
-- cada minuto (unas 2.900 invocaciones por día) aunque casi nunca había nada
-- que procesar: cada llamada levanta una función de 1 GB que tarda ~1,5 s
-- solo en arrancar y preguntarle a la base si hay trabajo. Además, cada una
-- dejaba logs en Supabase (API + Postgres), que pasaron 1 GB de "log
-- ingestion" (el cupo del plan gratis).
--
-- Solución: la pregunta "¿hay trabajo?" se hace acá, en SQL, que es gratis.
-- Solo si hay algo pendiente se llama a Netlify.
--
--  * Un solo job por minuto (minute-tick) en vez de cuatro: hace los dos
--    chequeos de notificaciones (que ya eran SQL puro) y, solo si hace falta,
--    dispara flush-buffers y process-imports. Un job en vez de cuatro también
--    son cuatro veces menos líneas de log de pg_cron.
--  * sync-kpi-sheets: cada hora (antes 30 min) y solo si hay setters activos
--    con planilla.
--  * sync-google-calendar: cada 30 min (antes 15) y solo si hay calendarios
--    de Google conectados.
--  * policy / collection automations: solo si hay reglas habilitadas.
--  * run-automations, referral-followups y recompute-health-scores siguen
--    igual (horarios/diario): son pocas llamadas y sus condiciones dependen
--    de defaults del catálogo, no de una tabla fácil de chequear.
--
-- Las rutas de /api/cron no cambian: si se las llama, hacen lo mismo que
-- antes. Solo cambia cuándo se las llama.

create or replace function private.cron_call(p_path text, p_method text default 'get', p_secret text default 'cron_flush_buffers_bearer')
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_url text := (select value from private.app_config where key = 'app_base_url') || p_path;
  v_headers jsonb := jsonb_build_object(
    'Authorization', 'Bearer ' || (select decrypted_secret from vault.decrypted_secrets where name = p_secret),
    'Content-Type', 'application/json'
  );
begin
  if v_url is null then
    return;
  end if;
  if p_method = 'post' then
    perform net.http_post(url := v_url, headers := v_headers, timeout_milliseconds := 30000);
  else
    perform net.http_get(url := v_url, headers := v_headers, timeout_milliseconds := 30000);
  end if;
end;
$$;

revoke all on function private.cron_call(text, text, text) from public;

create or replace function private.minute_tick()
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.notifications_check_meeting_reminders();
  perform public.notifications_check_meeting_started();

  if exists (select 1 from public.conversation_buffers where status = 'pending' and flush_at <= now()) then
    perform private.cron_call('/api/cron/flush-buffers', 'get', 'cron_flush_buffers_bearer');
  end if;

  if exists (select 1 from public.import_jobs where status in ('queued', 'processing')) then
    perform private.cron_call('/api/cron/process-imports', 'get', 'cron_process_imports_bearer');
  end if;
end;
$$;

revoke all on function private.minute_tick() from public;

do $gate$
declare
  job record;
begin
  if to_regclass('private.app_config') is null then
    return;
  end if;
  if not exists (select 1 from private.app_config where key = 'environment' and value = 'production') then
    return;
  end if;

  -- Jobs que se reemplazan o se reprograman.
  for job in
    select jobname from cron.job
    where jobname in (
      'flush-conversation-buffers', 'process-cartera-imports',
      'notifications-meeting-reminders', 'notifications-meeting-started',
      'sync-kpi-sheets', 'sync-google-calendar',
      'policy-automations-check', 'collection-automations-check',
      'minute-tick'
    )
  loop
    perform cron.unschedule(job.jobname);
  end loop;

  perform cron.schedule('minute-tick', '* * * * *', $cmd$select private.minute_tick();$cmd$);

  perform cron.schedule('sync-kpi-sheets', '5 * * * *', $cmd$
    select private.cron_call('/api/cron/sync-kpis', 'get', 'cron_sync_kpis_bearer')
    where exists (select 1 from public.kpi_setters where status = 'active' and spreadsheet_id is not null);
  $cmd$);

  perform cron.schedule('sync-google-calendar', '*/30 * * * *', $cmd$
    select private.cron_call('/api/cron/sync-calendar', 'get', 'cron_sync_calendar_bearer')
    where exists (select 1 from public.integration_connections where provider = 'google_calendar' and status = 'active');
  $cmd$);

  perform cron.schedule('policy-automations-check', '0 * * * *', $cmd$
    select private.cron_call('/api/cron/policy-automations', 'post')
    where exists (select 1 from public.policy_automation_rules where enabled);
  $cmd$);

  perform cron.schedule('collection-automations-check', '15 * * * *', $cmd$
    select private.cron_call('/api/cron/collection-automations', 'post')
    where exists (select 1 from public.collection_automation_rules where enabled);
  $cmd$);
end
$gate$;
