# Fusión automática

Decisión de Adrián (31 oct 2026): el equipo no se detiene esperando un Merge.

## Qué pasa con cada PR del equipo (`equipo/*`)
1. GitHub corre todas las pruebas (Revisar + Recorridos).
2. Si todo sale en verde, `.github/workflows/fusion-automatica.yml`:
   - corre en Supabase el SQL **nuevo** que traiga el PR, en orden y cada archivo en una sola transacción (si falla, no queda nada a medias y no se fusiona);
   - anota cada archivo en `dora_ci.migraciones` para que nunca corra dos veces;
   - fusiona el PR. Vercel publica solo.
3. Te llega por Telegram "✅ Ya está en DORA: …". Si algo lo frena, te llega "⏸ Espera tu Merge" con el motivo.
4. A las 7:30 llega el resumen: qué entró en las últimas 24 h y qué espera.

Los PR que no son del equipo (otras ramas) siguen como siempre: los fusionás vos.

## Configurarlo (una vez, ~5 min, con tu Claude de Chrome)
1. **Correr a mano, por última vez**, en Supabase → SQL Editor, en este orden:
   - `web/supabase/migrations/20261026150000_organizador_apuntado_al_aprobar.sql`
   - `web/supabase/migrations/20261031120000_registro_de_migraciones.sql`
2. Fusionar el PR de la fusión automática.
3. **Secreto `SUPABASE_DB_URL`** en GitHub → Settings → Secrets and variables → Actions → New repository secret:
   - En Supabase: botón **Connect** (arriba) → **Session pooler** → copiar la cadena `postgresql://postgres.…@…pooler.supabase.com:5432/postgres`.
   - Reemplazar `[YOUR-PASSWORD]` por la contraseña de la base. Nunca la pegues en el chat.
   - Tiene que ser la de **Session pooler** (la "Direct" no funciona desde GitHub).
4. GitHub → Settings → Actions → General → Workflow permissions: **Read and write permissions**.
5. (Para los avisos) Las 2 claves de Telegram, ver `docs/AVISOS.md`.

Sin el paso 3, todo funciona igual, salvo que los PR con SQL esperan tu Merge.

## Frenos
- **Solos (1 nov):** si el SQL de un PR puede borrar o cambiar datos reales (`drop table/column`, `delete`, `truncate`, `update`, cambio de tipo, bloque `do`), el PR espera tu Merge. Y antes de correr cualquier SQL se saca una copia cifrada de la base; si no se puede, no se toca nada. Detalle en `docs/RESPALDO.md`. Un PR frenado así: revisalo, corré su SQL en el SQL Editor y dale Merge.
- **Frenar un PR:** ponele la etiqueta `esperar`. No se fusiona solo.
- **Frenar todo:** GitHub → Settings → Secrets and variables → Actions → pestaña Variables → `FUSION_AUTOMATICA` = `apagada`. Vuelve a ser como antes (avisos de "listo para Merge"). Para encenderla, borrá la variable.

## Deshacer un cambio
En el PR fusionado, botón **Revert** → se abre un PR que lo quita → Merge. El SQL no se deshace solo, pero solo agrega cosas (regla del equipo), así que el código viejo sigue funcionando con él. Si algo se borró de la base, se recupera de la copia (`docs/RESPALDO.md`).

## Reglas que hacen esto seguro
- Solo entra lo que pasa tipos, estilo, reglas, pruebas de seguridad de la base y los recorridos con personas de prueba.
- Las migraciones solo **agregan** (nunca borran columnas ni datos), corren en una sola transacción y son seguras en vivo. Nunca se edita una migración aplicada: si un PR lo intenta, no se fusiona.
- Si el PR recibe commits después de probarse, se espera la prueba nueva.
