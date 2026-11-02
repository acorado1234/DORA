#!/usr/bin/env bash
# Cuántas filas tiene cada tabla de public y dora_ci, una por línea: "esquema.tabla<TAB>filas".
# Sirve para comprobar que una copia restaurada quedó completa. Uso: contar-filas.sh URL
set -euo pipefail
URL="${1:?Falta la dirección de la base.}"
psql "$URL" -tA -F $'\t' -v ON_ERROR_STOP=1 <<'SQL' | sed '/^$/d' | sort
select format('select %L, count(*) from %I.%I', n.nspname || '.' || c.relname, n.nspname, c.relname)
from pg_class c join pg_namespace n on n.oid = c.relnamespace
where c.relkind in ('r', 'p') and n.nspname in ('public', 'dora_ci')
\gexec
SQL
