# Seguridad en DORA

DORA existe para que desconocidos con intereses en común se encuentren. Por eso la seguridad no es un detalle de la pantalla: es parte del diseño, y las reglas importantes las hace cumplir **la base de datos** (RLS, triggers), no solo la app.

**La idea en una frase:** que DORA sea una mala herramienta para alguien con malas intenciones. Que sea difícil atraer a alguien a solas y fácil rastrear a quien lo intente.

Lo malo casi siempre pasa cuando se juntan tres cosas: **a solas**, en un **lugar privado** y **sin nadie que sepa**. Cada regla de aquí quita una de esas tres.

> Ninguna app puede prometer riesgo cero. Lo que sí prometemos es que DORA nunca va a facilitar un encuentro a solas, en un lugar privado, sin que nadie sepa.

---

## Las 3 reglas de fuego (innegociables)

### 1. Desconocidos sí, a solas nunca
- **Mínimos según el riesgo (decisión de Adrián, 14 nov 2026).** Un evento despega solo si llega a su mínimo (o al que ponga quien organiza, si es mayor):
  - **Presencial entre desconocidos: 5**, en lugar público del catálogo. Esto no se mueve.
  - **Presencial con gente que ya coincidió:** 3, solo si cada persona apuntada tiene una llegada verificada a un mismo encuentro de DORA con al menos otra de ellas (la base lo comprueba; si no, el mínimo es 5).
  - **Virtual: 2**, solo entre adultos, con el enlace dentro de las ganas (sin mensajes privados). Con estudiantes o dentro de una institución, el mínimo sigue en 5.
  - **Comunidad:** nace con 3.
  - Las reglas viven en un solo lugar (`dominio/` y la base) para poder ajustarlas según lo que pida la gente. La persona solo ve cuántos faltan.
- Un evento presencial que **24 horas antes** no tiene su mínimo **se cancela solo** (es la hora de la decisión).
- Si ya llegó a su mínimo, se puede sumar gente tarde, mientras haya cupo: hasta **1 hora antes** en un presencial y hasta que empiece en uno virtual. Nadie llega nunca a un grupo presencial de desconocidos de menos de 5.
- No hay encuentros presenciales uno a uno ni mensajes privados.
- **Creadores y marcas:** pasan por las mismas 3 reglas. Una quedada de más de 50 personas la revisa una persona aunque no sea el primer presencial de quien la arma. Con menores: ven contenido de marcas, nunca publicidad dirigida por sus datos, y no entran a quedadas de creador ni de marca fuera de su institución.
- Los teléfonos y correos nunca se muestran.

### 2. Presencial = lugar público del catálogo, nunca una dirección suelta
- Un evento presencial solo se puede hacer en un **lugar del catálogo de DORA**: bibliotecas, universidades e instituciones verificadas, áreas comunes de centros comerciales, coworkings, cafés grandes, espacios municipales. Son lugares abiertos al público, con gente y con encargado.
- **Dos niveles:** hoy todos son **públicos**: DORA no dice que el lugar respalde nada ni tiene un acuerdo con él. **Aliado** es el lugar que pide recibir grupos de DORA (le conviene: llegan clientes); ese sí sabe que hay un evento.
- Cada lugar dice si **ahí se consume** (un café) o no (una biblioteca), para que nadie llegue a ocupar mesas sin saberlo.
- Casas particulares no. "Te mando la ubicación después" no existe.

### 3. El primer presencial se revisa
- El **primer evento presencial** de cada organizador pide contar por qué y para quién es, y lo revisa una persona de DORA antes de publicarse.
- Desde ahí, la confianza se gana por escalones: eventos más grandes solo con buen historial (eventos que sí se hicieron y sin reportes).
- **Si algo no estuvo bien** (s67-1): si alguien que llegó a un presencial contesta "Algo no estuvo bien", el próximo presencial de quien lo armó vuelve a pasar por una persona de DORA antes de publicarse. No es sanción ni etiqueta pública, y nunca se dice quién reportó; al aprobarlo, todo sigue como antes (`revisar_evento`, migración `20261228030000`). En pantalla (s67-2): quien organiza lee "Tu próximo encuentro en persona lo mira una persona de DORA primero (≈1 día). Mientras tanto podés armar unas ganas virtuales." (nunca quién ni qué); la admin lo ve arriba de /admin/cuidado como "Su próximo presencial espera tu revisión" y lo aprueba ahí con el mismo flujo de /admin/revisar; /familias lo dice.
- Asistir no pide nada extra: la seguridad del asistente la dan el lugar público, el grupo y el contacto de confianza.

