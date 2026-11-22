# Avisos a Adrián · cómo configurarlos

Dos avisos llegan al teléfono de Adrián:
- **Listo para Merge** (`.github/workflows/avisos.yml`): cuando un PR queda en verde, con un botón "Ver y fusionar". Una sola vez por PR.
- **Resumen diario** (`.github/workflows/resumen-diario.yml`): a las 7:30 a. m., qué cambios esperan su Merge, con un botón por cada uno. Si no hay nada, no manda nada. Por ahora, solo por Telegram.

Sin los secretos no se manda nada. **Las claves las pega Adrián directo en GitHub; nunca van al chat ni al repo.**

## Camino 1 · Telegram (recomendado: gratis para siempre, oficial, 5 minutos desde el cel)
1. Instalá Telegram y creá tu cuenta con tu número.
2. Abrí https://t.me/BotFather → **Iniciar** → escribí `/newbot` → nombre: `DORA avisos` → usuario: algo que termine en `bot` (ej. `dora_avisos_adrian_bot`). BotFather te da un **token** largo: copialo.
3. Abrí tu bot nuevo (BotFather te da su enlace) y tocá **Iniciar**. Sin esto, el bot no te puede escribir.
4. Abrí https://t.me/userinfobot → **Iniciar**: te responde tu **Id** (un número). Copialo.
5. En GitHub (Chrome → 3 puntitos → "Sitio de escritorio"): https://github.com/acorado1234/DORA/settings/secrets/actions → **New repository secret**, dos veces:
   - `TELEGRAM_TOKEN` = el token de BotFather.
   - `TELEGRAM_CHAT_ID` = tu Id.
6. **Prueba:** https://github.com/acorado1234/DORA/actions/workflows/resumen-diario.yml → **Run workflow** → **Run workflow**. En un minuto te llega "Prueba de DORA" a Telegram.
7. **Para tenerlo enfrente:** en Telegram, fijá el chat de "DORA avisos" arriba (mantené presionado → Fijar), dejá las notificaciones activadas con un sonido propio, y poné Telegram en la barra de abajo de tu pantalla de inicio.

## Camino 2 · WhatsApp oficial de Meta (gratis con el número de prueba)
1. Entrá a https://developers.facebook.com con tu cuenta de Facebook → **My Apps → Create app** → tipo **Business** → nombre "DORA avisos".
2. En la app, agregá el producto **WhatsApp** → **API Setup**. Meta te da un **número de prueba** y su **Phone number ID**: copialo.
3. En **To**, agregá tu número de WhatsApp (con +502) y verificalo con el código que te llega por WhatsApp.
4. **Plantilla:** en WhatsApp Manager → **Message templates → Create template**:
   - Categoría: **Utility**. Nombre: **aviso_merge**. Idioma: **Spanish (es)**.
   - Cuerpo: `DORA: {{1}} está listo para Merge. {{2}}`
   - Ejemplos: {{1}} = `Tengo ganas de…`, {{2}} = `https://github.com/acorado1234/DORA/pull/20`
   - Mandala a revisión y esperá que diga **Approved** (suele ser rápido).
5. **Token permanente** (el de prueba vence en 24 h): en https://business.facebook.com → **Settings → Users → System users** → **Add** (rol Admin) → **Add assets**: la app "DORA avisos" con control total → **Generate new token** para esa app con los permisos `whatsapp_business_messaging` y `whatsapp_business_management`, sin vencimiento. Copialo.
6. En GitHub: https://github.com/acorado1234/DORA/settings/secrets/actions → **New repository secret**, tres veces:
   - `META_WA_TOKEN` = el token permanente.
   - `META_WA_PHONE_ID` = el Phone number ID del paso 2.
   - `WHATSAPP_ADRIAN` = tu número con 502 adelante (sin + ni espacios).
   - Opcional: `META_API_VERSION` (por ejemplo `v24.0`) si Meta pide una versión más nueva de la Graph API.
7. Listo: el próximo PR en verde te llega al WhatsApp. Si no llega, el log del job "Aviso por WhatsApp" (GitHub → Actions) muestra la respuesta de Meta.

## Camino 3 · CallMeBot (WhatsApp gratis, cuando tiene cupo)
1. En https://www.callmebot.com/blog/free-api-whatsapp-messages/ copiá el número del bot (si dice que está lleno, esperá unos días).
2. Guardalo en tus contactos y mandale: `I allow callmebot to send me messages`. Te responde con tu APIKEY.
3. En los secretos de GitHub: `CALLMEBOT_TELEFONO` = tu número con +502 y `CALLMEBOT_APIKEY` = la clave.

Si hay varios configurados, el aviso de Merge usa el primero: Telegram, después Meta, después CallMeBot.

## Ojo
- El número de prueba de Meta no es para producción: para avisarle a Adrián está bien, pero no se usa para mandarle nada a la gente de DORA.
- Nunca se usan bots que se conectan a WhatsApp Web: van contra las reglas de WhatsApp y pueden bloquear el número.
