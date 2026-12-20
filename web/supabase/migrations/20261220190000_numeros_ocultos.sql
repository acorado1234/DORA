-- =====================================================================
-- "Aquí nadie ve tu número", también desde la base (20 dic 2026, ítem s59-1).
--
-- Hasta hoy los teléfonos se ocultaban y los chats se frenaban solo en la app
-- (web/src/dominio/contacto.ts). Quien le hablara directo a la base con su
-- sesión podía publicar un número o un grupo. Ahora la base hace lo mismo:
--
--   · Un teléfono se cambia por "[número oculto]". Los años ("2026-2027") y
--     los números dentro de un enlace quedan igual.
--   · Un chat o un grupo (WhatsApp, Telegram, Discord) no entra: sale el mismo
--     mensaje amable de la app.
--
-- Las expresiones son las de contacto.ts. Si cambia una, cambia la otra: lo
-- vigila supabase/pruebas/numeros-ocultos.test.ts con una sola lista de casos.
-- Van escritas sin \s, \d, \w ni \y porque en Postgres no abarcan lo mismo
-- que en la app.
--
-- No aplica hacia atrás: lo ya publicado no se toca. Solo agrega funciones y
-- disparadores. Segura en vivo.
-- =====================================================================

-- ===== las reglas =====================================================
create or replace function public.ocultar_en_tramo(p_tramo text) returns text
  language plpgsql immutable strict set search_path = '' as $$
declare
  separador constant text := '[\t\n\v\f\r \u00a0\u1680\u2000-\u200a\u2028\u2029\u202f\u205f\u3000\ufeff.-]?';
  internacional constant text := '\+[0-9](?:' || separador || '[0-9]){7,14}';
  de_guatemala constant text := '(?<![0-9])(?:\+?502' || separador || ')?[2-7][0-9]{3}' || separador || '[0-9]{4}(?![0-9])';
  dos_anios constant text := '^(?:19|20)[0-9]{2}' || separador || '(?:19|20)[0-9]{2}$';
  oculto constant text := '[número oculto]';
  sin_internacionales constant text := regexp_replace(p_tramo, internacional, oculto, 'g');
begin
  return (
    select string_agg(
      resto.parte || case when numero.hallado[1] ~ dos_anios then numero.hallado[1] when numero.hallado is null then '' else oculto end,
      '' order by resto.n)
    from regexp_split_to_table(sin_internacionales, de_guatemala) with ordinality as resto(parte, n)
    left join regexp_matches(sin_internacionales, de_guatemala, 'g') with ordinality as numero(hallado, n) using (n)
  );
end;
$$;
comment on function public.ocultar_en_tramo(text) is 'Cambia cada teléfono por [número oculto] en un texto sin enlaces. La usa ocultar_numeros().';

create or replace function public.ocultar_numeros(p_texto text) returns text
  language plpgsql immutable strict set search_path = '' as $$
declare
  sin_espacios constant text := '[^\t\n\v\f\r \u00a0\u1680\u2000-\u200a\u2028\u2029\u202f\u205f\u3000\ufeff]';
  enlaces constant text := '(?:https?://|www\.)' || sin_espacios || '+'
    || '|(?<![A-Za-z0-9_])[A-Za-z0-9_][A-Za-z0-9_-]*\.[a-z]{2,}/' || sin_espacios || '*';
begin
  return (
    select string_agg(public.ocultar_en_tramo(tramo.parte) || coalesce(enlace.hallado[1], ''), '' order by tramo.n)
    from regexp_split_to_table(p_texto, enlaces, 'i') with ordinality as tramo(parte, n)
    left join regexp_matches(p_texto, enlaces, 'gi') with ordinality as enlace(hallado, n) using (n)
  );
end;
$$;
comment on function public.ocultar_numeros(text) is 'Cambia cada teléfono por [número oculto]; los enlaces quedan intactos. Igual que ocultarNumeros() en web/src/dominio/contacto.ts.';

create or replace function public.chat_en_texto(p_texto text) returns text
  language sql immutable strict set search_path = '' as $$
  select case
    when p_texto ~* '(?<![A-Za-z0-9_])(?:chat\.whatsapp\.com|whatsapp\.com/(?:channel|invite)|t\.me|telegram\.(?:me|dog)|discord\.gg|discord\.com/invite)(?![A-Za-z0-9_])' then 'grupo'
    when p_texto ~* '(?<![A-Za-z0-9_])(?:wa\.me|api\.whatsapp\.com)(?![A-Za-z0-9_])' then 'telefono'
  end
$$;
comment on function public.chat_en_texto(text) is '¿El texto manda a un grupo o a un chat directo? grupo, telefono o null. Igual que buscarChatEnEnlace() en web/src/dominio/contacto.ts.';

create or replace function public.frenar_chat(p_texto text) returns void
  language plpgsql immutable set search_path = '' as $$
begin
  case public.chat_en_texto(p_texto)
    when 'grupo' then
      raise exception 'Aquí nadie ve tu número, y en un grupo de chat todos lo ven. Juntá a tu gente aquí: el muro es solo de ustedes.';
    when 'telefono' then
      raise exception 'Aquí nadie ve tu número: así nadie queda expuesto. Quitalo y seguí la plática aquí en DORA.';
    else null;
  end case;
end;
$$;
comment on function public.frenar_chat(text) is 'Frena con el mensaje amable de la app si el texto manda a un chat o a un grupo.';

create or replace function public.texto_publicable(p_texto text) returns text
  language plpgsql immutable set search_path = '' as $$
begin
  perform public.frenar_chat(p_texto);
  return public.ocultar_numeros(p_texto);
end;
$$;
comment on function public.texto_publicable(text) is 'El texto como se guarda: frena un chat y oculta los teléfonos.';

-- ===== donde se aplican ===============================================
create or replace function public.cuidar_textos_publicacion() returns trigger
  language plpgsql security definer set search_path = '' as $$
begin
  new.titulo := public.texto_publicable(new.titulo);
  new.texto := public.texto_publicable(new.texto);
  perform public.frenar_chat(new.enlace);
  return new;
end;
$$;

create or replace function public.cuidar_textos_comunidad() returns trigger
  language plpgsql security definer set search_path = '' as $$
begin
  new.nombre := public.texto_publicable(new.nombre);
  new.descripcion := public.texto_publicable(new.descripcion);
  return new;
end;
$$;

create or replace function public.cuidar_textos_evento() returns trigger
  language plpgsql security definer set search_path = '' as $$
begin
  new.titulo := public.texto_publicable(new.titulo);
  new.descripcion := public.texto_publicable(new.descripcion);
  new.proposito := public.texto_publicable(new.proposito);
  new.lugar := public.texto_publicable(new.lugar);
  return new;
end;
$$;

revoke execute on function
  public.ocultar_en_tramo(text), public.ocultar_numeros(text), public.chat_en_texto(text),
  public.frenar_chat(text), public.texto_publicable(text),
  public.cuidar_textos_publicacion(), public.cuidar_textos_comunidad(), public.cuidar_textos_evento()
from public, anon, authenticated;

create trigger publicaciones_cuidar_textos
  before insert or update of titulo, texto, enlace on public.publicaciones
  for each row execute function public.cuidar_textos_publicacion();

create trigger comunidades_cuidar_textos
  before insert or update of nombre, descripcion on public.comunidades
  for each row execute function public.cuidar_textos_comunidad();

create trigger eventos_cuidar_textos
  before insert or update of titulo, descripcion, proposito, lugar on public.eventos
  for each row execute function public.cuidar_textos_evento();
