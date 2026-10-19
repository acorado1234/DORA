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

## Reglas
- Vender primero: la app nunca frena una venta. WhatsApp queda como respaldo.
- Una comunidad abierta nace cuando llega a 5 miembros. Un evento despega cuando llega a su mínimo.
- Solo para mayores de 18:
  - Los estudiantes de colegio participan solo a través de su institución verificada.
  - Los eventos para estudiantes solo los publica una institución oficial.
  - En proyectos, sin nombres completos ni rostros de menores.
  - Hay un botón de reportar.
- Meta: tenerla lista para el primer taller de enero de 2027.

## Dónde vive todo
- **Plataforma real:** https://dora-eight-sable.vercel.app (Vercel + Supabase). Adrián es admin.
- **Código:** repositorio privado https://github.com/acorado1234/DORA (fuente de verdad). El mapa está en `docs/ARQUITECTURA.md`.
- **Centro:** https://claude.ai/artifact/7NsWvD3PfToeiohKzMWMoi — backlog, bitácora, pedidos de Adrián y estado del equipo.
- **Manual del equipo:** `docs/RUNBOOK.md` en el repo.
- El equipo automático trabaja sobre el repo:
  - Producto: lunes a sábado, 8:59 a. m.
  - QA: martes, jueves y sábado, 5:50 p. m.
  - Arquitecto: todos los días, 7:57 p. m. (domingo turno completo)

## La app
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
1. Armar el post de lanzamiento "Una comunidad nace con 5. Faltás vos." con la identidad elegida.
2. Pasar la presentación del programa de IA a la marca DORA.
3. Prueba real: crear una comunidad o un evento y mandarlo a 4 o 5 personas.
