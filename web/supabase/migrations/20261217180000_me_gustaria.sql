-- =====================================================================
-- "Me gustaría" · base (17 dic 2026, ítem s55-1): cuántas personas quieren
-- lo mismo en una zona, sin mostrar quiénes.
--
--   · Tabla quereres: una fila por persona, idea y zona. La idea es un id
--     del catálogo (web/src/dominio/ideas.ts; la app ignora los que no
--     están) y la zona sale de la misma lista cerrada que tu zona.
--   · Cada quien ve, agrega y quita SOLO lo suyo. Agregar pide 18+.
--   · Vale 30 días. Hasta 10 por persona; al agregar, lo suyo ya vencido
--     se va solo, así se puede volver a marcar.
--   · quereres_por_zona(zona) da solo números, y solo desde 3 personas
--     distintas 18+: con menos no dice nada. Nunca devuelve personas.
--   · Si la cuenta se borra, se va con ella (cascada desde perfiles).
--
-- No arma nada: los mínimos, los lugares y la revisión siguen igual.
-- Solo agrega una tabla y dos funciones. No toca datos. Segura en vivo.
-- =====================================================================

create table public.quereres (
  perfil_id uuid not null default auth.uid() references public.perfiles (id) on delete cascade,
  idea      text not null check (idea ~ '^[a-z0-9-]{1,60}$'),
  zona      text not null,
  creado    timestamptz not null default now(),
  primary key (perfil_id, idea, zona),
  constraint quereres_zona_valida check (zona in (
    'Zona 1','Zona 2','Zona 3','Zona 4','Zona 5','Zona 6','Zona 7','Zona 8','Zona 9',
    'Zona 10','Zona 11','Zona 12','Zona 13','Zona 14','Zona 15','Zona 16','Zona 17','Zona 18',
    'Mixco','Villa Nueva','San Miguel Petapa','Santa Catarina Pinula','Antigua'
  ))
);
comment on table public.quereres is '"Me gustaría": lo que cada persona 18+ querría hacer en una zona (30 días). Cada quien solo lo suyo; hacia afuera solo salen conteos desde 3 personas (quereres_por_zona).';
create index quereres_zona_creado_idx on public.quereres (zona, creado);

alter table public.quereres enable row level security;
revoke all on public.quereres from anon, authenticated;
grant select, delete on public.quereres to authenticated;
grant insert (idea, zona) on public.quereres to authenticated;

create policy quereres_ver on public.quereres for select to authenticated
  using (perfil_id = (select auth.uid()));
create policy quereres_agregar on public.quereres for insert to authenticated
  with check (perfil_id = (select auth.uid()) and public.es_adulto((select auth.uid())));
create policy quereres_quitar on public.quereres for delete to authenticated
  using (perfil_id = (select auth.uid()));

-- Quita lo vencido de esa persona y no deja pasar de 10. Aparta su perfil
-- mientras cuenta, para que dos toques a la vez no se salten el tope.
create or replace function public.tope_de_quereres() returns trigger
  language plpgsql security definer set search_path = '' as $$
begin
  perform 1 from public.perfiles where id = new.perfil_id for no key update;
  delete from public.quereres where perfil_id = new.perfil_id and creado <= now() - interval '30 days';
  if (select count(*) from public.quereres where perfil_id = new.perfil_id) >= 10 then
    raise exception 'Ya marcaste 10. Quitá una para agregar otra.';
  end if;
  return new;
end $$;
revoke execute on function public.tope_de_quereres() from public, anon, authenticated;

create trigger quereres_tope
  before insert on public.quereres
  for each row execute function public.tope_de_quereres();

create or replace function public.quereres_por_zona(p_zona text)
  returns table (idea text, cuantos integer)
  language sql stable security definer set search_path = '' as $$
  select q.idea, count(*)::integer
  from public.quereres q
  where q.zona = p_zona
    and q.creado > now() - interval '30 days'
    and public.es_adulto((select auth.uid()))
    and public.es_adulto(q.perfil_id)
  group by q.idea
  having count(*) >= 3
  order by count(*) desc, q.idea
$$;
comment on function public.quereres_por_zona(text) is 'Cuántas personas 18+ marcaron cada idea en esa zona en los últimos 30 días, solo si son 3 o más. Nunca quiénes. A quien no es 18+ no le devuelve nada.';

revoke execute on function public.quereres_por_zona(text) from public, anon;
grant execute on function public.quereres_por_zona(text) to authenticated;
