#!/usr/bin/env bash
# RESPALDAR: saca una copia de la base de DORA y la deja cifrada (docs/RESPALDO.md).
#
# Copia el esquema public (todas las tablas de la app, con su estructura y sus
# filas) y dora_ci, más id y correo de cada cuenta (auth.users) para poder
# enlazar los perfiles al restaurar. Cuenta las filas de cada tabla para
# comprobar después que la copia se restaura completa.
#
# Variables: SUPABASE_DB_URL (la base), RESPALDO_CLAVE (frase para cifrar),
#            SALIDA (carpeta donde queda todo).
# Deja:  $SALIDA/dora-<fecha>.tar.gpg  → la copia cifrada (lo único que se guarda)
#        $SALIDA/copia/                → la copia sin cifrar, solo para probarla aquí
#        $SALIDA/mayor                 → versión de Postgres de la base (ej. 17)
set -euo pipefail

: "${SUPABASE_DB_URL:?Falta el secreto SUPABASE_DB_URL (docs/FUSION.md).}"
: "${RESPALDO_CLAVE:?Falta el secreto RESPALDO_CLAVE (docs/RESPALDO.md).}"
: "${SALIDA:?Falta SALIDA, la carpeta donde dejar la copia.}"

AQUI="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
COPIA="$SALIDA/copia"
mkdir -p "$COPIA"

# pg_dump tiene que ser de la misma versión que la base, o más nueva.
MAYOR=$(psql "$SUPABASE_DB_URL" -tA -v ON_ERROR_STOP=1 -c "select current_setting('server_version_num')::int / 10000")
echo "$MAYOR" > "$SALIDA/mayor"
"$AQUI/postgres-cliente.sh" "$MAYOR"
export PATH="/usr/lib/postgresql/$MAYOR/bin:$PATH"

contar() { "$AQUI/contar-filas.sh" "$SUPABASE_DB_URL"; }

contar > "$COPIA/conteos-antes.tsv"
pg_dump "$SUPABASE_DB_URL" --format=custom --no-owner --no-privileges \
  --schema=public --schema=dora_ci --file="$COPIA/dora.dump"
psql "$SUPABASE_DB_URL" -v ON_ERROR_STOP=1 -q \
  -c "\copy (select id, email, created_at from auth.users order by created_at) to '$COPIA/cuentas.csv' with (format csv, header)"
contar > "$COPIA/conteos-despues.tsv"

FECHA=$(date -u +%Y-%m-%d-%H%M)
CIFRADO="$SALIDA/dora-$FECHA.tar.gpg"
tar -C "$COPIA" -cf - . | gpg --batch --yes --quiet --pinentry-mode loopback --passphrase-fd 3 \
  --symmetric --cipher-algo AES256 --output "$CIFRADO" 3<<<"$RESPALDO_CLAVE"

# Que la copia cifrada se pueda abrir con la frase, antes de darla por buena.
# awk lee la lista entera: con grep -q el tubo se cerraba en cuanto veía dora.dump,
# tar fallaba con "stdout: write error" y pipefail tumbaba un respaldo bueno.
gpg --batch --quiet --pinentry-mode loopback --passphrase-fd 3 --decrypt "$CIFRADO" 3<<<"$RESPALDO_CLAVE" \
  | tar -tf - | awk '/dora\.dump$/ { hay = 1 } END { exit !hay }'

echo "Copia lista: $(basename "$CIFRADO") ($(du -h "$CIFRADO" | cut -f1)), $(wc -l < "$COPIA/conteos-antes.tsv") tablas, $(($(wc -l < "$COPIA/cuentas.csv") - 1)) cuentas."
