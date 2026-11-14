# DORA: contexto completo

Leé esto antes de trabajar en DORA. Respondé corto y no rehagas lo que ya está hecho.

**Todo es DORA.** No existe otra marca. "Lumbre" fue un nombre que Claude propuso y nunca se aprobó: no usarlo.

## Quién y por qué
- Adrián Corado, 20 años, Guatemala. Es comercial en Influmedia, SmartDS y Code.
- Quiere ganar unos Q5,000 extra al mes. DORA es su proyecto propio.
- Patrón a vencer: abandona cuando aparece la dificultad y salta a ideas nuevas. Necesita metas cortas, con fecha y resultados rápidos.

## La idea
- DORA es una red de comunidades que aprenden en Guatemala. Antes se llamaba NexG.
- No es solo para colegios ni solo para docentes: cualquiera crea o se suma a una comunidad (arte, baile, matemáticos…).
- Los colegios y universidades son comunidades oficiales verificadas que dan respaldo.
- Feed "Para vos", tipo Instagram: mezcla eventos, ideas, material, proyectos y comunidades.
- Eventos con mínimo de inscritos: el organizador pone el mínimo y el evento solo se hace si se llena.
  - Pueden ser virtuales o presenciales.
  - Categorías por área.
  - Directorio de colegios.
- DORA también vende un programa de IA para colegios: cada capacitación deja DORA instalada en el colegio.
- **Desde el 14 nov 2026, la esencia de negocio** (detalle en `docs/VISION.md`): DORA vende convocatoria verificada. Tres lados: personas, creadores ("seguidores que pesan", panel con cifras que no se inflan) y marcas (pauta que se ve como contenido, cobro por persona que llegó). "Para vos" nunca se vacía y conecta lugares. Brújula: ¿esto acerca o aleja a la gente de moverse?

## Reglas
- Vender primero: la app nunca frena una venta. WhatsApp queda como respaldo.
- Una comunidad abierta nace cuando llega a 3 miembros. Un evento despega cuando llega a su mínimo, según el riesgo (14 nov 2026): presencial entre desconocidos 5; presencial con gente que ya coincidió 3; virtual 2 (solo adultos).
- Hoy solo para mayores de 18:
  - Los estudiantes de colegio participan solo a través de su institución verificada.
  - Los eventos para estudiantes solo los publica una institución oficial.
  - En proyectos, sin nombres completos ni rostros de menores.
  - Hay un botón de reportar.
- Decidido el 19 oct 2026: los de 13 a 17 entrarán **solo por la puerta de su colegio verificado** (cuenta de estudiante con protecciones). Registro abierto de 13 a 17, no. Menores de 13, nunca.
- Seguridad de encuentros: las **3 reglas de fuego** en `docs/SEGURIDAD.md`:
  1. Nunca a solas con desconocidos: presencial entre desconocidos arranca con 5 (mínimos según riesgo).
  2. Presencial solo en lugares públicos del catálogo (aliados, después).
  3. El primer presencial de cada organizador lo revisa una persona.
  Sin verificación con DPI (decisión de Adrián: espanta a la gente).
- Meta: tenerla lista para el primer taller de enero de 2027.

## Dónde vive todo
- **Plataforma real:** https://dora-eight-sable.vercel.app (Vercel + Supabase). Adrián es admin.
- **Código:** repositorio privado https://github.com/acorado1234/DORA (fuente de verdad). El mapa está en `docs/ARQUITECTURA.md`.
- **Centro:** https://claude.ai/artifact/7NsWvD3PfToeiohKzMWMoi — backlog, bitácora, pedidos de Adrián y estado del equipo.
- **Manual del equipo:** `docs/RUNBOOK.md` en el repo.
- El equipo automático trabaja solo en la plataforma real (`web/`), en ramas `equipo/*`: deja el enlace del PR y Adrián fusiona. Si hay ramas esperando, Producto sigue encima de la más nueva (tope 3): Adrián fusiona la última y entran todas. El prototipo (`app/`) está congelado desde el 20 oct 2026.
  - Producto: lunes a sábado, 8:59 a. m.
  - QA: martes, jueves y sábado, 5:50 p. m.
  - Visión: lunes, miércoles y viernes, 7:17 p. m. (propone hasta 2 ideas; el Arquitecto decide si encajan o si le toca a Adrián)
  - Arquitecto: todos los días, 7:57 p. m. (domingo turno completo)

