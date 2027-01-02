# DORA · Plataforma real (`web/`)

La versión de DORA que va al mercado: **Next.js 16 + TypeScript + Supabase**, publicada en **Vercel**.
El prototipo (`../app/`) sigue vivo mientras migramos función por función.

## Comandos

```bash
npm install        # una vez
npm run dev        # app en http://localhost:3000 (necesita .env.local)
npm test           # reglas de DORA + seguridad de la base (Postgres en memoria)
npm run revisar    # tipos + estilo + pruebas + build (lo mismo que corre GitHub)
npm run recorridos # simulaciones con personas de prueba (ver recorridos/README.md; en GitHub corren solas)
```

## Dónde vive cada cosa

```
web/
├── src/
│   ├── dominio/      ← REGLAS de DORA en TypeScript puro (nacer con 5, estados de evento, perfil 18+). Con pruebas.
│   ├── datos/        ← única puerta a Supabase: sesión, perfil y consultas. Las páginas nunca hablan con la base directo.
│   ├── componentes/  ← piezas de interfaz reutilizables (marca, formularios, ui).
│   ├── estilos/      ← tokens.css (colores y medidas: única fuente) y base.css (cielo de fondo).
│   ├── app/          ← RUTAS: cada carpeta es una página. Delgadas: arman componentes y llaman a datos/.
│   └── proxy.ts      ← corre antes de cada página: renueva la sesión.
├── supabase/
│   ├── plantillas/   ← los correos que manda Supabase (se pegan a mano en Authentication → Emails).
│   ├── migrations/   ← el modelo de datos en SQL, con todas las reglas de seguridad (RLS).
│   └── pruebas/      ← prueban esas reglas como si fueran personas intentando hacer trampa.
└── scripts/copiar-marca.mjs ← trae los logos desde ../marca (la única fuente de la marca).
    scripts/instalar-chromium.sh ← instala el navegador de las pruebas en GitHub; si Ubuntu no responde, sigue sin sus paquetes.
    scripts/probar-fila.sh ← junta encima de main todos los PR abiertos del equipo y corre `npm run revisar` con todo junto (en una carpeta aparte, sin subir nada).
```

**Regla de capas:** `app/` → `componentes/` → `datos/` → `dominio/`. Una capa solo usa las de su derecha. `dominio/` no importa nada de React ni de Supabase.

**Campos de formulario:** el id sale de `useCampos` (`componentes/formularios/campos.tsx`), nunca fijo: Next deja escondida la pantalla anterior y dos formularios pueden estar a la vez en la página. La misma pieza liga cada error a su campo (`Fallo`); para elegir una entre varias opciones, `GrupoDeOpciones`. Los recorridos buscan los campos por su etiqueta.

## DORA instalable (ícono en el teléfono)
- `src/app/manifest.ts` → `/manifest.webmanifest`: nombre, pantalla completa y color de carga. El color sale de `src/estilos/tema.ts` (`COLOR_FONDO`, igual a `--bg` de `tokens.css`; una prueba vigila que no se separen).
- Íconos: `marca/app/` (los arma `python3 marca/scripts/iconos-app.py` desde el isotipo oficial; `npm run marca` los copia a `public/marca/app/`).
- `public/sw.js` (lo registra `componentes/instalable/RegistrarServiceWorker.tsx`, solo en producción): guarda **solo** `/_next/static`, la marca y `/sin-internet`. Nunca páginas, respuestas de Supabase, avisos ni fotos. Sin red, una página muestra `/sin-internet`.
- Invitación a instalar: tarjeta discreta abajo en Mi semana (`componentes/instalable/InvitarAInstalar.tsx`). Cuándo y de qué forma lo decide `dominio/instalable.ts` (nunca si ya abre instalada, si todavía no hizo nada o si dijo "Ahora no" hace menos de 14 días). Android usa la oferta de Chrome (`ofertaDeInstalar.ts`, se escucha desde el arranque); iPhone, 3 pasos. Recorrido 36.
- Invitación a subir salidas (s26-3): con 0 salidas, tarjeta suave en el perfil propio y en Mi semana (`componentes/perfil/InvitarASubirSalidas.tsx`); "Ahora no" la cierra en ese teléfono hasta la semana siguiente de Guatemala (`dominio/invitar-salidas.ts`). Recorrido `invitar-salidas`.
- "Tu segunda vez" (s78-2): a quien ya fue una vez y no está apuntado a nada, tarjeta en Mi semana con hasta 3 ganas donde van personas con las que coincidió, solo en cifras (`componentes/semana/TuSegundaVez.tsx`, datos `miSegundaVez`, reglas `dominio/segunda-vez.ts`). "Yo también" es el de siempre; la X "Ahora no" la cierra en la base (`tarjetas_cerradas`, tipo `segunda_vez`). Recorrido `tu-segunda-vez`.
- **App de Android** (`movil/` en la raíz, Capacitor): abre esta misma web en vivo; ahí no sale la invitación a instalar. Para probarla en un teléfono Android: en GitHub abrí el PR → pestaña **Checks** → **Android** → abajo, en *Artifacts*, bajá **dora-android-prueba** (un .zip con `app-debug.apk`), pasalo al teléfono y abrilo (Android pide permitir "instalar apps desconocidas"). También se arma a mano en Actions → Android → *Run workflow*.
- **Ficha de tienda** (`docs/TIENDAS.md`): textos para App Store y Google Play, `/soporte` (pública) y las 10 capturas en tamaño de tienda que deja el recorrido `ficha-tienda` (artifact **capturas-tienda** del job Recorridos).
- Si cambiás qué guarda `sw.js`, subí `CACHE` (`dora-v1` → `dora-v2`) para que los teléfonos borren lo viejo. Recorrido 34.

