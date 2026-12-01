-- 2FA exigido también en la base, no solo en la app.
--
-- Problema: el 2FA (src/lib/profile/actions.ts) solo se chequeaba en el
-- middleware de Next.js. Las políticas de RLS miran auth.uid() pero no el
-- nivel de autenticación, así que alguien con la contraseña de una cuenta con
-- 2FA podía iniciar sesión directo contra la API de Supabase con la anon key
-- (que es pública) y leer o escribir los datos de su workspace sin pasar el
-- segundo factor.
--
-- Solución: el patrón que documenta Supabase para "enforce MFA". Se agrega una
-- política RESTRICTIVE a cada tabla con RLS de public y core. Una política
-- restrictive se combina con AND con las permisivas que ya existen, así que no
-- abre nada nuevo: solo agrega la condición de que, si el usuario tiene algún
-- factor verificado, el token tiene que ser aal2. Para quien nunca activó 2FA
-- no cambia nada (aal1 alcanza).
--
-- No afecta a:
--  - service_role (bypassea RLS: webhooks, crons, jobs).
--  - anon (la política es solo para el rol authenticated).
--  - funciones SECURITY DEFINER (bypassean RLS por diseño). Ver nota al final.
--
-- Tablas nuevas: esta migración cubre las tablas que existen hoy. Toda tabla
-- nueva con RLS tiene que llevar la misma política:
--   create policy mfa_required on <tabla> as restrictive for all to authenticated
--     using ((select public.mfa_satisfied())) with check ((select public.mfa_satisfied()));

create or replace function public.mfa_satisfied()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(auth.jwt() ->> 'aal', 'aal1') = 'aal2'
      or not exists (
        select 1
        from auth.mfa_factors f
        where f.user_id = auth.uid()
          and f.status = 'verified'
      );
$$;

comment on function public.mfa_satisfied() is
  'true si la sesión actual cumple el 2FA: o está en aal2, o el usuario no tiene ningún factor verificado. Usada por las políticas restrictive mfa_required (0204).';

revoke all on function public.mfa_satisfied() from public, anon;
grant execute on function public.mfa_satisfied() to authenticated, service_role;

do $$
declare
  t record;
begin
  for t in
    select n.nspname as schema_name, c.relname as table_name
    from pg_class c
    join pg_namespace n on n.oid = c.relnamespace
    where c.relkind in ('r', 'p')
      and c.relrowsecurity
      and n.nspname in ('public', 'core')
  loop
    execute format('drop policy if exists mfa_required on %I.%I', t.schema_name, t.table_name);
    execute format(
      'create policy mfa_required on %I.%I as restrictive for all to authenticated '
      'using ((select public.mfa_satisfied())) with check ((select public.mfa_satisfied()))',
      t.schema_name, t.table_name
    );
  end loop;
end
$$;

-- Archivos (avatares, documentos, adjuntos, etc.). Va aparte y tolera que el
-- rol de la migración no pueda crear políticas sobre storage.objects, para no
-- trabar el resto.
do $$
begin
  execute 'drop policy if exists mfa_required on storage.objects';
  execute 'create policy mfa_required on storage.objects as restrictive for all to authenticated '
          'using ((select public.mfa_satisfied())) with check ((select public.mfa_satisfied()))';
exception
  when insufficient_privilege or undefined_table then
    raise notice 'mfa_required no se pudo crear en storage.objects: %', sqlerrm;
end
$$;

-- Nota: las funciones SECURITY DEFINER que se llaman por RPC no pasan por RLS,
-- así que esta migración no las cubre. Las que exponen datos de un workspace
-- deberían chequear public.mfa_satisfied() por su cuenta; queda como
-- pendiente revisarlas una por una.
