#!/usr/bin/env bash
# Deja instaladas las herramientas de Postgres (pg_dump, pg_restore, psql) de la
# versión pedida, para que coincidan con la base. Uso: postgres-cliente.sh 17
set -euo pipefail
MAYOR="${1:?Falta la versión de Postgres (ej. 17).}"
[ -x "/usr/lib/postgresql/$MAYOR/bin/pg_dump" ] && exit 0
sudo apt-get install -y -qq postgresql-common > /dev/null
sudo /usr/share/postgresql-common/pgdg/apt.postgresql.org.sh -y > /dev/null
sudo apt-get install -y -qq "postgresql-client-$MAYOR" > /dev/null