## Conectar Supabase (una vez)

1. **Crear las tablas:** en Supabase → **SQL Editor** → *New query* → pegá todo `supabase/migrations/20261019190000_inicial.sql` → **Run**.
2. **Correo de entrada:** Supabase → **Authentication → URL Configuration**:
   - *Site URL*: la dirección de Vercel (ej. `https://dora.vercel.app`).
   - *Redirect URLs*: agregá `https://TU-DOMINIO/auth/confirmar` y `http://localhost:3000/auth/confirmar`.
3. **Variables:** copiá `.env.example` como `.env.local` con *Project URL* y la *publishable/anon key* (Project Settings → API). Nunca la `service_role`.
4. **Correo en español con código** (necesita SMTP propio: Supabase no deja editar plantillas sin él). Primero conectá Resend en **Authentication → Emails → SMTP Settings**. Después, en *Magic link* y en *Confirm signup*:
   - *Subject*: `Tu código para entrar a DORA`
   - *Body*: pegá todo `supabase/plantillas/entrar.html`.
   Así el correo trae un código de 6 números que sirve en cualquier navegador. Es blanco, con el isotipo (lo toma de la misma DORA) y sin enlaces de terceros; el recorrido 22 lo prueba en cada PR con un buzón de mentira (captura `correo-del-codigo`).
   Por último, cambiá `CORREO_TRAE_CODIGO` a `true` en `src/dominio/acceso.ts` (en un PR) para que la pantalla pida el código.