---

## Ubicación: el cálculo se hace en el teléfono (31 oct 2026)

DORA aprende de lo que pasa (como Waze), pero **nunca guarda dónde está una persona**.

- **"Ya llegué" verificado:** solo en la ventana del encuentro (30 min antes a 1 h después). Al tocarlo, el navegador pide la ubicación **una vez** y el teléfono compara contra las coordenadas **del lugar** (radio de unos 150 m). A la base sube solo `verificada: sí/no` y la hora. **Nunca** coordenadas ni distancias de personas.
- Si la persona niega el permiso, "Ya llegué" funciona igual, sin verificar. Nadie queda fuera por eso.
- Es web: no hay rastreo en segundo plano, y es a propósito.
- Las coordenadas que sí se guardan son las **de los lugares** del catálogo (son públicos).
- Lo que DORA calcula con esto (si unas ganas se arman, cuántos llegan, la salud de un lugar) es para que DORA sugiera mejor. **Nunca** se vuelve nota, ranking ni conteo público de una persona.
- **Por dónde llegó cada persona** (TikTok, Instagram o WhatsApp; `origen_de_perfil`) se anota una vez al crear el perfil y no lo lee nadie, ni un admin: solo sale en conteos (`llegaron_por`, solo admins).
- **Lo que a cada persona le gustaría hacer** (`quereres`: idea del catálogo y zona, nunca dirección) lo ve solo ella. Hacia afuera sale un número por zona (`quereres_por_zona`), solo a personas 18+ y solo desde 3 personas; nunca quiénes. Vale 30 días y se borra con la cuenta.
- **El teléfono donde alguien recibe avisos** (`suscripciones_aviso`) solo sale de la base para quien tenga el secreto del servidor, que nace de la clave privada de avisos. La base guarda solo su huella, y sin el secreto no devuelve nada. Lo que sale para mandar un aviso nunca lleva nombres.

---

## Qué ve alguien sin cuenta (1 nov 2026)

Quien abre el enlace de unas ganas sin tener cuenta ve solo una vista previa (`vista_publica_ganas`): qué, qué día (sin hora), en qué zona, de qué comunidad, cuántos faltan y, si el enlace trae un código válido, el nombre con inicial de quien lo invitó. Nunca el lugar exacto, la hora, el punto de encuentro ni quiénes van: eso se ve al sumarse con cuenta (18+). Sin cuenta no se puede leer ninguna tabla. Las ganas para estudiantes, en revisión o canceladas no se muestran.

La base también puede decir en qué se apoya la confianza (`confianza_publica_ganas`): si una persona de DORA revisó ese encuentro presencial con el texto que se ve hoy (si cambian el título o la descripción después, deja de decirlo hasta que un admin lo acepte) y, si quien lo arma ya juntó gente, cuántas veces y cuántas personas distintas llegaron. Nunca dice quién lo arma: el enlace lo abre cualquiera. Cuentan solo las llegadas verificadas de encuentros que ya terminaron, sin quien organiza ni cuentas de menos de 7 días, y un encuentro con menos de 3 no suma. Las de estudiantes o de una institución no salen. Los textos dicen hechos, nunca "seguro" ni "garantizado".

Cuando unas ganas ya terminaron, el mismo enlace cuenta el resultado (`resultado_publico_ganas`): qué, qué día, en qué zona, si se armó, cuántos se sumaron y cuántos llegaron verificados. Solo números, nunca personas; con menos de 3 llegadas no se dice cuántas. Mientras el encuentro está pasando no se cuenta nada, y las de estudiantes o de una institución no salen nunca.

