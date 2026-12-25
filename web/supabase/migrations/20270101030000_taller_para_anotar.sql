-- =====================================================================
-- "Ganas del taller" (2/2) · s69-2, 25 dic 2026.
--
-- Quien crea su perfil después de abrir /taller/CODIGO tiene que anotar
-- 'taller' con su taller_id, pero no puede leer talleres (solo admin).
-- taller_para_anotar() le da el id de un taller activo a partir de su
-- código, y nada más: ni nombre de quién lo creó ni conteos. El código ya
-- es lo que se comparte en el taller, así que no revela nada nuevo.
--
-- Solo agrega una función. No toca datos. Segura en vivo.
-- =====================================================================

create or replace function public.taller_para_anotar(p_codigo text)
  returns uuid
  language sql stable security definer set search_path = '' as $$
  select t.id from public.talleres t where t.codigo = upper(btrim(p_codigo)) and t.activo;
$$;
comment on function public.taller_para_anotar(text) is 'El id de un taller activo por su código, para anotar de dónde llegó un perfil nuevo. Si no hay, null.';

revoke execute on function public.taller_para_anotar(text) from public, anon;
grant execute on function public.taller_para_anotar(text) to authenticated;
