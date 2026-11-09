# Respaldo de la base

Decisión del 1 nov 2026: el plan gratis de Supabase no deja copias que se puedan bajar, y la fusión automática cambia la base de verdad todos los días. Si una migración borra algo por error, el botón Revert deshace el código, **no los datos**. Por eso hay copias.

## Qué se guarda y cuándo
- **Cada noche a las 2:47 a. m.** (`.github/workflows/respaldo.yml`): copia de la base, se guarda **7 días**.
- **Antes de cada SQL de la fusión automática** (`.github/workflows/fusion-automatica.yml`): copia de cómo estaba la base justo antes, se guarda **30 días** con el nombre `respaldo-antes-del-pr-<número>`. Si no se puede respaldar, la fusión no toca la base y te espera.
- Qué trae cada copia: todas las tablas de la app (esquema `public`, con su estructura y sus filas), el registro de la fusión (`dora_ci`) y el id y correo de cada cuenta. No trae contraseñas ni sesiones.
- Va **cifrada** con tu frase (`RESPALDO_CLAVE`), porque trae nombres y correos de personas reales. Sin la frase, el archivo no se puede abrir.
- Cada noche, además, la copia **se restaura en una base vacía** y se comprueba que cada tabla quedó con todas sus filas. Si algo falla, el job sale en rojo y GitHub te manda un correo.

## Configurarlo (una vez, ~3 min, con tu Claude de Chrome)
1. Inventá una frase larga: 5 o 6 palabras al azar (ej. "mango lluvia tractor once vitral").
2. **Guardala fuera de GitHub** (en tu gestor de contraseñas o en papel). Si se pierde, las copias no sirven.
3. GitHub → Settings → Secrets and variables → Actions → New repository secret → nombre `RESPALDO_CLAVE`, valor tu frase. Nunca la pegues en el chat.
4. GitHub → Actions → **Respaldo** → **Run workflow**. Tiene que salir en verde.

Hasta que exista el secreto, la fusión automática deja esperando los PR que traen SQL (los que no traen SQL siguen entrando solos).

## Restaurar (si algo se borró)
No lo hagás a mano: abrí una sesión de Claude con el repo, decile qué se perdió y desde cuándo, y pasale el archivo de la copia. Lo que hará:
1. Bajar la copia: GitHub → el repo → **Releases** → **respaldos** (privada). Las de cada noche empiezan con `noche-` (quedan 7) y las de antes de cada SQL con `antes-pr-<número>-` (quedan 30). Desde el 9 nov se guardan ahí y no en Artifacts, porque las capturas de las pruebas llenaban esa cuota y frenaban todo.
2. Abrirla con tu frase: `gpg -d dora-<fecha>.tar.gpg | tar -x` (la frase la escribís vos en tu computadora).
3. Probarla primero en una base vacía: `web/scripts/probar-restauracion.sh <carpeta> <base vacía>`.
4. Devolver a Supabase **solo lo que se perdió** (una tabla o unas filas), con `pg_restore --data-only --table=<tabla>`, sin pisar lo que entró después.

## Frenos que acompañan al respaldo
La fusión automática espera tu Merge si el SQL de un PR puede borrar o cambiar datos reales: `drop table`, `drop column`, `drop … cascade`, `delete`, `truncate`, `update`, cambiar el tipo de una columna o un bloque `do`. Lo revisa `web/scripts/sql-que-borra.mjs` (con sus pruebas), siempre en su versión de `main`. Lo que solo agrega o reemplaza reglas (`drop policy`, `drop constraint`, `create or replace`) pasa normal.
