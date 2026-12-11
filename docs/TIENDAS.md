# TIENDAS · La ficha de DORA en App Store y Google Play

Lo que se copia y pega al llenar la ficha de cada tienda, y lo que todavía falta. La app de Android vive en `movil/` (ver `docs/ARQUITECTURA.md`, "Instalable (PWA) y tiendas").

## Nombre y textos
- **Nombre:** DORA (sin lema ni frase al lado).
- **Subtítulo (App Store, 30 caracteres máx.):** Juntate con gente de verdad
- **Descripción corta (Google Play, 80 caracteres máx.):** Tirá tus ganas, se arma con más gente y se hace en la vida real.
- **Descripción larga:**

  DORA junta personas en la vida real.

  Tirá lo que tenés ganas de hacer: jugar ajedrez el sábado, salir a correr, aprender a programar. Otras personas tocan "Yo también" y, cuando se juntan las necesarias, se arma. Si no se arma, no pasa nada: lo intentás otra vez.

  • Mirá qué se está armando cerca de vos y con tus intereses.
  • Uníte a comunidades que se mueven y repiten lo que les gusta.
  • Tu semana en un solo lugar: a qué vas, cuándo y dónde.
  • Compartí tus ganas con un toque para que se arme más rápido.

  Segura de fondo: los encuentros nunca son a solas, sin mensajes privados, y lo presencial es solo en lugares públicos. El primer encuentro presencial de cada persona que organiza lo revisa alguien del equipo.

  DORA es para mayores de 18. Los estudiantes de 13 a 17 participan solo a través de su colegio verificado.

- **Categoría:** Redes sociales (secundaria: Estilo de vida).
- **Clasificación por edad:** App Store 17+ (contenido que publican las personas); Google Play: llenar el cuestionario IARC diciendo que hay interacción entre personas y contenido que ellas publican, con reporte y bloqueo.
- **Palabras clave (App Store):** comunidades,encuentros,planes,amigos,grupos,Guatemala,actividades,hobbies

## Direcciones que piden
- **Soporte:** https://dora-eight-sable.vercel.app/soporte
- **Privacidad:** https://dora-eight-sable.vercel.app/privacidad
- **Condiciones:** https://dora-eight-sable.vercel.app/condiciones
- **Borrar la cuenta (Google Play):** desde la app, Tu perfil → Borrar mi cuenta (explicado en /soporte).

## Capturas
Salen solas en cada PR del recorrido `web/recorridos/ficha-tienda.recorrido.ts`, con las personas de prueba (nunca personas, comunidades ni fotos reales). En GitHub: el PR → **Checks** → **Revisar** → abajo, en *Artifacts*, bajá **capturas-tienda** (duran 7 días).
- `iphone-*.png`: 1290 × 2796 (iPhone de 6.7").
- `android-*.png`: 1080 × 1920 (teléfono de Google Play).
- Las 5 pantallas, en orden: Cerca, unas ganas, Se armó, Mi semana, una comunidad.

## Lo que falta y de quién depende
- **Cuentas de las tiendas** (Apple Developer y Google Play Console): Adrián, ítem `ad07` del Centro. Sin eso no se puede subir nada.
- **Firma de Android para la tienda:** después de `ad07` (la llave nunca va en el repo).
- **Entrar con Apple:** después de `ad07`. Apple lo exige porque DORA ofrece entrar con Google.
- **App de iOS:** después de `ad07`.
- **Avisos push:** Adrián, ítem `ad08` del Centro.
