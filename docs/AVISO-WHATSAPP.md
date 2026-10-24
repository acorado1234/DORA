# Aviso por WhatsApp · cómo configurarlo

Cuando un PR queda en verde, a Adrián le llega a su WhatsApp: "DORA: <título> está listo para Merge. <enlace>". Lo manda `.github/workflows/aviso-whatsapp.yml`, una sola vez por PR. Sin los secretos no hace nada.

Esta guía es para hacerla en la compu, idealmente con el Claude de Chrome de Adrián. **Las claves las pega Adrián directo en GitHub; nunca van al chat ni al repo.**

## Camino 1 · WhatsApp oficial de Meta (gratis con el número de prueba)
1. Entrá a https://developers.facebook.com con tu cuenta de Facebook → **My Apps → Create app** → tipo **Business** → nombre "DORA avisos".
2. En la app, agregá el producto **WhatsApp** → **API Setup**. Meta te da un **número de prueba** y su **Phone number ID**: copialo.
3. En **To**, agregá tu número (+502 3703 6054) y verificalo con el código que te llega por WhatsApp.
4. **Plantilla:** en WhatsApp Manager → **Message templates → Create template**:
   - Categoría: **Utility**. Nombre: **aviso_merge**. Idioma: **Spanish (es)**.
   - Cuerpo: `DORA: {{1}} está listo para Merge. {{2}}`
   - Ejemplos: {{1}} = `Tengo ganas de…`, {{2}} = `https://github.com/acorado1234/DORA/pull/20`
   - Mandala a revisión y esperá que diga **Approved** (suele ser rápido).
5. **Token permanente** (el de prueba vence en 24 h): en https://business.facebook.com → **Settings → Users → System users** → **Add** (rol Admin) → **Add assets**: la app "DORA avisos" con control total → **Generate new token** para esa app con los permisos `whatsapp_business_messaging` y `whatsapp_business_management`, sin vencimiento. Copialo.
6. En GitHub: https://github.com/acorado1234/DORA/settings/secrets/actions → **New repository secret**, tres veces:
   - `META_WA_TOKEN` = el token permanente.
   - `META_WA_PHONE_ID` = el Phone number ID del paso 2.
   - `WHATSAPP_ADRIAN` = `50237036054` (sin + ni espacios).
   - Opcional: `META_API_VERSION` (por ejemplo `v24.0`) si Meta pide una versión más nueva de la Graph API.
7. Listo: el próximo PR en verde te llega al WhatsApp. Si no llega, el log del job "Aviso por WhatsApp" (GitHub → Actions) muestra la respuesta de Meta.

## Camino 2 · CallMeBot (gratis, cuando tiene cupo)
1. En https://www.callmebot.com/blog/free-api-whatsapp-messages/ copiá el número del bot (si dice que está lleno, esperá unos días).
2. Guardalo en tus contactos y mandale: `I allow callmebot to send me messages`. Te responde con tu APIKEY.
3. En los secretos de GitHub: `CALLMEBOT_TELEFONO` = `+50237036054` y `CALLMEBOT_APIKEY` = la clave.

Si están los dos caminos configurados, se usa el de Meta.

## Ojo
- El número de prueba de Meta no es para producción: para avisarle a Adrián está bien, pero no se usa para mandarle nada a la gente de DORA.
- Nunca se usan bots que se conectan a WhatsApp Web: van contra las reglas de WhatsApp y pueden bloquear el número.