5. **Entrar con Google:**
   - En [Google Cloud Console](https://console.cloud.google.com) → *APIs y servicios → Pantalla de consentimiento de OAuth*: tipo **Externo**, nombre `DORA`, tu correo de soporte.
   - *Credenciales → Crear credenciales → ID de cliente de OAuth* → tipo **Aplicación web**.
     - *Orígenes de JavaScript autorizados*: la dirección de Vercel.
     - *URI de redireccionamiento autorizados*: la *Callback URL* que muestra Supabase en **Authentication → Sign In / Providers → Google** (termina en `/auth/v1/callback`).
   - Copiá el *ID de cliente* y el *Secreto* **directo** en esa pantalla de Supabase y activá Google. El secreto nunca va al repo ni al chat.
6. **Hacerte admin** (después de entrar una vez con tu correo): en SQL Editor:
   ```sql
   insert into public.admins (perfil_id)
   select id from auth.users where email = 'TU-CORREO';
   ```
   Ya como admin, en `/admin/lugares` agregás los lugares públicos donde se pueden hacer los presenciales (y los apagás si dejan de servir). En `/admin/revisar` aprobás o rechazás el primer presencial de cada organizador (la promesa es responder en menos de 24 h); si después le cambian el título o la descripción, ahí mismo ves los dos textos y decidís: "Está bien" o "Volver al texto revisado". Para un taller con colegios, en `/admin/talleres` creás su enlace `/taller/CODIGO` (eligiendo unas ganas aprobadas), lo copiás, con "Proyectar" abrís su pantalla para el proyector del salón (`/taller/CODIGO/pantalla`: QR, cuántos entraron y "Faltan N", se refresca sola), con "Imprimir hoja" abrís la hoja para pegar en el salón (`/taller/CODIGO/hoja`: QR, enlace y 3 pasos, sin cifras), con "Copiar mensaje para el colegio" copiás los dos enlaces para quien coordina, y lo apagás cuando termina; cuántas llegaron por cada taller sale en `/admin/cuaderno`.

## Conectar Vercel (una vez)

*Add New → Project →* importar **DORA** con:
- **Root Directory:** `web`
- **Environment Variables:** `NEXT_PUBLIC_SUPABASE_URL` y `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`

**Avisos al teléfono («Te avisamos»).** Sin estas dos, DORA funciona igual y no manda nada. Se crean en `/admin/claves-aviso` (como admin, «Generar») y van en *Settings → Environment Variables*, solo en **Production**; después, *Deployments → el último → Redeploy*:
- `NEXT_PUBLIC_VAPID_PUBLIC_KEY`: la pública.
- `VAPID_PRIVATE_KEY`: la privada. Nunca va al repo, al chat ni a otro lado. La base guarda solo una huella, así que generar de nuevo obliga a cambiar las dos en Vercel, y cada teléfono tiene que volver a aceptar.

Desde ahí, cada push a `main` se publica solo, y cada pull request trae su propia vista previa.

## Despertador de Supabase

El plan gratis de Supabase pausa el proyecto si pasa una semana sin uso, y la app queda sin base. `.github/workflows/despertador.yml` hace cada día (6:17 a. m., 7:17 a. m. y 6:17 p. m.) una consulta de solo lectura, pide el «¿Seguís yendo?», le pide a la app que mande al teléfono los avisos que falten y la abre; si algo falla, GitHub le manda un correo a Adrián. Si alguna vez se pausa igual: Supabase → proyecto DORA → **Resume project**.

## Migraciones en producción

Lista de lo que ya corrió en el Supabase real. Se actualiza en el mismo pull request que trae la migración.

| Migración | Estado |
|---|---|
| `20261019190000_inicial.sql` | ✅ aplicada (19 oct 2026) |
| `20261019230000_varios_intereses.sql` | ✅ aplicada (19 oct 2026) · código en vivo desde el PR #2 |
| `20261020020000_quitar_area.sql` | ✅ aplicada (19 oct 2026) · PR #3. Issue #1 cerrado |
| `20261020030000_creador_es_miembro.sql` | ✅ aplicada (20 oct 2026) · PR de comunidades |
| `20261020160000_reglas_de_fuego_eventos.sql` | ✅ aplicada (20 oct 2026) · PR #11 |
| `20261020190000_decision_24h_y_tardios.sql` | ✅ cubierta por `20261226030000_regla_24h_asegurada.sql` (que la deja igual haya corrido o no). Afloja una regla (48 h → 24 h) y no toca datos |
| `20261026150000_organizador_apuntado_al_aprobar.sql` | ✅ aplicada a mano (31 oct 2026) · PR #23 |
| `20261031120000_registro_de_migraciones.sql` | ✅ aplicada a mano (31 oct 2026) · PR #25. Crea el registro `dora_ci.migraciones`. Desde aquí, las migraciones del equipo las corre la fusión automática y quedan anotadas en ese registro (las dos de arriba no lo necesitan: la fusión solo corre el SQL **nuevo** de cada PR) |
| `20261031200000_prueba_fusion_automatica.sql` | ✅ aplicada sola por la fusión automática (31 oct 2026) · PR #26, primera prueba de punta a punta |
| `20261101010000_lugares_desde_el_mapa.sql` | ✅ aplicada sola por la fusión automática (31 oct 2026) · PR #29. Agrega a `lugares` estado, id de OpenStreetMap y coordenadas del lugar; `proponer_lugar`; un lugar nuevo pasa por revisión con sus ganas. Los lugares que ya existen quedan aprobados |
| `20261101020000_rechazar_lugar.sql` | ✅ aplicada sola por la fusión automática (31 oct 2026) · PR #30 |
| `20261101030000_avisos.sql` | ✅ aplicada sola por la fusión automática (31 oct 2026) · PR #35. Tabla `avisos` y sus dos disparadores (faltan 2, se armó, aprobada, rechazada). No toca datos |
| `20261101040000_llegadas.sql` | ✅ aplicada sola por la fusión automática (31 oct 2026) · PR #37. Tabla `llegadas` ("Ya llegué", sin coordenadas) y dos funciones de ayuda. No toca datos |
| `20261101050000_punto_de_encuentro.sql` | ✅ aplicada sola por la fusión automática (1 nov 2026) · PR #40. Tabla `puntos_encuentro` (solo la ven quienes se sumaron). No toca datos |
| `20261101060000_llegada_verificada.sql` | ✅ aplicada sola por la fusión automática (1 nov 2026) · PR #40. Deja mandar `verificada` (sí/no) al marcar "Ya llegué"; nunca coordenadas. Solo un permiso |
| `20261101070000_repetimos.sql` | ✅ aplicada sola por la fusión automática (1 nov 2026) · PR #41. Tabla `repeticiones` y `contar_repetimos` (solo el conteo para quien organiza). No toca datos |
| `20261101080000_forma_de_entrar.sql` | ✅ aplicada sola por la fusión automática. `comunidades.forma_de_entrar` (las que existen quedan abiertas), `puede_unirse_directo` y la vista con una columna más al final |
| `20261101090000_bienvenidas.sql` | ✅ aplicada sola por la fusión automática. Tabla `bienvenidas`, su disparador (hace miembro y avisa) y el aviso `bienvenida`. No toca datos |
| `20261101100000_invitaciones.sql` | ✅ aplicada sola por la fusión automática. Tabla `invitaciones`, `inscripciones.invitado_por` (la app ya no lee la tabla completa, solo sus columnas de siempre) y sus funciones. No toca datos |
| `20261101110000_van_juntos.sql` | ✅ aplicada sola por la fusión automática. `avisos.sobre_perfil`, aviso `por_tu_invitacion`, `van_juntos` y `nombre_con_inicial`. No toca datos |
| `20261101120000_vista_publica.sql` | ✅ aplicada sola por la fusión automática. `vista_publica_ganas`: la vista previa de unas ganas para quien no tiene cuenta (sin lugar exacto, hora ni quiénes van). No toca datos |
| `20261101130000_resultados_eventos.sql` | ✅ aplicada sola por la fusión automática. Vista `resultados_eventos` (solo admins y quien organiza). No toca datos |
| `20261101140000_senas.sql` | ✅ aplicada sola por la fusión automática. Tabla `senas` y `en_ventana_sena`. No toca datos |
| `20261101150000_entrar_con_invitacion.sql` | ✅ aplicada sola por la fusión automática. Tabla `invitaciones_comunidad`, `quien_invita_a_comunidad` y `unirme_con_invitacion`. No toca datos |
| `20261101160000_todo_bien.sql` | ✅ aplicada sola por la fusión automática. Tabla `todo_bien`, `puede_decir_todo_bien`, aviso `algo_no_bien` para admins. No toca datos |
| `20261101170000_reportar_publicaciones.sql` | ✅ aplicada sola por la fusión automática. `publicaciones.oculta`, se oculta sola con 3 reportes, `resolver_reporte` para admins. No toca datos |
| `20261101180000_ocultar_del_muro.sql` | ✅ aplicada sola por la fusión automática. `ocultar_publicacion` para quien creó la comunidad. No toca datos |
| `20261101190000_tope_por_hora.sql` | ✅ aplicada sola por la fusión automática. Hasta 10 publicaciones y 20 reportes por persona en una hora. No toca datos |
| `20261101200000_otra_vez.sql` | ✅ aplicada sola por la fusión automática. `eventos.viene_de` y aviso `otra_vez`. No toca datos |
| `20261101210000_quien_ve_inscripciones.sql` | ✅ aplicada sola por la fusión automática. Quién va a unas ganas solo lo ven quienes van, quien organiza y un admin; `primeras_veces(evento)`. No toca datos |
| `20261102010000_editar_ganas.sql` | ✅ aplicada sola por la fusión automática. Quien organiza ya no puede cambiar día, hora, duración ni lugar de sus ganas (nombre y descripción sí). Solo quita permisos de columna. No toca datos |
| `20261103010000_recuerdos.sql` | ✅ aplicada sola por la fusión automática. Tabla `recuerdos` + bucket privado `recuerdos` (1 MB, jpeg/webp): sube quien llegó, de que terminan a 7 días, máx. 3; ven quienes se apuntaron; reporte `recuerdo` (3 → se oculta). No toca datos |
| `20261104010000_aviso_primer_recuerdo.sql` | ✅ aplicada sola por la fusión automática. Aviso `primer_recuerdo`: con la primera foto de unas ganas, a quienes se apuntaron y a quien organiza (nunca a quien la subió), uno por ganas. No toca datos |
| `20261110010000_se_armo_a_la_vez.sql` | ✅ aplicada sola por la fusión automática. "Se armó" sale aunque dos personas entren a la vez (antes se perdía si las dos caían juntas). Solo reemplaza la función del disparador. No toca datos |
| `20261111010000_seguis_yendo.sql` | ✅ aplicada sola por la fusión automática. "¿Seguís yendo?" el día antes de cada presencial y "Quedaron pocos" si alguien cancela a menos de 24 h. Agrega `inscripciones.confirmado_en`, dos tipos de aviso, funciones y un disparador. No toca datos |
| `20261113010000_zona_de_perfil.sql` | ✅ aplicada sola por la fusión automática. Tabla `zonas_de_perfil`: la zona que cada persona elige (opcional, lista cerrada). Solo la ve y la cambia ella. No toca datos |
| `20261113200000_cuaderno_beta.sql` | ✅ aplicada sola por la fusión automática. Función `cuaderno_beta()`: 7 cantidades del camino de una persona nueva, solo para admins, sin ids ni nombres. No toca datos |
| `20261114090000_vista_publica_comunidad.sql` | ✅ aplicada sola por la fusión automática. `vista_publica_comunidad` y `ganas_publicas_de_comunidad`: la vista previa de una comunidad abierta para quien no tiene cuenta (cuántos son, nunca quiénes; sin hora ni lugar exacto; nunca instituciones). No toca datos |
| `20261114200000_invitaciones_a_organizar_ocultas.sql` | ✅ aplicada sola por la fusión automática. Tabla `invitaciones_a_organizar_ocultas` y función `ocultar_invitacion_a_organizar()`: el "Ahora no" a "¿Querés armar el próximo vos?" (30 días). Solo la ve su dueña y solo se escribe con la función. No toca datos |
| `20261115150000_comunidad_nace_con_3.sql` | ✅ aplicada sola por la fusión automática. `nace_comunidad()` = 3: la vista `comunidades_resumen` y `puede_unirse_directo` cuentan con ella (mínimos según riesgo). `nace()` sigue en 5 para las ganas. No toca datos |
| `20261115160000_minimo_efectivo.sql` | ✅ aplicada sola por la fusión automática. `minimo_efectivo(evento)` y `ya_coincidieron(evento)`: las ganas se arman con 2 (virtual entre adultos), 3 (en persona, si todos ya coincidieron) o 5 (desconocidos o institución); más si quien organiza lo pidió. Se calcula, no se guarda: `eventos.minimo` y su check quedan igual. `eventos_resumen` suma la columna `minimo_efectivo`; avisos, "se armó", enlace virtual, resultados, cuaderno y vistas públicas la usan. No toca datos |
| `20261118090000_redes_de_comunidad.sql` | ✅ aplicada sola por la fusión automática. `comunidades.instagram/tiktok/web` (las pone quien la creó con `guardar_redes_de_comunidad()`) y `comunidades.de_creador` (marca "Creador", solo un admin con `marcar_creador()`). Sin grant de update: todo pasa por las funciones. Solo abiertas; nunca WhatsApp, Telegram ni Discord. `comunidades_resumen` suma las 4 columnas. No toca datos |
| `20261119090000_panel_de_comunidad.sql` | ✅ aplicada sola por la fusión automática. `panel_de_comunidad(comunidad)`: se apuntaron, llegaron (verificado) y volvieron en 90 días, sin contar a quien organiza ni cuentas de menos de 7 días. Solo quien creó la comunidad (abierta) o un admin; sin ids ni nombres. No toca datos |
| `20261130090000_en_camino.sql` | ✅ aplicada sola por la fusión automática. Tabla `en_camino` (un aviso vigente por persona y encuentro: voy, tarde o perdido; el último gana) y `avisar_en_camino()`: solo quien está apuntada y confirmó, en un presencial vigente, de 2 h antes a 1 h después. "Perdido" deja el aviso `no_encuentra_lugar` a quien organiza. `resumen_en_camino()`: cantidades a los apuntados, nombres con inicial solo a quien organiza. Sin texto ni teléfonos. No toca datos |
| `20261130180000_me_quiero_ir.sql` | ✅ aplicada sola por la fusión automática. Tabla `salidas_tempranas` ("Me voy, todo bien": una fila por persona y encuentro) y `salir_temprano()`: solo quien está apuntada, en un presencial vigente, de 30 min antes hasta que termina. La ven solo la persona y un admin, nunca quien organiza. No toca datos |
| `20261201090000_numeros_de_perfil.sql` | ✅ aplicada sola por la fusión automática. `numeros_de_perfil(perfil)`: encuentros, comunidades, gente distinta y semanas en que salió (no seguidas: nunca racha), solo con llegadas verificadas y sin cancelados. Cifras menores que 3 salen null; sin sesión, nada. No toca datos |
| `20261203090000_cuanto_gasto.sql` | ✅ aplicada sola por la fusión automática. Columna `eventos.costo` (gratis/poco/medio, null en ganas viejas): se pone al crear y nadie la cambia. Obligatoria en la app, no en la base. No toca datos |
| `20261202090000_mis_salidas.sql` | ✅ aplicada sola por la fusión automática. Tablas `salidas` y `salida_fotos`, bucket privado `salidas` (2 MB, jpg/webp) y funciones `es_adulto`, `puede_ver_salidas`, `salida_verificada`. Cada quien escribe solo lo suyo; las ven la persona y, si las dos son 18+, cualquiera con sesión. "Verificada" se calcula, nunca se escribe. No toca datos |
| `20261205230000_comunidad_como_perfil.sql` | ✅ aplicada sola por la fusión automática. Perfil de comunidad (publicaciones `alcance = 'perfil'` con `publicacion_fotos`, bucket privado `comunidades`), `me_gusta`, `seguidores`, `numeros_de_comunidad()`, `para_vos()` (se ve sin cuenta, sin autor, nunca de una institución), `perfiles.frase` y `perfil_fotos` (bucket privado `perfiles`, hasta 6). No toca datos |
| `20261207090000_borrar_mi_cuenta.sql` | ✅ aplicada sola por la fusión automática. Función `borrar_mi_cuenta()` (solo sobre `auth.uid()`): cancela sus ganas que vienen, suelta sus inscripciones que vienen, pasa lo pasado a una sombra "Alguien" y borra su fila de `auth.users`. `validar_inscripcion()` deja pasar ese cambio de `perfil_id`. No toca datos al correrse |
| `20261207170000_bloquear.sql` | ✅ aplicada sola por la fusión automática. Tabla `bloqueos` (quien bloquea y a quién; solo quien bloquea la lee, crea y quita; nunca a una misma) y funciones `hay_bloqueo(a, b)` y `con_bloqueo(personas)`: si hay bloqueo en cualquier dirección, sin decir quién lo puso y solo para quien pregunta. Nunca toca inscripciones. No toca datos |
| `20261208090000_calendario_completo.sql` | ✅ aplicada sola por la fusión automática. Tabla `claves_calendario` (una clave secreta por perfil; solo su dueña la lee) y funciones `mi_clave_calendario()`, `cambiar_clave_calendario()`, `encuentros_de_calendario(clave)` y `clave_calendario_existe(clave)`: los encuentros armados de la dueña de la clave, de ayer a 60 días, sin seña, punto de encuentro ni quiénes van. No toca datos |
| `20261208150000_huecos_lugar.sql` | ✅ aplicada sola por la fusión automática. Tabla `huecos_lugar` (Hay mesa: lugar del catálogo, día y hora, cupo 5–20 y nota) y trigger `revisar_hueco_lugar` (solo lugares aprobados y activos, solo a futuro). Solo un admin crea y apaga; nadie borra; quien tiene sesión ve solo los activos y futuros. No toca datos |
| `20261209090000_yo_lo_llevo.sql` | ✅ aplicada sola por la fusión automática (9 dic 2026) · PR #202. Tabla `eventos_hace_falta` (Yo lo llevo: qué hace falta en unas ganas y quién lo lleva), funciones `llevar_lo_que_hace_falta` y `soltar_lo_que_hace_falta`, y triggers que la sueltan si cambia la cosa o si la persona dice "Ya no voy". Solo la ve quien va. No toca datos |
| `20261209150000_hay_mesa_tomar.sql` | ✅ aplicada sola por la fusión automática (9 dic 2026) · PR #204. Columna `huecos_lugar.evento_id` (las ganas que tomaron el hueco, única) y función `tomar_hueco(hueco, evento)`: solo quien organizó esas ganas, presenciales, en el mismo lugar y hora; si ya lo tomaron otras ganas vivas devuelve false. Solo agrega; no toca datos |
| `20261209200000_todos_los_jueves.sql` | ✅ aplicada sola por la fusión automática. Columnas `eventos.ritmo` ('semanal' / 'pausado' / vacío) y `eventos.ritmo_saltadas`, funciones `poner_ritmo`, `saltar_semana_ritmo` y `pausar_ritmo` (solo quien organizó; poner pide encuentro pasado y 3+ llegadas verificadas) y trigger `seguir_el_ritmo` (el ritmo pasa a las ganas nuevas que vienen de unas con ritmo). Nadie escribe el ritmo directo. Solo agrega; no toca datos |
| `20261210090000_se_libero_un_lugar.sql` | ✅ aplicada sola por la fusión automática. Función `se_armo(evento)` (¿hubo aviso 'se_armo'?), columna `se_armo` al final de `eventos_resumen` y `validar_inscripcion()` reemplazada: si ya se armó y alguien se bajó después de la decisión, otra persona puede entrar hasta la última inscripción aunque esté bajo el mínimo. Solo reemplaza funciones y la vista; no toca datos |
| `20261211150000_suscripciones_aviso.sql` | ✅ aplicada sola por la fusión automática. Tabla `suscripciones_aviso` (Te avisamos: el permiso de cada teléfono para recibir avisos con DORA cerrada). Cada quien agrega, ve y quita solo las suyas; las llaves solo las lee el servidor. Solo agrega; no toca datos |
| `20261212150000_foto_de_perfil_solo_adultos.sql` | ✅ aplicada sola por la fusión automática. Reemplaza las políticas de subida `perfil_fotos_subir` y `perfiles_archivo_subir`: además de ser lo propio, la cuenta tiene que ser 18+ (`es_adulto`). Sin rostros de menores desde la base. Y `perfiles_archivo_ver`: la dueña siempre ve su carpeta, así quitar una foto borra también el archivo (antes quedaba huérfano). No toca datos |
| `20261215210000_ganas_por_armarse.sql` | ✅ aplicada sola por la fusión automática. Función `ganas_por_armarse()` (/se-arma, sin cuenta): hasta 10 ganas de adultos que todavía aceptan gente, primero las que menos faltan; qué, día, zona, mínimo y cuántos van. Nunca personas, hora ni lugar exacto; nunca de estudiantes ni de instituciones. Solo agrega; no toca datos |
| `20261216150000_resultado_publico_ganas.sql` | ✅ aplicada sola por la fusión automática. Función `resultado_publico_ganas()` (¿Se armó?, sin cuenta): de unas ganas de adultos que ya terminaron, si se armó, cuántos se sumaron y cuántos llegaron verificados (desde 3). Nunca personas, hora ni lugar exacto; nunca de estudiantes ni de instituciones. Solo agrega; no toca datos |
| `20261216190000_de_donde_llegan.sql` | ✅ aplicada sola por la fusión automática. Tabla `origen_de_perfil` (por qué enlace llegó cada persona: tiktok, instagram, whatsapp u otro; se anota una vez al crear el perfil y nadie la lee) y función `llegaron_por(origen)`: 3 conteos de 30 días, solo para admins. Solo agrega; no toca datos |
| `20261217180000_me_gustaria.sql` | ✅ aplicada sola por la fusión automática. Tabla `quereres` ("Me gustaría": qué idea querría hacer cada persona 18+ en una zona; vale 30 días, hasta 10 por persona; cada quien solo ve, agrega y quita lo suyo) y función `quereres_por_zona(zona)`: cuántas personas por idea, solo desde 3 y nunca quiénes. Solo agrega; no toca datos |
| `20261218030000_te_avisamos_envio.sql` | ✅ aplicada sola por la fusión automática. Tablas `llave_de_envio` (huella del secreto del servidor) y `envios_aviso` (qué pasó con cada aviso), que nadie lee desde la app, y las funciones del envío de Te avisamos: `guardar_huella_de_envio` (solo admin), `tomar_avisos_para_telefono`, `marcar_envio` y `quitar_suscripcion_vencida` (piden el secreto; sin él no devuelven ni cambian nada). Solo agrega; no toca datos |
| `20261219030000_confianza_publica_ganas.sql` | ✅ aplicada sola por la fusión automática. Función `confianza_publica_ganas()` (Quién arma esto, sin cuenta): de unas ganas de adultos que vienen, si una persona de DORA las revisó y, desde 3 llegadas verificadas, cuántos encuentros juntó antes quien las arma y cuántas personas llegaron. Nunca quién es; nunca de estudiantes ni de instituciones. Solo agrega; no toca datos |
| `20261220030000_textos_revisados.sql` | ✅ aplicada sola por la fusión automática. Tabla `textos_revisados` (el texto que sí leyó una persona de DORA, de los presenciales aprobados que después cambiaron; solo la lee un admin), su disparador y las funciones `aceptar_texto()` y `volver_al_texto_revisado()` (solo admin). `confianza_publica_ganas()` deja de decir "revisado" mientras el texto sea otro. No aplica hacia atrás. Solo agrega; no toca datos |
| `20261220190000_numeros_ocultos.sql` | ✅ aplicada sola por la fusión automática. "Aquí nadie ve tu número" también en la base: disparadores en `publicaciones`, `comunidades` y `eventos` que cambian un teléfono por `[número oculto]` y frenan un chat o un grupo con el mensaje de la app. Las mismas reglas de `dominio/contacto.ts`, con una sola lista de casos (`dominio/contacto.casos.ts`). No aplica hacia atrás. Solo agrega; no toca datos |
| `20261221030000_cancelar_ganas.sql` | ✅ aplicada sola por la fusión automática. `cancelar_ganas(evento, motivo)` (quien organiza o un admin, antes de que empiecen), tabla `cancelaciones` y el aviso `cancelada` a quienes iban, también al borrar la cuenta. Con sesión ya nadie cambia `eventos.cancelado` a mano. `tomar_avisos_para_telefono` suma `cancelada` y `p_solo_urgentes`. Solo agrega; no toca datos |
| `20261221190000_aprobar_lo_leido.sql` | ✅ aplicada sola por la fusión automática. `aprobar_evento_leido(evento, titulo, descripcion)` (solo admin): aprueba unas ganas que esperan revisión solo si su texto es el que se leyó. `aprobar_evento()` queda igual. Solo agrega; no toca datos |
| `20261222030000_ganas_solo_en_comunidad_nacida.sql` | ✅ aplicada sola por la fusión automática. Disparador `eventos_solo_comunidad_nacida`: con sesión ya nadie arma ganas en una comunidad abierta de menos de 3 (instituciones y ganas sin comunidad, igual; solo al crear). Solo agrega; no toca datos |
| `20261222190000_numeros_ocultos_en_el_resto.sql` | ✅ aplicada sola por la fusión automática. "Aquí nadie ve tu número" en lo que faltaba: disparadores en `puntos_encuentro.texto` (oculta teléfonos y frena chats), `eventos_hace_falta.cosa` y `eventos_enlaces.url` (frenan chats y grupos; los números de un enlace de Zoom quedan igual). Misma lista de casos que la app (`dominio/contacto.casos.ts`). Solo agrega; no toca datos |
| `20261223030000_que_dia_les_queda.sql` | ✅ corrida por la fusión automática (#269). ¿Qué día les queda? (1/3): tablas `votaciones_dia`, `votaciones_opciones` y `votaciones_votos` con RLS y permisos por columna; `proponer_dias`, `votar_dias` y `dias_de` (solo conteos, nunca quién votó qué). Votar no apunta a nadie. Solo agrega; no toca datos |
| `20261224030000_que_dia_armar.sql` | ✅ corrida por la fusión automática (#271). ¿Qué día les queda? (3/3): `ligar_votacion` (solo quien propuso, cerrada, a la hora de una opción, una vez) y el aviso `hay_dia` a quienes votaron ese horario (al publicarse o al aprobarse; menos quien organiza y sin bloqueos). Amplía la lista de tipos de aviso; no toca datos |
| `20261225030000_revisar_lo_que_hace_falta.sql` | ✅ corrida por la fusión automática (#272). Revisar un primer presencial compara también lo que hace falta (`aprobar_evento_leido` de 4 datos; la de 3 la llama con nada) y quita a `authenticated` el permiso de `aprobar_evento`. No toca datos |
| `20261226030000_regla_24h_asegurada.sql` | ⏳ la corre la fusión automática. Asegura que un presencial decide 24 h antes: quita la regla de 48 h y la de 24 h si existen y vuelve a poner la de 24 h (`not valid`); `ultima_inscripcion()` igual a la de hoy. No toca datos |
| `20261227030000_segui_mi_encuentro.sql` | ⏳ la corre la fusión automática. "Seguí mi encuentro" (1/2): tabla `seguimientos` (solo el hash del código, vence 3 h después del fin, uno vigente por persona y encuentro), `crear_seguimiento()` (18+, va u organiza un presencial) y `leer_seguimiento()` para quien abre el enlace sin cuenta. Solo agrega; no toca datos |
| `20261228030000_algo_no_estuvo_bien_revision.sql` | ⏳ la corre la fusión automática. "Si algo no estuvo bien" (1/2): `tiene_reporte_sin_revisar()` (interna) y `revisar_evento()` con `create or replace`: un "Algo no estuvo bien" de quien llegó manda a revisión el próximo presencial de quien organizó, hasta que una persona apruebe uno. Solo agrega lógica; no toca datos |
| `20261229030000_que_dia_tomar_a_las_48h.sql` | ⏳ la corre la fusión automática. ¿Qué día les queda? (4/3): `dia_ganador_de()` (interna) y `ligar_votacion()` con `create or replace`: 48 h después del cierre sin armarse, quien votó el día ganador puede armarla a esa hora; sigue siendo una sola vez. Solo agrega lógica; no toca datos |
| `20261230030000_recien_llegue_origen.sql` | ⏳ la corre la fusión automática. "Recién llegué" (2/2): `origen_de_perfil.llego_de` acepta también `recien_llegue` (check nuevo `not valid` con la lista de antes más ese, y se quita el viejo). No toca datos |
| `20261231030000_talleres.sql` | ⏳ la corre la fusión automática. "Ganas del taller" (1/2): tabla `talleres` (solo admin), `taller_por_codigo()` para la página pública, origen `taller` con `origen_de_perfil.taller_id` (check nuevo `not valid` y se quita el de la lista anterior) y `llegaron_por_taller()` (solo admin). Solo agrega. No toca datos |
| `20270101030000_taller_para_anotar.sql` | ⏳ la corre la fusión automática. "Ganas del taller" (2/2): `taller_para_anotar(p_codigo)` (solo authenticated) da el id de un taller activo por su código, para anotar el origen `taller` al crear el perfil. Solo agrega una función. No toca datos |
| `20270102030000_horas_dora.sql` | ⏳ la corre la fusión automática. "Horas de DORA" (1/2): tabla `horas_dora` (zona, día, hora; la lee quien tiene sesión, la cambia solo admin), máximo 4 activas por zona con un trigger. Arranca vacía. Solo agrega. No toca datos |
| `20270103030000_pantalla_taller.sql` | ⏳ la corre la fusión automática. "Pantalla del taller" (1/2): `pantalla_taller(p_codigo)` (anon y authenticated) da para el proyector el nombre del taller, `entrados` (vacío con menos de 5), título y hora de sus ganas, `faltan` (con `minimo_efectivo`, nunca menos de 0) y `se_armo`. Mismo filtro que `taller_por_codigo`. Nunca columnas de persona. Solo agrega una función. No toca datos |
| `20270104030000_seguimos.sql` | ⏳ la corre la fusión automática. "¿Seguimos?" (1/2): tipo de aviso `comunidad_callada`, tabla `seguimos_ahora_no` (cada quien inserta y lee solo lo suyo), `organiza_la_comunidad()` y `avisar_si_esta_callada(p_comunidad)` (solo quien organiza; avisa una vez por silencio y máximo 1 por semana). Solo agrega. No toca datos |
| `20270105030000_lugar_responde.sql` | ⏳ la corre la fusión automática. "El lugar responde" (1/2): tipo de aviso `lugar_respondio`, tabla `aviso_lugar` (solo el hash del código; la respuesta la leen quien organiza, quienes van y admins), `crear_aviso_lugar(evento)` (solo quien organiza, nunca institución ni estudiantes), `ver_aviso_lugar(codigo)` y `responder_aviso_lugar(codigo, respuesta)` sin cuenta (4 campos, una sola respuesta antes del fin). Solo agrega. No toca datos |
| `20270106030000_resumen_colegio.sql` | ⏳ la corre la fusión automática. "Lo que movió tu colegio" (1/2): `resumen_colegio(p_comunidad, p_mes)` (solo el gestor verificado de la comunidad oficial o un admin) da encuentros armados, llegaron, volvieron y por área del mes; toda cifra con menos de 5 personas sale null. Nunca columnas de persona. Solo agrega una función. No toca datos |
| `20270107030000_hito_de_comunidad.sql` | ⏳ la corre la fusión automática. Hitos celebrados (1b): `hito_de_comunidad(p_comunidad)` (solo miembros o admin) da el escalón 10/25/50/100/250 de personas distintas con llegada verificada en la historia de la comunidad, o null; nunca el número exacto ni datos de personas. Solo agrega una función. No toca datos |
| `20270108030000_tu_cielo.sql` | ⏳ la corre la fusión automática. Tu cielo (1/2): `brillo_de_mis_comunidades()` (personas distintas con llegada verificada en los últimos 7 días, por cada comunidad de quien pregunta, sin quien organiza) y `lazos_de_mis_comunidades()` (pares de sus comunidades con 2 o más personas en común sin contarla; solo el conteo). Anon no puede. Solo agrega funciones. No toca datos |
| `20270109030000_tarjetas_cerradas.sql` | ⏳ la corre la fusión automática. Hace un mes (1/2): tabla `tarjetas_cerradas (perfil_id, tipo, clave, creado)` para no volver a mostrar una tarjeta que la persona cerró con la X (`hace_un_mes`, `segunda_vez`). RLS: cada quien ve, agrega y quita solo lo suyo; insert solo `tipo` y `clave`; anon nada. Solo agrega una tabla. No toca datos |
| `20270110030000_tu_segunda_vez.sql` | ⏳ la corre la fusión automática. Tu segunda vez (1/2): `ganas_para_tu_segunda_vez()` (a quien tiene exactamente 1 llegada verificada de hace 3 a 14 días y no está apuntado a nada futuro: hasta 3 ganas abiertas, presenciales en el catálogo, de su comunidad o interés, que puede ver; con `apuntados` y `conocidos`, null bajo 2; nunca ids de persona). Anon no puede. Solo agrega una función. No toca datos |
| `20270111030000_cuaderno_segunda_vez.sql` | ⏳ la corre la fusión automática. Del 1.º al 2.º (1/2): `cuaderno_segunda_vez()`, solo para admins (a otro, error; anon no puede). Una fila: `primeras_llegadas` (primera llegada verificada, no cancelado, de hace 21 días o más), `con_segunda` (de esas, otra llegada verificada dentro de los 21 días siguientes) y cuántas veces cerraron "Tu segunda vez" y "Hace un mes". Cada cifra bajo 3 sale null. Nunca ids, nombres ni fechas por persona. Solo agrega una función. No toca datos |
| `20270112030000_cielo_de_guatemala.sql` | ✅ aplicada sola por la fusión automática (#314). Cielo de Guatemala (1/2): `cielo_de_guatemala()`, pública, personas con llegada verificada esta semana por departamento (solo comunidades abiertas, sin estudiantes; departamento con menos de 5 no sale, total null si son menos de 5). Solo agrega una función; no toca datos |
| `20270113030000_si_llueve.sql` | ⏳ la corre la fusión automática. Si llueve (1/2): `lugares.techado` (false por defecto, solo un admin lo cambia) y `eventos.plan_b_lugar_id` (se declara al crear; sin llave foránea para no romper `eventos(lugares(...))`). El trigger `eventos_plan_b` exige un plan B del catálogo, techado, de la misma zona y distinto del lugar del encuentro. Solo agrega; no toca datos |

## Cambiar la base de datos

Nunca se edita una migración ya aplicada. **Orden de siempre:** rama → pull request → correr el SQL en Supabase → fusionar. En los PR del equipo, los dos últimos pasos los hace solo la fusión automática (`docs/FUSION.md`): cada archivo corre en una sola transacción, así que nada de `begin;`/`commit;` ni `concurrently`. Para no romper la app en vivo, los cambios van en dos tiempos: primero se **agrega** lo nuevo (el código viejo sigue funcionando), y cuando el código nuevo ya está publicado, otra migración **quita** lo viejo. Cada cambio es un archivo nuevo en `supabase/migrations/`
(`AAAAMMDDHHMMSS_que_cambia.sql`) con su prueba en `supabase/pruebas/`. `npm test` debe pasar.
Toda tabla nueva: `enable row level security`, políticas explícitas y permisos por columna.
