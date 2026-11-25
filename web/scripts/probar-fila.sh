#!/usr/bin/env bash
# PROBAR LA FILA: junta encima de main todos los PR abiertos del equipo (equipo/*), del más viejo
# al más nuevo, en una carpeta aparte, y corre `npm run revisar` con todo junto.
# Sirve para saber, sin esperar a GitHub, si la fila entra limpia el día que se fusione:
# que no haya choques entre ramas y que tipos, estilo, pruebas y build pasen con todo adentro.
# Nunca sube nada ni toca la base: trabaja en un worktree temporal que se borra al terminar.
# Uso (desde web/): bash scripts/probar-fila.sh [--sin-revisar] [rama ...]
#   Sin ramas, las saca de los PR abiertos con `gh`. --sin-revisar solo prueba que se mezclen.
set -euo pipefail

REPO="acorado1234/DORA"
REVISAR=1
RAMAS=()
for argumento in "$@"; do
  if [ "$argumento" = "--sin-revisar" ]; then REVISAR=0; else RAMAS+=("$argumento"); fi
done

raiz="$(git rev-parse --show-toplevel)"
cd "$raiz"

if [ ${#RAMAS[@]} -eq 0 ]; then
  mapfile -t RAMAS < <(gh api "repos/$REPO/pulls?state=open&per_page=100" \
    --jq 'sort_by(.number) | .[] | select(.head.ref | startswith("equipo/")) | .head.ref')
fi
if [ ${#RAMAS[@]} -eq 0 ]; then
  echo "La fila está vacía: no hay PR abiertos del equipo."
  exit 0
fi

echo "Fila (${#RAMAS[@]} ramas, de la más vieja a la más nueva):"
printf '  %s\n' "${RAMAS[@]}"
for rama in "${RAMAS[@]}"; do
  git fetch -q --depth 50 origin "refs/heads/$rama:refs/remotes/origin/$rama"
done
git fetch -q --depth 50 origin main

carpeta="$(mktemp -d)/fila"
borrar_carpeta() { git -C "$raiz" worktree remove --force "$carpeta" 2>/dev/null || true; }
trap borrar_carpeta EXIT
git worktree add -q --detach "$carpeta" origin/main

cd "$carpeta"
for rama in "${RAMAS[@]}"; do
  if ! git -c user.name="Probar fila" -c user.email="fila@local" merge -q --no-edit "origin/$rama" >/dev/null 2>&1; then
    echo "✗ Choque al sumar $rama. Archivos:"
    git diff --name-only --diff-filter=U | sed 's/^/  /'
    echo "  (si dice 'refusing to merge unrelated histories', traé más historia: git fetch --deepen 50)"
    git merge --abort 2>/dev/null || true
    exit 1
  fi
  echo "✓ $rama"
done
echo "La fila se mezcla sin choques."

[ "$REVISAR" -eq 1 ] || exit 0
cd web
if [ -d "$raiz/web/node_modules" ] && cmp -s package-lock.json "$raiz/web/package-lock.json"; then
  # Copia con enlaces duros (rápido y sin gastar disco): Turbopack no acepta node_modules como enlace simbólico.
  cp -al "$raiz/web/node_modules" node_modules
else
  npm ci --silent
fi
npm run revisar
echo "✓ La fila entera pasa npm run revisar."
