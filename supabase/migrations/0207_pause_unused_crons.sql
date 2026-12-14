-- Pausa de los crons de módulos que hoy no se usan (diciembre 2026).
--
-- Según el dueño, del CRM hoy se usan solo las mini apps (que guardan leads
-- desde la API pública, sin crons) y el sistema de referidos. Estos jobs
-- corrían igual y gastaban créditos de Netlify y cupo de logs de Supabase:
--
--   sync-google-calendar           sincronización de Google Calendar
--   sync-kpi-sheets                KPIs desde planillas de setters
--   policy-automations-check       automatizaciones de pólizas
--   collection-automations-check   automatizaciones de cobranza
--   run-automations-check          automatizaciones de cumpleaños/aniversarios
--   recompute-health-scores        puntaje de salud de clientes
--   notifications-unanswered-conversations  avisos del inbox (sin uso)
--
-- Se mantienen:
--   minute-tick                    recordatorios de reuniones + agente/imports
--                                  solo si hay trabajo (0206), costo ~0
--   referral-followups-check       seguimientos del sistema de referidos
--   notifications-stale-leads      aviso de leads sin atender (SQL puro)
--   purge-cron-run-history         limpieza del historial de pg_cron (0205)
--
-- Para reactivar un módulo: volver a programar su job con la definición de
-- 0206 (calendario, KPIs, pólizas, cobranza) o 0203 (el resto).

do $gate$
declare
  job record;
begin
  for job in
    select jobname from cron.job
    where jobname in (
      'sync-google-calendar', 'sync-kpi-sheets',
      'policy-automations-check', 'collection-automations-check',
      'run-automations-check', 'recompute-health-scores',
      'notifications-unanswered-conversations'
    )
  loop
    perform cron.unschedule(job.jobname);
  end loop;
end
$gate$;
