#!/usr/bin/env bash
# PROBAR LA RESTAURACIÓN: restaura una copia (la carpeta que deja respaldar.sh)
# en una base VACÍA de prueba y comprueba que cada tabla quedó con sus filas.
# Una copia que nunca se restauró no cuenta como respaldo (docs/RESPALDO.md).
#
# Uso: probar-restauracion.sh CARPETA_DE_LA_COPIA URL_DE_UNA_BASE_VACIA
# Nunca apuntar la segunda dirección a la base real de DORA.
set -euo pipefail
COPIA="${1:?Falta la carpeta de la copia.}"
DESTINO="${2:?Falta la dirección de la base vacía de prueba.}"
AQUI="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"

if [ "$(psql "$DESTINO" -tA -c "select count(*) from pg_tables where schemaname = 'public'")" != "0" ]; then
  echo "La base de prueba no está vacía: no restauro encima de nada."; exit 1
fi

# Lo mínimo de Supabase que la copia necesita: roles, auth.users y auth.uid().
psql "$DESTINO" -v ON_ERROR_STOP=1 -q <<'SQL'
do $$ begin
  if not exists (select 1 from pg_roles where rolname = 'anon') then create role anon nologin; end if;
  if not exists (select 1 from pg_roles where rolname = 'authenticated') then create role authenticated nologin; end if;
  if not exists (select 1 from pg_roles where rolname = 'service_role') then create role service_role nologin; end if;
end $$;
create schema if not exists auth;
create table auth.users (id uuid primary key, email text, created_at timestamptz);
create function auth.uid() returns uuid language sql stable as
  $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
SQL
psql "$DESTINO" -v ON_ERROR_STOP=1 -q -c "\copy auth.users (id, email, created_at) from '$COPIA/cuentas.csv' with (format csv, header)"

# El esquema public ya existe en cualquier base: ese aviso no cuenta como error.
pg_restore --no-owner --no-privileges --dbname="$DESTINO" "$COPIA/dora.dump" 2> "$COPIA/restauracion.log" || true
if grep -v 'schema "public" already exists' "$COPIA/restauracion.log" | grep -qE 'error:|ERROR'; then
  echo "La copia no se restauró limpia:"; grep -E 'error:|ERROR' "$COPIA/restauracion.log" | head -20; exit 1
fi

"$AQUI/contar-filas.sh" "$DESTINO" > "$COPIA/conteos-restaurada.tsv"
if cmp -s "$COPIA/conteos-restaurada.tsv" "$COPIA/conteos-antes.tsv" || cmp -s "$COPIA/conteos-restaurada.tsv" "$COPIA/conteos-despues.tsv"; then
  echo "Restauración probada: $(wc -l < "$COPIA/conteos-restaurada.tsv") tablas con todas sus filas."
else
  echo "La copia restaurada no tiene las mismas filas que la base:"; diff "$COPIA/conteos-antes.tsv" "$COPIA/conteos-restaurada.tsv" || true; exit 1
fi
