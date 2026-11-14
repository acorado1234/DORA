# CLAUDE.md · Reglas para trabajar en DORA

Leé esto antes de tocar el repo. El mapa completo está en `docs/ARQUITECTURA.md`; el contexto del proyecto, en `docs/CONTEXTO.md`; cómo ve Adrián a DORA, en `docs/VISION.md`; las reglas de seguridad, en `docs/SEGURIDAD.md`.

## Prototipo (`app/`): congelado desde el 20 oct 2026
Ya no recibe mejoras: todo el trabajo nuevo va en `web/` (ver abajo). Si algún día hay que tocarlo, este es su flujo:
1. Editá solo en `app/fuente/` (nunca en `app/dist/`, que se genera).
2. `npm run revisar` = construir + prueba de humo. No se sube nada que no pase.
3. Un commit por cambio, en español, que diga **qué** cambió y **por qué**.
4. Publicar la app = publicar `app/dist/dora.html` en el artifact de la app, sin pasar `capabilities` (así se conservan db, sample y user).

## Orden (innegociable)
- Cada cosa en su capa y su pieza (ver tabla en `docs/ARQUITECTURA.md`).
- Pieza nueva = archivo con su ficha `/** ... */` + anotada en `app/piezas.json`.
- Funciones pequeñas, con nombres en español que digan qué hacen. Si algo se repite dos veces, se vuelve función.
- Colores y medidas solo en `estilos/tokens.css`. Logos solo en `marca/` (se incrustan con `@recurso(ruta)`).
- Nada de código muerto ni comentarios viejos: lo que se reemplaza, se borra.
- Forma nueva de datos = documentada en `docs/ARQUITECTURA.md` (sección Datos) antes de usarse.

## Plataforma real (`web/`)
- Mapa y pasos de conexión en `web/README.md`. Antes de escribir código de Next.js, leé la guía que corresponda en `web/node_modules/next/dist/docs/`: es Next 16 y cambió mucho (ej. `proxy.ts` en vez de middleware, `cookies()` asíncrono, Cache Components).
- Capas: `app/` → `componentes/` → `datos/` → `dominio/`. Las reglas de DORA van en `dominio/` con su prueba. Las páginas nunca hablan con Supabase directo: pasan por `datos/`.
- Toda lectura de sesión va dentro de un `<Suspense>` (Cache Components lo exige).
- La base se cambia solo con una migración nueva en `web/supabase/migrations/` + su prueba en `web/supabase/pruebas/`. Nunca se edita una migración ya aplicada. Toda tabla con RLS y permisos por columna.
- `cd web && npm run revisar` debe pasar antes de cada commit. GitHub lo corre en cada push.
- Todo cambio va en una rama y llega a `main` por un PR. Los PR del equipo (`equipo/*`) se fusionan solos cuando el CI queda en verde, con su SQL (`docs/FUSION.md`); los demás los fusiona Adrián. El flujo del equipo automático está en `docs/RUNBOOK.md`.
- Nunca pongas en el repo ni en el chat la `service_role` ni la contraseña de la base.

## Nunca
- Escribir, borrar ni "limpiar" datos reales de la base de la app. Las pruebas corren en modo local.
- Inventar personas, comunidades o publicaciones.
- Cambiar logo o palabra sin pedido explícito de Adrián. Sin lema ("Libera tu potencial" no se usa).
- Franjas o rellenos arcoíris en la interfaz; turquesa o verde en botones. Mandan los blancos luminosos.
- Debilitar las reglas de seguridad (detalle en `docs/SEGURIDAD.md`): solo mayores de 18; estudiantes (13 a 17) solo vía su institución verificada; sin nombres completos ni rostros de menores.
- Romper las 3 reglas de fuego: nada de encuentros presenciales a solas ni mensajes privados (mínimos según riesgo: presencial entre desconocidos, 5; detalle en `docs/SEGURIDAD.md`); presencial solo en lugares públicos del catálogo; el primer presencial de cada organizador lo revisa una persona.

## Tono
Español de Guatemala, con voseo, cálido y corto. Adrián está aprendiendo: explicale cada paso en simple.

## Comandos
```
npm install          # una vez (instala Playwright para las pruebas)
npm run construir    # arma app/dist/dora.html
npm run probar       # prueba de humo
npm run revisar      # las dos
```
