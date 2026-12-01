# Arquitectura de DORA

Este documento es el mapa: qué es cada cosa, dónde vive y dónde se cambia cuando algo falla.
Al día: 25 oct 2026 (turno de domingo del Arquitecto).

## Dos apps en el mismo repo

| | Plataforma real (`web/`) | Prototipo (`app/`) |
|---|---|---|
| Estado | **Donde se trabaja.** Beta con gente real: 23 nov 2026 | Congelado desde el 20 oct 2026 |
| Tecnología | Next.js 16 + TypeScript + Supabase (Postgres) | HTML + CSS + JS en piezas, un solo archivo al publicar |
| Dónde corre | Vercel (https://dora-eight-sable.vercel.app) | Artifact de Claude |
| Cuentas | Propias: Google o código por correo | Las de Claude |
| Seguridad | Reglas en la base (RLS) probadas en cada PR | La del prototipo |

El paso a paso para conectar Supabase y Vercel está en `web/README.md`.

## Plataforma real: las capas

```
app/  ──►  componentes/  ──►  datos/  ──►  dominio/
rutas      piezas de UI       única puerta   reglas de DORA,
delgadas                      a Supabase     puras y probadas
```

| Capa | Carpeta (`web/src/`) | Qué hace | Puede usar |
|---|---|---|---|
| Dominio | `dominio/` | Reglas: nacer con 5, estados de unas ganas, perfil 18+, lugares, números ocultos | nada (ni React ni Supabase) |
| Datos | `datos/` | Lee y escribe en Supabase; sesión (`sesion.ts`); busca lugares en el mapa (`mapa.ts`, OpenStreetMap vía Photon, sin clave) | dominio |
| Componentes | `componentes/<tema>/` | Formularios, tarjetas, barra inferior, marca | datos, dominio |
| Rutas | `app/` | Cada carpeta es una página; las acciones del servidor viven en `acciones.ts` junto a su página | todo lo de arriba |
| Base | `supabase/migrations/` | Tablas, funciones y RLS. Su prueba en `supabase/pruebas/` | — |

**Reglas de oro:** una capa nunca usa una de su izquierda. Las páginas nunca hablan con Supabase directo. Toda lectura de sesión va dentro de un `<Suspense>` (Cache Components). Colores y medidas solo en `estilos/tokens.css`.

## Datos (plataforma real)

Todas las tablas tienen RLS. "Con sesión" = cualquier persona que entró.

| Tabla | Qué guarda | Quién la ve |
|---|---|---|
| `perfiles` | nombre, rol, intereses (1 a 5), 18+ (la foto no se guarda: sale de la cuenta de Google, `avatar_url` de la sesión; los 4 logros de arranque del perfil se calculan con lo que ya existe, `dominio/perfiles.ts`) | con sesión |
| `admins` | quién administra DORA (hoy, Adrián) | se consulta con `es_admin()` |
| `comunidades` · `miembros` · `gestores` | comunidad, tema, quién está, quién la gestiona; nace con 3 (`nace_comunidad()`, `NACE` en `dominio/catalogos.ts`); `forma_de_entrar`: abierta · primer_encuentro · invitacion (la elige quien la crea); `instagram` · `tiktok` · `web` (solo abiertas, las pone quien la creó con `guardar_redes_de_comunidad()`, reglas en `dominio/redes.ts`) y `de_creador` (marca "Creador", solo un admin con `marcar_creador()` desde /admin/creadores; el perfil de quien creó una abierta la enlaza) | con sesión |
| `verificaciones` | pedidos para gestionar una institución | quien pidió y admins |
| `eventos` | unas ganas: qué, cuándo, dónde (`lugar_id`), mínimo, `revision` (`no_requiere`, `pendiente`, `aprobada`, `rechazada`) | con sesión; en revisión o rechazadas, solo quien organiza y admins |
| `eventos_enlaces` | enlace de lo virtual | solo quien va (`puede_ver_enlace`) |
| `inscripciones` | quién dijo "Yo también"; `invitado_por` (lo revisa un disparador; la app no lo lee); `confirmado_en` ("Sí, voy" del día antes: solo la pone la propia persona y no se lee directo, sino con `confirmaciones_de`) | con sesión |
| `lugares` | catálogo de lugares públicos (nombre, tipo, dirección, zona, si se consume, activo, `estado` en_revision/aprobado/rechazado, `osm_id` y `tipo_osm` de OpenStreetMap, `latitud`/`longitud` del LUGAR, `propuesto_por`) | aprobados y activos: con sesión; en revisión: quien lo propuso, quien arma ganas ahí y admins. `propuesto_por` no lo lee nadie desde la app |
| `publicaciones` | muro de cada comunidad | según la comunidad |
| `pedidos` · `votos_pedido` | "quiero aprender…" y sus votos | con sesión |
| `reportes` | reportes de contenido | solo admins (la persona solo escribe) |
| `avisos` | avisos dentro de la app: faltan 2, se armó, aprobada, rechazada, bienvenida, por tu invitación (`sobre_perfil` = de quién habla), ¿seguís yendo? (el día antes de un presencial) quedaron pocos (alguien canceló a menos de 24 h y bajaron del mínimo) y no encuentra el lugar (`sobre_perfil` = quién; lo recibe quien organiza) (los crean disparadores; uno por tipo, persona y ganas) | cada quien ve y marca como leídos solo los suyos; nadie los crea desde la app |
| `llegadas` | "Ya llegué" en unas ganas en persona (`verificada` sí/no la calcula el teléfono contra las coordenadas del lugar, radio 150 m; aquí no hay coordenadas) | la ven las personas apuntadas y admins; cada quien marca la suya, solo de 30 min antes a 1 h después de la hora |
| `en_camino` | "Voy en camino" de un toque (30 nov, ítem s21-2): `evento_id`, `perfil_id` (PK de los dos: un aviso vigente, el último gana), `estado` (`voy`, `tarde` o `perdido`), `actualizado`. Sin texto ni teléfonos. Solo se escribe con `avisar_en_camino(evento, estado)`: apuntada y confirmada (`confirmado_en`), presencial vigente, de 2 h antes a 1 h después de la hora; "perdido" crea el aviso `no_encuentra_lugar` a quien organiza. `resumen_en_camino(evento)` da cantidades por estado a los apuntados y, solo a quien organiza o un admin, los nombres con inicial. "Tarde" no cuenta como confirmación. Reglas espejo en `web/src/dominio/en-camino.ts` | cada quien ve solo su fila; nadie escribe directo |
| `salidas_tempranas` | "Me quiero ir" → "Me voy, todo bien" (30 nov, ítem s30-1): `evento_id`, `perfil_id` (PK de los dos), `creada`. Sin motivo ni texto. Solo se escribe con `salir_temprano(evento)`: apuntada, presencial sin cancelar, de 30 min antes de la hora hasta que termina (`inicia_en + duracion_min`); tocar dos veces deja 1 fila. Las opciones "contacto de confianza" y "110" no guardan nada. Reglas espejo en `web/src/dominio/me-quiero-ir.ts` | la ve solo la persona que se fue y un admin; nunca quien organiza ni el grupo; nadie escribe directo |
| `numeros_de_perfil(perfil)` (función, 1 dic, ítem s17-1) | Cifras del perfil: `encuentros`, `comunidades`, `personas` (gente distinta que también llegó verificada) y `semanas_con_salida` (semanas de Guatemala con al menos una llegada; no seguidas, nunca racha). Solo llegadas verificadas y encuentros sin cancelar. Cada cifra menor que 3 sale null. Reglas espejo en `web/src/dominio/numeros-perfil.ts` (`semanasConSalida`, `cifrasParaMostrar`) | cualquiera con sesión (18+); sin sesión, nada; sin rankings ni comparaciones |
| `puntos_encuentro` | una línea de dónde exactamente se encuentran ("en la entrada, mesa del fondo") | la ven quien organiza, quienes se sumaron y admins; solo quien organiza la escribe |
| `repeticiones` | "¿Repetimos?" después de unas ganas (sí/no por persona) | cada quien ve y cambia solo su voto, y solo si marcó "Ya llegué" y ya terminaron; quien organiza solo ve el conteo (`contar_repetimos`) |
| `bienvenidas` | la bienvenida de quien organiza a alguien que llegó a unas ganas; la hace miembro (también en comunidades "Al primer encuentro") y le manda un aviso | la ven la persona, quien organiza y admins; solo quien organiza la da, y solo a quien marcó "Ya llegué" |
| `invitaciones` | código de "Te invitó Ana" (`?de=`), uno por persona y ganas; nunca el id en el enlace | cada quien crea y ve los suyos; `quien_invita` da solo "Ana M." si quien invitó sigue dentro |
| `senas` | seña para encontrarse ("camisa roja"), una por persona y ganas | cada quien ve y cambia la suya; las demás personas apuntadas la ven solo de 2 h antes a 1 h después de que terminan (`en_ventana_sena`) |
| `invitaciones_comunidad` | código para entrar a una comunidad "Con invitación" (`?de=`), uno por miembro y comunidad | solo un miembro lo crea; cada quien ve los suyos; `quien_invita_a_comunidad` da solo "Ana M."; se entra solo con `unirme_con_invitacion` (abiertas ya nacidas, nunca instituciones) |
| `todo_bien` | "¿Todo bien?" privado después de unas ganas en persona (`bien` + detalle opcional), uno por persona y ganas | lo ven solo la persona y los admins, nunca quien organiza; se contesta desde que empiezan hasta 7 días después (`puede_decir_todo_bien`); "Algo no estuvo bien" avisa a cada admin (aviso `algo_no_bien`, sin el detalle) |
| `publicaciones.oculta` y `reportes` | reportar una publicación (motivo de una lista); con 3 personas distintas se oculta sola (`ocultar_por_reportes`) | se reporta solo lo que se ve y nunca lo propio; la oculta la ven solo quien la escribió y los admins; el admin la deja o la oculta en /admin/reportes (`resolver_reporte`); quien creó la comunidad oculta lo ajeno de su muro (`ocultar_publicacion`, solo ocultar); tope por hora: 10 publicaciones y 20 reportes por persona |
| `eventos.viene_de` | las ganas anteriores (de la misma persona) de las que vienen estas: "Probemos otro día" o "Armarlas otra vez" | si no son propias, la base lo deja vacío; al publicarse, aviso `otra_vez` a quienes dijeron "Yo también" en las anteriores (nunca a quien organiza) |
| `dora_ci.migraciones` | qué archivo de migración ya corrió la fusión automática y cuándo (`docs/FUSION.md`) | nadie de la app (esquema aparte, sin permisos para anon ni authenticated) |

- **"¿Ya estás en casa?" es calculado, sin tabla nueva** (ítem s8-1): sale de `llegadas` + `todo_bien` + hora de inicio y `duracion_min`. A quien marcó "Ya llegué" y no contestó "¿Todo bien?" se le pregunta de 30 min a 12 h después del fin (`tocaPreguntarSiYaEnCasa` en `web/src/dominio/llegadas.ts`); el mensaje lo manda la persona por WhatsApp a quien quiera (`textoYaEnCasa`). La tarjeta (s8-2, `componentes/eventos/YaEnCasa.tsx`) sale en Mi semana y en la página del encuentro en lugar del "¿Todo bien?" de ese encuentro (`repartirDespuesDelEncuentro` + `pendientesDespuesDelEncuentro` en `datos/eventos.ts`): "Sí, ya estoy" guarda un "Todo bien" y abre wa.me; "Todavía no" la cierra en ese teléfono (localStorage) y deja el "¿Todo bien?". El equipo ve en `/admin/resultados` "Sin confirmar a las 12 h": por encuentro en persona de las últimas 48 h, cuántas personas llegaron y siguen sin "¿Todo bien?" (`sinConfirmarA12h` en `datos/eventos.ts`), solo números.

Vistas: `comunidades_resumen` y `eventos_resumen` (cuentan miembros e inscritos con los permisos de quien pregunta) y `resultados_eventos` (de cada encuentro en persona que ya empezó: se armó, sumados, llegaron, verificados; solo admins y quien organiza, nada por persona; pantalla `/admin/resultados`).
Funciones clave: `vista_publica_ganas` (lo único que ve alguien sin cuenta: la vista previa de unas ganas), `vista_publica_comunidad` y `ganas_publicas_de_comunidad` (la vista previa de una comunidad abierta para compartir: nombre, de qué se trata, cuántos son, cómo se entra, quién invitó y hasta 3 próximas ganas con día y zona; nunca quiénes son, ni hora ni lugar exacto, nunca instituciones), `invitador_de` y `quien_invita` ("Te invitó Ana"), `van_juntos` (con quién vas: quien te invitó y a quienes invitaste), `nombre_con_inicial`, `puede_unirse_directo` ("Unirme" solo en comunidades abiertas o que todavía no nacen), `es_admin`, `es_miembro`, `es_organizador`, `cupos_ocupados`, `validar_inscripcion` (frena inscripciones fuera de tiempo o en revisión), `revisar_evento` (pone en revisión el primer presencial de cada organizador), `aprobar_evento` (aprueba también su lugar nuevo) / `rechazar_evento` / `rechazar_lugar` (rechaza el lugar nuevo y todas las ganas que lo esperaban), `proponer_lugar` (la única puerta para que un lugar del mapa entre en revisión: solo tipos públicos, sin duplicados, tope de 5 por persona), `apuntar_organizador_al_aprobar` (al aprobarse, quien organiza queda apuntado), `unir_creador`, `esta_inscrito` y `en_ventana_de_llegada` (para "Ya llegué"), `avisar_por_inscripcion` y `avisar_por_revision` (crean los avisos), `pedir_confirmaciones` (crea el "¿Seguís yendo?" de los presenciales que empiezan en 18 a 30 h; la corren el despertador y Mi semana, sin repetir), `confirmar_asistencia` ("Sí, voy": pone `inscripciones.confirmado_en` solo de quien la llama), `confirmaciones_de` (quién confirmó: lo ve quien organiza; el resto, solo lo suyo) y `avisar_quedaron_pocos` (al cancelar).

**Formas nuevas que vienen** (se documentan aquí al entrar):

- `recuerdos` (semana del 2 nov, ítems s5-3 y s5-4): fotos de un encuentro en persona que ya terminó. Columnas: `id`, `evento_id`, `perfil_id`, `ruta` (archivo en el bucket privado `recuerdos` de Storage, nunca público), `creado`, `oculta`. Las sube solo quien marcó "Ya llegué" (`llegadas`), de que terminan hasta 7 días después, máximo 3 por persona y ganas, comprimidas en el teléfono (1 MB o menos). Las ven solo las personas apuntadas a esas ganas y admins, con enlaces firmados de corta vida. Nunca en comunidades de una institución (estudiantes: sin rostros de menores). Se reportan como las publicaciones (3 reportes → se oculta). Base: migración `20261103010000_recuerdos.sql` (archivo en `<evento>/<persona>/<nombre>.jpg|webp`, la base exige esa forma); reglas en `web/src/dominio/recuerdos.ts`.
- "Fuimos 6" (12 nov, ítem s9-1): sin datos nuevos. Quien marcó "Ya llegué" comparte por WhatsApp cuántos llegaron (nunca quiénes), qué, el lugar y el día, con su código `?de=` hacia sus próximas ganas de esa comunidad o, si no hay, la comunidad. Nunca en una institución. Reglas: `textoFuimos`, `destinoDeFuimos` y `puedeCompartirLoQueFue` en `web/src/dominio/recuerdos.ts`.
- `zonas_de_perfil` (ítem s5-10, en su propia tabla y no en `perfiles` porque perfiles la leen otras personas): la zona de la persona elegida de una lista cerrada (`dominio/zonas.ts`, ej. "Zona 10", "Mixco", "Antigua"), nunca dirección ni coordenadas. Solo la ve y la cambia su dueña; sin zona = sin fila. "Cerca" pone primero las ganas cuyo lugar está en la misma zona (`esDeTuZona`). Opcional; sin zona, Cerca sigue igual. Quien todavía no tiene ganas ve arriba de Cerca hasta 3 de su zona que ya esperan gente, las más cerca de armarse primero (`primerasDeTuZona`, ítem s10-1).
- `cuaderno_beta()` (13 nov, ítem s10-2): función solo para admins que devuelve 7 cantidades de todo DORA (`con_cuenta`, `con_perfil`, `en_ganas`, `en_ganas_armadas`, `llegaron`, `contestaron`, `volvieron`), nunca ids ni nombres. Pantalla `/admin/cuaderno`; `dominio/cuaderno.ts` calcula el % sobre el paso anterior, marca el más bajo y dice «pocas» de 1 a 2.
- `panel_de_comunidad(comunidad)` (19 nov, ítem s13-2): solo quien creó una comunidad abierta (o un admin) recibe 3 cantidades de los últimos 90 días: `apuntados`, `llegaron` (llegada verificada) y `volvieron` (2 o más). No cuenta a quien organiza cada ganas ni cuentas de menos de 7 días (`perfiles.creado`); nunca ids ni nombres; institución, error. Pantalla `/comunidades/<slug>/panel`; `dominio/panel.ts` dice «pocas» de 1 a 2 y saca la tasa de llegada solo con 3 o más.
- "Enlace para la bio" (19 nov, ítem s16-2): sin datos nuevos. Quien creó una comunidad abierta (`puedeLlevarEnlaceABio` en `dominio/comunidades.ts`; nunca una institución) copia el enlace público `/comunidades/<slug>` (con su código `?de=` si se entra "Con invitación") y baja su QR en PNG, dibujado en el servidor por `datos/qr.ts` (librería `qrcode` fijada, sin servicios externos). Pantalla en `componentes/comunidades/EnlaceParaBio.tsx`; recorrido 41.
- "Guardar en mi calendario" (20 nov, ítem s20-1): sin datos nuevos. Ya armadas (`confirmado` o `lleno`), quien está apuntada u organiza baja el encuentro como `.ics` desde `app/(con-sesion)/eventos/[id]/calendario/route.ts` (con sesión; si no puede, 404). Reglas en `dominio/calendario.ts`: `puedeGuardarEnCalendario` y `armarIcs` (RFC 5545, hora de Guatemala con TZID, aviso 2 h antes, lugar del catálogo y enlace a DORA). Nunca lleva seña, punto de encuentro ni nombres. `estoyApuntada` en `datos/eventos.ts`; recorrido 42. Desde s22-1, el botón es `componentes/eventos/BotonCalendario.tsx` y sale también en Mi semana, bajo cada ganas de "Se armó" (recorrido 44). Si unas ganas están publicadas lo dice `estaPublicada` (`dominio/eventos.ts`).
- "¿Armás el próximo?" en Mi semana (21 nov, ítem s22-2): sin datos nuevos. Sección "Para armar" debajo de "Para repetir", con el mismo `componentes/eventos/ArmarElProximo.tsx` (ahí con el nombre de la comunidad). `candidatasParaArmarElProximo` (`datos/comunidades.ts`) junta las comunidades de sus llegadas verificadas más recientes (hasta 5), cada una con las últimas ganas a las que llegó; `elegirParaArmarElProximo` (`dominio/comunidades.ts`) decide: una por comunidad, como mucho 2, nunca en una institución, y si esa comunidad ya tiene "Para repetir", gana esa. "Ahora no" es el mismo de 30 días. Recorrido 45.
- "Tu sello" (21 nov, ítem s28-1): **no agrega datos**. Cada fila de `llegadas` de la persona es un sello; `misSellos` (`datos/sellos.ts`) las lee con el título, la fecha y el lugar de esas ganas, y `armarSellos` (`dominio/sellos.ts`) numera por fecha del encuentro (el más viejo es el n.º 1) y ordena del más nuevo al más viejo. "Verificado" sale solo de `llegadas.verificada` (c02). En el encuentro, quien ya llegó ve "Llegaste. Sello n.º N"; en Mi semana, "Tus sellos" va al final (`componentes/eventos/TusSellos.tsx`), con los no verificados marcados "sin verificar" y, vacío, botón a Cerca. Sin rankings, rachas ni metas. Recorrido 37.
- "Ahora" en Mi semana (22 nov, ítem s29-1, primera parte): sin datos nuevos. Arriba de Mi semana, el encuentro en persona ya armado y publicado más cercano a la hora, con UNA acción: de 2 h a 30 min antes, "Cómo llegar" (`ComoLlegar`); en la ventana de "Ya llegué", el mismo `BotonYaLlegue` del encuentro (misma llegada). Si ya llegó, no sale. Reglas en `dominio/ahora.ts` (`momentoDelEncuentro`, `encuentroDeAhora`, `textoYaVan`); componente `componentes/eventos/Ahora.tsx`. "Voy en camino" (s21-3) y la tarjeta en Inicio entran después. Recorrido `recorridos/semana-ahora.recorrido.ts`.
- "Voy en camino" pantalla (30 nov, ítem s21-3): sin datos nuevos (usa `en_camino`, `avisar_en_camino()` y `resumen_en_camino()` de s21-2). En el encuentro presencial ya armado, de 2 h antes a 1 h después, quien confirmó ve 3 botones ("Voy en camino", "Llego un poco tarde", "No encuentro el lugar"); el último toque queda marcado y se puede cambiar. Apuntados ven solo cantidades ("1 ya va en camino"); quien organiza ve además la lista con nombre e inicial y recibe el aviso `no_encuentra_lugar`. "No encuentro el lugar" abre ahí mismo el punto de encuentro, las señas (si ya se ven) y "Cómo llegar". Sin campo de texto. Reglas en `dominio/en-camino.ts` (`puedeAvisarEnCamino`, `conteoDeFilas`, `listaParaQuienRecibe`); datos en `datos/en-camino.ts`; componente `componentes/eventos/EnCamino.tsx`. Recorrido `recorridos/en-camino.recorrido.ts`.
- "Me quiero ir" pantalla (30 nov, ítem s30-2): sin datos nuevos (usa `salidas_tempranas` y `salir_temprano()` de s30-1). En el encuentro presencial, para quien está apuntada y de 30 min antes hasta que termina, un enlace chico y neutro "Me quiero ir" abre una hoja: "Me voy, todo bien" (guarda la salida, privada), "Avisar a mi contacto de confianza" (el mismo WhatsApp de "Avisar a alguien de confianza", DORA no guarda nada) y "Es una emergencia" (`tel:110`), con la frase "Te podés ir cuando quieras…" y "DORA no es un servicio de emergencia". Sin texto ni mensajes privados; quien organiza no ve nada. Reglas en `dominio/me-quiero-ir.ts` (`puedeSalir`); datos en `datos/salidas.ts`; componente `componentes/eventos/MeQuieroIr.tsx`. Recorrido `recorridos/me-quiero-ir.recorrido.ts`.
- "Cómo llegar" (20 nov, ítem s21-1): sin datos nuevos. Quien va (u organiza) a unas ganas presenciales en un lugar aprobado del catálogo, mientras no terminen, ve "Abrir en Maps" y "Abrir en Waze" con las coordenadas del lugar (sin coordenadas, solo Maps con nombre y dirección) y la nota "Salí con tiempo". Reglas en `dominio/como-llegar.ts` (`puedeVerComoLlegar`, `enlacesParaLlegar`); componente `componentes/eventos/ComoLlegar.tsx`. Nunca lleva seña, punto de encuentro ni datos de personas; no pide ubicación. Recorrido 43.
- "Ideas para esta semana" (20 nov, ítem s23-3, pedido de Adrián): sin datos nuevos y sin bots ni perfiles falsos. Las ideas son una constante en `dominio/ideas.ts` (`IDEAS`, una por área + unas de siempre; ids estables porque viajan en el enlace). `ideasParaPersona` da 5 (hasta 4 de tus intereses + algo distinto) con el próximo sábado o domingo que todavía da 24 h para decidir (`fechaSugerida`); `llenarDesdeIdea` llena título, día y hora. Carrusel `componentes/eventos/IdeasParaEstaSemana.tsx` en Cerca: arriba con menos de 3 ganas reales, debajo si hay más; cada tarjeta dice "Idea", nunca persona, "Faltan N" ni "Yo también". "Armarlas" → `/ganas/nueva?idea=<id>` → `/comunidades/<slug>/eventos/nuevo?idea=<id>`: nada se crea hasta que la persona envía. Reemplaza a las viejas "Ideas para empezar" (`ideasParaEmpezar` de `catalogos.ts`). Recorridos 1 y 46.
- "Avisale al lugar" (14 nov, ítem s11-1): sin datos nuevos. Quien organiza unas ganas en persona ya armadas (5 o más, sin cancelar ni terminar) manda por WhatsApp, o copia, un mensaje para que el lugar les guarde una mesa: cuántos siguen apuntados, día, hora y lugar; nunca nombres. Reglas: `puedeAvisarAlLugar` y `textoAvisoLugar` en `web/src/dominio/eventos.ts`; pantalla en `componentes/eventos/AvisaleAlLugar.tsx`. El teléfono del lugar (con SQL) queda para después de la beta.
- Mínimos según riesgo (15 nov, ítem s12-1, parte 1 de la regla): `web/src/dominio/minimos.ts` es la única fuente de los números (presencial entre desconocidos 5, presencial donde todos ya coincidieron 3, virtual entre adultos 2, con institución siempre 5). `minimoDeGanas` da el mínimo y `yaCoincidieron` dice si cada persona apuntada ya llegó verificada a un mismo encuentro con otra. `MINIMO_EVENTO` sale de aquí. En la base, `minimo_efectivo(evento)` calcula lo mismo (y `ya_coincidieron(evento)`); `eventos.minimo` es lo que pidió quien organiza (5 o más, check `eventos_minimo_nace`) y nunca se guarda un mínimo menor: se calcula. `eventos_resumen.minimo_efectivo` es lo que `datos/eventos.ts` entrega como `minimo`. La comunidad nace con 3 (`nace_comunidad()`).
- `invitaciones_a_organizar_ocultas` (14 nov, ítem s8-3, pasar la batuta): `perfil_id`, `comunidad_id`, `hasta` (PK persona + comunidad). Guarda solo el "Ahora no" a "¿Armás el próximo?"; cada quien ve solo las suyas y nadie escribe directo: `ocultar_invitacion_a_organizar(p_comunidad)` pone `hasta` = ahora + 30 días con tu sesión (dos veces = una fila). La regla `tocaInvitarAOrganizar` (`dominio/comunidades.ts`, umbral `LLEGADAS_PARA_INVITAR_A_ORGANIZAR` = 2) mira llegadas verificadas en esa comunidad, si ya organizó ahí y el "Ahora no"; los datos los junta `datosParaInvitarAOrganizar` (`datos/comunidades.ts`). La pantalla llega en s8-4.

## Las 3 reglas de fuego, en el código

| Regla | Dónde se cumple |
|---|---|
| Mínimos según riesgo (comunidad 3; ganas 2, 3 o 5), nada a solas, sin mensajes privados | `nace_comunidad()` y `minimo_efectivo()` en la base, `dominio/minimos.ts`; `dominio/contacto.ts` oculta números y enlaces a chats |
| Presencial solo en lugares públicos del catálogo | `eventos.lugar_id` obligatorio en presencial; el lugar se busca en el mapa (`BuscadorLugar` + `datos/mapa.ts`) y entra con `proponer_lugar` solo si su tipo es público (`TIPOS_PUBLICOS_OSM` en `dominio/lugares.ts`, igual en la base); unas ganas en un lugar nuevo nacen en revisión. `/admin/lugares` queda como respaldo |
| El primer presencial de cada organizador lo revisa una persona | trigger `revisar_evento` + `aprobar_evento`; pantalla `/admin/revisar` con `esperaDeRevision` (promesa de 24 h) en `dominio/eventos.ts` |

## ¿Algo falla? Andá aquí

| Si pasa esto… | Revisá… |
|---|---|
| Un color, fuente o tamaño | `web/src/estilos/tokens.css` |
| Una regla (nace con 5, faltan N, se armó, 24 h antes) | `web/src/dominio/` y su prueba en `dominio.test.ts` |
| La base no deja hacer algo | la política en `web/supabase/migrations/` y su prueba en `supabase/pruebas/seguridad.test.ts` |
| No reconoce la sesión o pide entrar de nuevo | `web/src/proxy.ts` y `web/src/datos/sesion.ts` |
| Un texto en pantalla | `grep -rn "el texto" web/src` |
| La prueba de palabras falla (lema, "usted", tuteo, "evento" en pantalla) | `web/src/dominio/palabras.ts`: el mensaje dice el archivo y el texto; cambialo por voseo y "ganas"/"encuentro" |
| Un recorrido en rojo en el PR | `web/recorridos/` y las capturas del run |

## Escala: qué se rompe primero

- **100 personas (beta):** nada grave. Riesgo: listas sin límite (ítem s5-11 las corta en 30 con "Ver más") y "con sesión" que ve perfiles de todos (aceptable solo porque son mayores de 18). Quién va a unas ganas ya lo ven solo quienes van (PR #62).
- **1,000:** `inscripciones` y `perfiles` legibles por todos ya no sirven: limitar a quien comparte comunidad. Listas paginadas. Avisos con índice por persona.
- **10,000:** recomendaciones ("Cerca", "el cielo") calculadas aparte, no en cada visita; imágenes en Storage; Supabase de pruebas separado del real.

## Pendientes de arquitectura conocidos

- `20261020190000_decision_24h_y_tardios.sql`: su código ya está en `main`, pero la tabla de `web/README.md` la marca ⏳. Adrián confirma si ya corrió el SQL y se cambia a ✅.
- Antes de abrir a estudiantes (13 a 17): perfiles e inscripciones visibles solo dentro de su comunidad, y membresía aprobada por el gestor (ver `docs/SEGURIDAD.md`).
- Un Supabase de pruebas para las vistas previas (ítem ad02).
- `layout.tsx` tiene el color del tema escrito a mano (`#05060b`); con s19-1 pasa a leerse del mismo lugar que `tokens.css`.

## Instalable (PWA) y tiendas

**Antes de la beta (s19-1, s19-2):** DORA se instala desde el navegador.
- `web/src/app/manifest.ts` (convención de Next 16) con nombre "DORA", `display: standalone` y colores que salen de `estilos/tokens.css` (una prueba compara los dos para que no se separen).
- Íconos generados desde `marca/isotipo-original.png` con un script en `marca/scripts/`; el logo no se redibuja.
- Service worker propio (`web/public/sw.js`), sin librerías: solo guarda archivos estáticos (`/_next/static`, íconos) y la página `/sin-internet`. **Nunca** guarda páginas con sesión, respuestas de Supabase ni fotos de recuerdos: lo de una persona no se queda en un teléfono prestado.
- La invitación a instalar es una regla en `dominio/` (`tocaInvitarAInstalar`) y una pieza en `componentes/`; no sale si DORA ya abre instalada.

**Después de la beta (dic 2026 – ene 2027):** App Store y Google Play envolviendo `web/` con Capacitor (la app nativa abre la web real, así cada PR sigue llegando sin pasar por las tiendas). Para que Apple no la rechace por ser "solo una web" suma lo nativo: avisos push, "Ya llegué" con el GPS del teléfono y compartir nativo. Las tiendas exigen además: borrar la cuenta desde la app, reportar contenido (ya existe) y, si se entra con Google, también "Entrar con Apple". Plan y fechas en el Centro (`config/arquitectura` → `tiendas`).

## Prototipo (`app/`, congelado)

Piezas en `app/fuente/` que un constructor (`herramientas/construir.py`) une en `app/dist/dora.html` según `app/piezas.json`. Capas: núcleo → datos → vistas → hojas → servicios → acciones → arranque. Sus datos viven en la base de Claude (`posts`, `eventos`, `pedidos`, `comunidades`, `miembros`, `reportes`, `verificaciones`; perfil en `data/users/{cuenta}/perfil`). No recibe mejoras; si algún día se toca, el flujo está en `CLAUDE.md`.
