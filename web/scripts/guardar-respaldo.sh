#!/usr/bin/env bash
# Guarda una copia cifrada (.tar.gpg) como archivo de la release privada "respaldos" del repo.
# Por qué ahí y no en Actions: los artifacts comparten una cuota de 500 MB que las capturas
# de las pruebas llenan, y entonces el respaldo no se podía guardar y todo SQL quedaba frenado
# (8–9 nov 2026). Los archivos de una release no gastan esa cuota y siguen siendo privados.
# Uso: guardar-respaldo.sh <archivo.tar.gpg> <nombre con que se guarda> <prefijo> <cuántas quedan>
# Deja solo las <cuántas quedan> más nuevas que empiezan con <prefijo>.
# Necesita GH_TOKEN con permiso contents: write.
set -euo pipefail
ARCHIVO="$1"; NOMBRE="$2"; PREFIJO="$3"; QUEDAN="$4"
REPO="${GITHUB_REPOSITORY:?}"
TAG=respaldos

if ! gh release view "$TAG" --repo "$REPO" > /dev/null 2>&1; then
  gh release create "$TAG" --repo "$REPO" --prerelease --latest=false \
    --title "Respaldos de la base (cifrados)" \
    --notes "Copias de la base cifradas con RESPALDO_CLAVE. Se guardan solas; cómo abrirlas y restaurar: docs/RESPALDO.md."
fi

DESTINO="${RUNNER_TEMP:-/tmp}/$NOMBRE"
cp "$ARCHIVO" "$DESTINO"
gh release upload "$TAG" "$DESTINO" --repo "$REPO" --clobber
rm -f "$DESTINO"
echo "Guardado en la release $TAG: $NOMBRE"

gh release view "$TAG" --repo "$REPO" --json assets \
  --jq "[.assets[] | select(.name | startswith(\"$PREFIJO\"))] | sort_by(.createdAt) | reverse | .[$QUEDAN:] | .[].name" |
  while read -r VIEJO; do
    gh release delete-asset "$TAG" "$VIEJO" --repo "$REPO" -y
    echo "Borrada la copia vieja $VIEJO"
  done