`/se-arma` (el enlace de la bio) es la única lista que se ve sin cuenta y trae los mismos datos: qué, día, zona y cuántos faltan, de hasta 10 ganas de adultos. Nunca sale nada de estudiantes ni de una institución.

Los enlaces de invitación llevan un código de 8 letras y números (`?de=`), nunca el id de una persona. Quién invitó a quién lo guarda la base, pero no se puede leer desde la app; solo se usa para el aviso a quien invitó y para "Van juntos", que ven únicamente esas dos personas.

Una comunidad "Con invitación" se entra solo con el enlace de un miembro (`unirme_con_invitacion`): la base revisa el código y que quien invitó siga dentro. Nunca sirve para una institución.

## Contacto de confianza y "¿Todo bien?" (1 nov 2026)

Desde que empiezan unas ganas en persona y hasta 7 días después de que terminan, quien iba (y quien organiza) contesta en privado "Todo bien" o "Algo no estuvo bien", con un detalle opcional. Lo leen solo la persona y el equipo de DORA (`/admin/cuidado`), nunca quien organiza ni el grupo. "Algo no estuvo bien" le llega como aviso a cada admin, sin el detalle. La pantalla recuerda llamar al 110 si es una emergencia.

Antes de que terminen, quien va puede "Avisar a alguien de confianza": un mensaje de WhatsApp que manda la persona misma, con qué, el lugar público, a qué hora termina y "si no te escribo para las …, llamame". DORA no guarda ni el contacto ni el mensaje.

**Seguí mi encuentro (s66-1, 23 dic 2026):** a ese mensaje se le puede sumar un enlace para que la persona de confianza vea, sin cuenta, solo esto: primer nombre e inicial, qué es, el lugar del catálogo con su dirección, a qué hora empieza y termina, y si ya llegó ("Ya llegué") o ya dijo que está en casa, con la hora. DORA guarda un código que vence, no el contacto ni el mensaje: del código queda solo su huella (hash), vence 3 h después del fin y la persona lo apaga cuando quiera. Nunca muestra ubicación, otras personas, la seña, el punto de encuentro ni si se fue temprano. Solo cuentas 18+. No es un servicio de emergencia. La página del enlace (`/sigo/...`) no la indexan buscadores y lo dice: "DORA no es un servicio de emergencia", con el 110 a un toque. Una cuenta de estudiante igual puede avisar por WhatsApp, pero sin enlace.

## Libertad con dirección (20 oct 2026)

**Reportar (1 nov 2026):** cualquiera reporta una publicación que ve (no la propia) con un motivo de la lista. Con 3 personas distintas se oculta sola hasta que el equipo de DORA la revisa en /admin/reportes; ahí se deja o se oculta. Nadie ve quién reportó, salvo ese equipo. Quien creó la comunidad también puede ocultar lo ajeno de su muro (solo ocultar: volver a mostrarlo lo decide el equipo de DORA). Contra el spam, la base deja hasta 10 publicaciones y 20 reportes por persona en una hora.

Que la gente se **sienta libre**, pero con DORA marcando el camino, para que no la usen de paso y se vayan (como pasa con Tinder).

- **Nunca un "no" pelado:** cada límite ofrece un camino mejor dentro de DORA.
- **Pocas reglas, dichas como valores:** *Con desconocidos, en persona, somos 5* · *Nos juntamos en lugares públicos* · *Aquí nadie ve tu número*.
- **Aquí nadie ve tu número:** no se publican teléfonos ni enlaces a chats o grupos (WhatsApp, Telegram, Discord). En un grupo de chat, desconocidos ven tu número. Instagram y los enlaces a contenido sí se permiten. El número no rebota: mientras se escribe aparece un aviso suave (*Ese número no se va a ver*) y al publicar sale como `[número oculto]`; los chats y grupos sí frenan.
- **La comunidad se cuida sola:** quien la crea puede ocultar publicaciones de su muro.
- **Negocios como anfitriones:** un negocio entra como lugar (y después como aliado) que recibe a las comunidades, no como comunidad para vender.
- **El contacto se gana en persona:** las redes de cada quien se ven según lo que elija; después de un evento, quienes fueron pueden conectar.