## Plataforma real (`web/`): estado al 20 oct 2026
- **Stack:** Next.js 16 + Supabase (base, inicio de sesión, RLS) + Vercel. Mapa y pasos en `web/README.md`.
- **En vivo:** portada, entrar (Google o enlace por correo), perfil 18+ con hasta 5 intereses, comunidades (explorar, crear, unirse, salir, invitar por WhatsApp, nacer con 5), `/privacidad` y `/condiciones`.
- **PR fusionados:** #2 varios intereses, #3 quitar `perfiles.area`, #4 comunidades, #5 páginas legales, #6 seguridad, #7 entrar con Google.
- **Migraciones aplicadas en Supabase:** inicial, varios_intereses, quitar_area, creador_es_miembro (tabla en `web/README.md`).
- **Google:** proyecto de Google Cloud "NEXG", en la cuenta personal de Adrián. Pantalla de consentimiento "DORA", en producción, sin logo (con logo, Google pide revisar la app). Cliente OAuth "DORA web". Activo en Supabase.
- **Correo:** el de Supabase gratis solo manda el enlace y pocos por hora. El código de 6 dígitos ya está construido pero apagado (`CORREO_TRAE_CODIGO` en `web/src/dominio/acceso.ts`) hasta tener SMTP propio (Resend + dominio). La plantilla espera en `web/supabase/plantillas/entrar.html`.
- **Cómo se trabaja:**
  - El equipo crea una rama y abre el PR. Desde el 31 oct, cuando las pruebas quedan en verde, GitHub corre el SQL nuevo en Supabase y fusiona solo (`docs/FUSION.md`). Adrián puede frenar un PR con la etiqueta `esperar` o apagar todo con la variable `FUSION_AUTOMATICA`. Desde el 1 nov hay copia cifrada de la base cada noche y antes de cada SQL, y el SQL que borra o cambia datos espera a Adrián (`docs/RESPALDO.md`).
  - Los PR que no son del equipo los fusiona Adrián, corriendo antes su SQL en el SQL Editor.
  - Lo que se hace en los paneles de Supabase, Vercel y Google lo hace Adrián con el Claude de Chrome. Las claves y secretos solo los pega él.
  - Ojo: el traductor de Chrome cambia textos y rompe paneles; está desactivado en Supabase y Vercel.

## El prototipo (app en Claude)
- Enlace: https://claude.ai/artifact/4NaBZifFS8SPQ9oojUrNyk
- Pestañas: Para vos, Comunidades, botón +, Eventos y Biblioteca (DORA IA + 12 plantillas).
- Datos que guarda:
  - publicaciones
  - eventos, con mínimo, cupos y cierre
  - pedidos de "Quiero aprender" y "Yo lo enseño"
  - comunidades: institución o abierta, con su sello de verificación
  - miembros
  - reportes y solicitudes de verificación
- El directorio arranca con 30 instituciones reales; cualquiera puede agregar la suya.
- Ya reconoce a cada persona por su cuenta en cualquier dispositivo (v10).
- Falta:
  - panel para verificar instituciones y revisar reportes
  - avisos cuando un evento despega

## Identidad visual (decidida el 18 oct 2026: Ruta A)
- **Isotipo:** el original de NexG (monja blanca).
- **Palabra:** DORA minimalista, de líneas finas y geométricas, inspirada en el estilo de Dune. La A va sin travesaño.
- **Sin lema:** "Libera tu potencial" ya no se usa.
- **Atmósfera:** cósmica. El arco cromático va solo como luz difusa en el fondo y los bordes, con grano y destellos.
- **Prohibido:**
  - franjas o rellenos de arcoíris en la interfaz (se confunden con la bandera LGBTQ)
  - turquesa o verde en los botones
- En la interfaz mandan los blancos luminosos.
- La propuesta con las Rutas A y B queda solo como referencia: https://claude.ai/artifact/URYhiekqF4d8Nn9ZJ2TfcB
- Las fuentes del manual de NexG (Modern Age, Square Space) no se pueden usar comercialmente.

## Programa de IA para colegios (de DORA)
- Programa de IA para colegios, vendido a la institución.
- Presentación vieja, todavía con el nombre "Lumbre", que hay que pasar a DORA: https://claude.ai/artifact/WkgnNe8kosTqn9AHCoxdvL
- Precios normales:
  - Charla de 90 min: Q3,000
  - Taller "IA en el aula" (3 sesiones de 3 h, hasta 30 docentes): Q10,000
  - Programa semestral por grado: Q30,000
- Precio fundador para los 5 primeros colegios, hasta el 15 de diciembre: Q1,500 / Q4,500 / Q14,000, a cambio de testimonio, fotos y video.
- Puerta de entrada: charla gratis de 45 min para directivos.
- Los colegios cierran en octubre: vender talleres de enero y programas 2027.
- Para facturar necesita registrarse en la SAT.

## Siguiente paso
1. Probar "Continuar con Google" en el teléfono (con el mismo Gmail entra a la misma cuenta).
2. Pantalla "Editar perfil": nombre, rol e intereses. Hoy el nombre de Adrián dice "Jose Corado" y no hay cómo cambiarlo desde la app.
3. Prueba de 4 usuarios con `adriancorado957+1…+4@gmail.com`, en ventanas de incógnito, para ver nacer una comunidad. Pedir cada enlace desde su ventana y pegarlo ahí mismo. Después, SQL para borrarlos (Adrián lo revisa antes de correrlo).
4. Eventos en la plataforma real, ya con las 3 reglas de fuego (catálogo de lugares, mínimo de 5, revisión del primer presencial).
5. Antes de la beta (fin de noviembre): dominio propio, Resend, prender el código de 6 dígitos y pegar la plantilla.
6. Antes de enero: cuentas de estudiante, revisión de privacidad y condiciones con un abogado, y un Supabase de pruebas aparte.
7. Lo comercial sigue: el post "Una comunidad nace con 5. Faltás vos." y la presentación del programa de IA en marca DORA.
