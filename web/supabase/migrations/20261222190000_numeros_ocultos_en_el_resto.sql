-- =====================================================================
-- "Aquí nadie ve tu número", también en lo que faltaba (22 dic 2026, ítem s62-2).
--
-- s59-1 puso la regla en la base para el muro, las comunidades y las ganas.
-- Quedaban afuera tres campos que solo cuidaba la app:
--
--   · El punto de encuentro (puntos_encuentro.texto): un teléfono sale como
--     "[número oculto]" y un chat o un grupo frena (texto_publicable).
--   · Lo que hace falta (eventos_hace_falta.cosa): ya no aceptaba números ni
--     enlaces; le faltaba frenar grupos que su revisión no pescaba
--     (discord.gg, telegram.dog). Se le suma solo eso (frenar_chat).
--   · El enlace de un virtual (eventos_enlaces.url): frena chats y grupos con
--     las mismas excepciones que la app (frenar_chat). Los números dentro de
--     un enlace (Zoom, Meet) no son teléfonos: el enlace queda igual.
--
-- La app y la base siguen la misma lista de casos (web/src/dominio/contacto.casos.ts),
-- la vigila supabase/pruebas/numeros-ocultos-en-el-resto.test.ts.
--
-- No aplica hacia atrás: lo ya guardado no se toca. Solo agrega funciones y
-- disparadores. Segura en vivo.
-- =====================================================================

create or replace function public.cuidar_punto_encuentro() returns trigger
  language plpgsql security definer set search_path = '' as $$
begin
  new.texto := public.texto_publicable(new.texto);
  return new;
end;
$$;

create or replace function public.cuidar_lo_que_hace_falta() returns trigger
  language plpgsql security definer set search_path = '' as $$
begin
  perform public.frenar_chat(new.cosa);
  return new;
end;
$$;

create or replace function public.cuidar_enlace_virtual() returns trigger
  language plpgsql security definer set search_path = '' as $$
begin
  perform public.frenar_chat(new.url);
  return new;
end;
$$;

revoke execute on function
  public.cuidar_punto_encuentro(), public.cuidar_lo_que_hace_falta(), public.cuidar_enlace_virtual()
from public, anon, authenticated;

create trigger puntos_encuentro_cuidar_texto
  before insert or update of texto on public.puntos_encuentro
  for each row execute function public.cuidar_punto_encuentro();

create trigger eventos_hace_falta_cuidar_cosa
  before insert or update of cosa on public.eventos_hace_falta
  for each row execute function public.cuidar_lo_que_hace_falta();

create trigger eventos_enlaces_cuidar_url
  before insert or update of url on public.eventos_enlaces
  for each row execute function public.cuidar_enlace_virtual();