---

## Lo que va alrededor

| Protección | Qué hace |
|---|---|
| **Información solo a quien va** | El detalle del lugar y la hora exacta los ven solo los inscritos confirmados, cerca de la fecha (se reusa lo de `puede_ver_enlace`). Las listas de asistentes muestran nombre e inicial, y solo a otros asistentes. |
| **Contacto de confianza** | Al inscribirse a un presencial, la persona puede mandarle el evento a alguien de confianza (qué, dónde, a qué hora), como Uber comparte el viaje. |
| **"Llegué bien" / "algo anda mal"** | Check-in con un QR que está en el lugar. Un botón avisa al encargado del lugar y a DORA, y deja llamar a emergencias. |
| **Respuesta humana** | Los reportes de eventos presenciales los revisa una persona en pocas horas. Hay un protocolo escrito para colaborar con las autoridades. |
| **Consejos una vez** | Antes del primer presencial, unas pocas reglas cortas (por ejemplo: "nunca te vayás del lugar con alguien que acabás de conocer") que se aceptan una vez. |

---

## Menores de edad

- **Hoy:** solo mayores de 18.
- **Decisión (19 oct 2026):** los de 13 a 17 entran **solo por la puerta de su colegio verificado**. El colegio invita con un código, junta la autorización de los papás y supervisa. Registro abierto de 13 a 17, como Meta, no.
- **Cuenta de estudiante:**
  - Solo ve y participa en comunidades de su colegio o aprobadas por él.
  - Solo va a eventos presenciales organizados por su propio colegio.
  - Nombre con inicial, sin foto de rostro. Nadie de fuera de su colegio lo encuentra.
- Menores de 13: no, en ningún caso.
- Antes de abrir cuentas de estudiante, un abogado confirma qué autorización de los papás se necesita y cómo guardarla.

---

## Decisiones tomadas

| Fecha | Decisión | Por qué |
|---|---|---|
| 19 oct 2026 | **Sin verificación con DPI.** | Agrega demasiada fricción y la gente deja de usar la app. Las 3 reglas de fuego cargan el peso. Se vuelve a pensar solo si hay un incidente serio o eventos muy grandes. |
| 19 oct 2026 | Adolescentes solo vía su colegio verificado (ver arriba). | Un colegio responde por sus alumnos; un formulario abierto, no. |
| 20 oct 2026 | **Libertad con dirección** (ver arriba). | Si la gente siente que le prohíben cosas, se va; si nadie guía, la usan de paso. |
| 20 oct 2026 | **La decisión de un presencial pasa de 48 h a 24 h antes, y se aceptan tardíos.** | 48 h mataba eventos que sí iban a llenarse. Si ya hay 5, sumarse tarde a un grupo confirmado en un lugar público no agrega riesgo. |
| 31 oct 2026 | **La ubicación de las personas nunca sale del teléfono** (ver arriba). | Para verificar "Ya llegué" basta un sí/no. Guardar dónde está alguien sería justo lo que buscaría una persona con malas intenciones. |
| 31 oct 2026 | **Quien crea una comunidad elige cómo se entra:** Abierta, Al primer encuentro o Con invitación. | Cerrarla más es más seguro, no menos; dejar que cada comunidad elija no frena el inicio. |
| 14 nov 2026 | **Mínimos según el riesgo:** virtual 2 (solo adultos), comunidad 3, presencial con gente que ya coincidió 3, presencial entre desconocidos 5. | DORA tiene que ser más inmediata. El riesgo está en el encuentro presencial con desconocidos, y ahí no se mueve nada. Guarda del equipo: virtual de 2 solo entre adultos y con el enlace dentro de las ganas. |
| 20 oct 2026 | **Lugares públicos primero, aliados después.** | Llamar "aliado" a un lugar que no firmó nada le carga un problema y promete algo que no existe. Lo que protege es que sea público, con gente y encargado. |

