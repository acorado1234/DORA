-- =====================================================================
-- "Seguí mi encuentro" (1/2): la base del enlace para quien te cuida (s66-1).
--
-- Quien va a unas ganas en persona crea un enlace para mandarle a alguien de
-- confianza (por su propio WhatsApp). Quien lo abre, sin cuenta, ve solo:
-- primer nombre e inicial, título, lugar del catálogo (nombre y dirección),
-- hora de inicio y fin, y si ya llegó o ya dijo que está en casa.
--   · DORA guarda un código que vence, no el contacto ni el mensaje. Del
--     código solo queda su hash: ni la base puede rearmar el enlace.
--   · El código lo hace la base (dos uuid al azar = 64 letras); la app no
--     inserta filas, solo llama crear_seguimiento.
--   · Un enlace vigente por persona y encuentro: crear otro revoca el anterior.
--   · Solo cuentas 18+ (una de estudiante no crea).
--   · Vence 3 h después del fin. Revocado, vencido o inventado: nada.
--   · Nunca: ubicación, otras personas, seña, punto de encuentro ni salida
--     temprana.
--
-- Solo agrega una tabla y tres funciones. No toca datos. Segura en vivo.
-- =====================================================================

create table public.seguimientos (
  codigo_hash text primary key check (codigo_hash ~ '^[0-9a-f]{64}$'),
  evento_id   uuid not null references public.eventos (id) on delete cascade,
  perfil_id   uuid not null default auth.uid() references public.perfiles (id) on delete cascade,
  expira_en   timestamptz not null,
  revocado    boolean not null default false,
  creado      timestamptz not null default now()
);
comment on table public.seguimientos is '"Seguí mi encuentro": código que vence (solo su hash) para que alguien de confianza vea si llegué y si ya estoy en casa. Ni contacto ni mensaje.';

create unique index seguimientos_uno_vigente on public.seguimientos (perfil_id, evento_id) where not revocado;

alter table public.seguimientos enable row level security;
revoke all on public.seguimientos from anon, authenticated;
grant select (evento_id, perfil_id, expira_en, revocado, creado) on public.seguimientos to authenticated;
grant update (revocado) on public.seguimientos to authenticated;

create policy seguimientos_ver on public.seguimientos for select to authenticated using (perfil_id = (select auth.uid()));
-- Revocar sí; volver a activar, no.
create policy seguimientos_revocar on public.seguimientos for update to authenticated
  using (perfil_id = (select auth.uid())) with check (perfil_id = (select auth.uid()) and revocado);

-- El hash del código: lo único que se guarda.
create or replace function public.hash_de_seguimiento(p_codigo text) returns text
  language sql immutable set search_path = '' as $$
  select encode(sha256(convert_to(p_codigo, 'UTF8')), 'hex')
$$;

-- Crea el enlace de quien tiene sesión para unas ganas en persona a las que va (u organiza)
-- y devuelve el código una sola vez. Revoca el que tuviera vigente.
create or replace function public.crear_seguimiento(p_evento uuid) returns text
  language plpgsql volatile security definer set search_path = '' as $$
declare
  v_yo     uuid := auth.uid();
  v_expira timestamptz;
  v_codigo text;
begin
  if v_yo is null or not public.es_adulto(v_yo) then
    raise exception 'Solo una cuenta 18+ puede compartir su encuentro.';
  end if;
  select e.inicia_en + make_interval(mins => e.duracion_min) + interval '3 hours' into v_expira
  from public.eventos e
  where e.id = p_evento and e.modalidad = 'presencial' and not e.cancelado
    and e.revision in ('no_requiere','aprobada')
    and (e.organizador_id = v_yo
         or exists (select 1 from public.inscripciones i where i.evento_id = e.id and i.perfil_id = v_yo));
  if v_expira is null or v_expira <= now() then
    raise exception 'Solo se comparte un encuentro en persona al que vas y que no terminó hace más de 3 h.';
  end if;
  update public.seguimientos set revocado = true where perfil_id = v_yo and evento_id = p_evento and not revocado;
  v_codigo := replace(gen_random_uuid()::text, '-', '') || replace(gen_random_uuid()::text, '-', '');
  insert into public.seguimientos (codigo_hash, evento_id, perfil_id, expira_en)
  values (public.hash_de_seguimiento(v_codigo), p_evento, v_yo, v_expira);
  return v_codigo;
end;
$$;

-- Lo único que ve quien abre el enlace, sin cuenta. estado: no_llego | llego | en_casa.
create or replace function public.leer_seguimiento(p_codigo text)
  returns table (nombre text, titulo text, lugar text, direccion text, inicia_en timestamptz, termina_en timestamptz,
                 estado text, hora timestamptz)
  language sql stable security definer set search_path = '' as $$
  select public.nombre_con_inicial(p.nombre), e.titulo, l.nombre, l.direccion,
         e.inicia_en, e.inicia_en + make_interval(mins => e.duracion_min),
         case when t.creado is not null then 'en_casa' when ll.creada is not null then 'llego' else 'no_llego' end,
         coalesce(t.creado, ll.creada)
  from public.seguimientos s
  join public.eventos e on e.id = s.evento_id
  join public.perfiles p on p.id = s.perfil_id
  join public.lugares l on l.id = e.lugar_id
  left join public.llegadas ll on ll.evento_id = s.evento_id and ll.perfil_id = s.perfil_id
  left join public.todo_bien t on t.evento_id = s.evento_id and t.perfil_id = s.perfil_id and t.bien
  where p_codigo ~ '^[0-9a-f]{64}$'
    and s.codigo_hash = public.hash_de_seguimiento(p_codigo)
    and not s.revocado
    and now() < s.expira_en
    and now() < e.inicia_en + make_interval(mins => e.duracion_min) + interval '3 hours'
    and e.modalidad = 'presencial' and not e.cancelado
    and (e.organizador_id = s.perfil_id
         or exists (select 1 from public.inscripciones i where i.evento_id = e.id and i.perfil_id = s.perfil_id))
$$;

revoke execute on function public.hash_de_seguimiento(text), public.crear_seguimiento(uuid), public.leer_seguimiento(text) from public, anon, authenticated;
grant execute on function public.crear_seguimiento(uuid) to authenticated;
grant execute on function public.leer_seguimiento(text) to anon, authenticated;