---

## Estado

| Pieza | Estado |
|---|---|
| Solo 18+ (confirmación en el perfil) | ✅ en la base |
| Comunidades nacen con 3 (mínimos según riesgo; las ganas siguen en 5) | ✅ en la base (`nace_comunidad()`) |
| Mínimos según riesgo (comunidad 3, virtual 2 solo adultos, presencial con gente que ya coincidió 3) | ✅ en la base (`minimo_efectivo()`) y en la app (`dominio/minimos.ts`) |
| Enlace de evento solo para inscritos | ✅ en la base (`puede_ver_enlace`) |
| Sin mensajes privados | ✅ (no existen) |
| Mínimo de 5 en eventos; un presencial decide 24 h antes (sin mínimo, se apaga solo) y acepta tardíos hasta 1 h antes si ya llegó | ✅ en la base (`eventos_minimo_nace`, `eventos_presencial_decide_24h`, `validar_inscripcion`) |
| Catálogo de lugares (`lugares`, nivel `publico` o `aliado`; un presencial exige `lugar_id` activo) | ✅ en la base · solo un admin agrega lugares |
| Revisión del primer presencial (pide propósito; nadie más lo ve ni se inscribe hasta que un admin lo aprueba) | ✅ en la base (`revisar_evento`, `aprobar_evento_leido`) y en `/admin/revisar`. Solo se aprueba el texto que leyó el admin: si cambió mientras lo leía, no se aprueba. Si el texto cambia después, deja de decir que se revisó (`textos_revisados`). |
| Aquí nadie ve tu número: teléfonos ocultos y sin enlaces a chats o grupos en muro, comunidades, ganas, punto de encuentro, "hace falta" y enlace de un virtual | ✅ en la app (`dominio/contacto.ts`) y en la base: publicaciones, comunidades y eventos (`20261220190000_numeros_ocultos.sql`); punto de encuentro, "hace falta" y el enlace de un virtual (`20261222190000_numeros_ocultos_en_el_resto.sql`) |
| Ocultar publicaciones (quien crea la comunidad), reportar y límite por hora | ✅ en la base (`reportar_publicaciones`, `ocultar_del_muro`, `tope_por_hora`) y en la app |
| Cancelar un encuentro y avisarle a quien iba | ✅ en la base (`cancelar_ganas()`, `20261221030000_cancelar_ganas.sql`): avisa a quienes iban, también si quien organiza borra su cuenta; y en la app ("Ya no se puede hacer" en la página de las ganas; el equipo de DORA, ahí y en `/admin/revisar`) |
| Pantallas de encuentros (crear, ver, "Voy", compartir) con las reglas de fuego | ✅ en la app · solo comunidades nacidas arman encuentros (✅ también en la base: `eventos_solo_comunidad_nacida`) |
| Quién va y el detalle del lugar visibles solo para inscritos | ✅ en la base (`20261101210000_quien_ve_inscripciones.sql`): quién va lo ven quienes van, quien organiza y admins; el punto de encuentro, igual |
| "Voy en camino" (s21) y "Me quiero ir" (salida temprana privada, s30-1: `salidas_tempranas` + `salir_temprano()`, la ven solo la persona y el equipo) | ✅ en la base y en la app. Cubre: irse sin explicar, avisar a su contacto de confianza (mensaje que manda ella) y el 110. **No** es un servicio de emergencia: DORA no rescata ni rastrea a nadie |
| Check-in con QR del lugar y aviso al encargado | ⏳ |
| Cuentas de estudiante | ⏳ antes del taller de enero |
| `eventos.edad_minima` acepta 0–15 aunque hoy todo es 18+ | ⚠️ se ajusta al abrir cuentas de estudiante |

Cada pieza que pase a ✅ se anota aquí en el mismo PR que la trae, con su prueba en `web/supabase/pruebas/`.
