# Arquitectura de DORA

Este documento es el mapa: qué es cada cosa, dónde vive y dónde se cambia cuando algo falla.

## Dos apps en el mismo repo

| | Prototipo (`app/`) | Plataforma real (`web/`) |
|---|---|---|
| Para qué | Mostrar y probar hoy | Lo que sale al mercado (meta: enero 2027) |
| Tecnología | HTML + CSS + JS en piezas, un solo archivo al publicar | Next.js 16 + TypeScript + Supabase (Postgres) |
| Dónde corre | Artifact de Claude | Vercel, con dominio propio |
| Cuentas | Las de Claude | Propias: correo con enlace mágico |
| Seguridad | La del prototipo | Reglas en la base (RLS) probadas automáticamente |

Migramos **función por función** del prototipo a `web/`. Cuando algo ya existe en `web/`, el prototipo deja de recibir mejoras de eso. El mapa detallado de `web/` está en `web/README.md`.

## Prototipo: la idea en una frase

Escribimos la app **en piezas pequeñas** (`app/fuente/`). Un constructor las **une en un solo archivo** (`app/dist/dora.html`) en el orden de `app/piezas.json`. Ese archivo es el que se publica.

```
app/fuente/  ──(npm run construir)──►  app/dist/dora.html  ──(publicar)──►  artifact de Claude
   piezas         herramientas/construir.py       un solo archivo             la app en vivo
```

**¿Por qué un solo archivo al final?** Hoy la app corre como artifact de Claude, y así ya probamos que funciona. Partir solo la *fuente* nos da orden sin arriesgar la app en vivo. Cuando pasemos a hosting propio, las mismas piezas se vuelven módulos sin reescribir nada.

## Mapa del repositorio

```
DORA/
├── app/
│   ├── piezas.json            ← ORDEN de las piezas (la fuente de verdad del ensamblado)
│   ├── fuente/
│   │   ├── index.html         ← plantilla: esqueleto + <head> + contenedores del <body>
│   │   ├── estilos/           ← 21 hojas CSS, una por tema
│   │   └── js/
│   │       ├── nucleo/        ← lo que todos usan: marca, catálogos, utilidades, íconos
│   │       ├── datos/         ← reglas y datos: perfil, cuenta, base, comunidades, eventos
│   │       ├── vistas/        ← pantallas: Para vos, Eventos, Comunidades, Biblioteca
│   │       ├── hojas/         ← paneles que suben desde abajo (crear, evento, perfil…)
│   │       ├── servicios/     ← IA, avisos, copiar, fotos
│   │       ├── acciones/      ← qué pasa al tocar cada botón
│   │       └── arranque.js    ← conecta la base de Claude o arranca en modo local
│   └── dist/                  ← (se genera, no se sube a git)
├── web/                       ← PLATAFORMA REAL (Next.js + Supabase): ver web/README.md
│   ├── src/dominio/           ← reglas de DORA, puras y probadas
│   ├── src/datos/             ← única puerta a la base
│   ├── src/app/               ← páginas
│   └── supabase/              ← modelo de datos SQL + pruebas de seguridad
├── .github/workflows/         ← pruebas automáticas en cada push
├── centro/                    ← panel del equipo automático
├── marca/                     ← logos oficiales (la app los toma de aquí) + scripts
├── herramientas/construir.py  ← el constructor
├── pruebas/prueba-humo.mjs    ← prueba automática del flujo principal
└── docs/                      ← este mapa, el manual del equipo y el contexto
```

## Las capas del código (de abajo hacia arriba)

| Capa | Carpeta | Qué hace | Puede usar |
|---|---|---|---|
| 1. Núcleo | `js/nucleo/` | Constantes, catálogos, formato de fechas, íconos | nada |
| 2. Datos | `js/datos/` | Guarda y lee datos; reglas del negocio (nacer con 5, despegar) | núcleo |
| 3. Vistas | `js/vistas/` | Dibuja pantallas a partir de los datos (devuelve HTML) | núcleo, datos |
| 4. Hojas | `js/hojas/` | Dibuja paneles y formularios | núcleo, datos, vistas |
| 5. Servicios | `js/servicios/` | IA, avisos, portapapeles, fotos | núcleo, datos |
| 6. Acciones | `js/acciones/` | Responde a los toques (`data-a="..."`) y cambia datos | todo |
| 7. Arranque | `js/arranque.js` | Enciende todo | todo |

**Regla de oro:** una capa nunca depende de una de arriba. Las vistas *dibujan*, no guardan. Las acciones *deciden*, no dibujan HTML largo.

Hoy se cumple casi entera: las vistas no escriben datos. **Excepción conocida:** `datos/base-de-datos.js`, `datos/comunidades.js` y `datos/cuenta.js` llaman a `render()` y `toast()` para avisar y redibujar. Es aceptable por ahora. El código nuevo no debe sumar más excepciones.

## ¿Algo falla? Andá aquí

| Si pasa esto… | Revisá… |
|---|---|
| Un color, fuente o tamaño se ve mal en toda la app | `estilos/tokens.css` |
| El fondo, las estrellas o los difuminados | `estilos/base.css` |
| Un botón se ve raro | `estilos/botones-y-chips.css` (y `acentos-de-luz.css`, que va al final) |
| Falta una opción en un menú (área, grado, departamento…) | `js/nucleo/catalogos.js` |
| Falta un colegio en el directorio inicial | `js/nucleo/catalogos.js` → `INST_SEED` |
| Una fecha u hora sale mal | `js/nucleo/utilidades.js` (`fFecha`, `fHora`, `hace`) |
| Un ícono | `js/nucleo/iconos.js` (objeto `P`) |
| No reconoce a alguien en otro teléfono | `js/datos/cuenta.js` |
| No se guarda algo / errores con la base | `js/datos/base-de-datos.js` |
| Una comunidad no "nace" o cuenta mal los miembros | `js/datos/comunidades.js` (`nacio`, `NACE` en `nucleo/marca.js`) |
| Un evento muestra mal su estado o sus cupos | `js/datos/eventos.js` (`estado`, `total`) |
| El orden del feed Para vos | `js/datos/para-vos.js` |
| Cómo se ve una pantalla | `js/vistas/<pantalla>.js` |
| Un formulario (crear post, evento, comunidad) | `js/hojas/crear.js` |
| Lo que pasa al tocar un botón | buscá su `data-a="..."` → `js/acciones/acciones.js` |
| La IA responde mal o con otro tono | `js/servicios/ia.js` (`SYS`, `tipoInstr`) |
| La app no carga datos de Claude | `js/arranque.js` |

Truco para encontrar cualquier cosa: `grep -rn "texto que ves en pantalla" app/fuente`.

## Las fichas

Cada pieza arranca con una **ficha**: un comentario `/** ... */` que dice qué vive ahí. El constructor la quita al ensamblar (es para nosotros, no para la app publicada). Si creás una pieza, escribí su ficha.

## Cómo agregar algo nuevo

1. Ubicá la capa (tabla de arriba).
2. Si encaja en una pieza existente, va ahí, en su sección.
3. Si es un tema nuevo, creá el archivo con su ficha y **anotalo en `app/piezas.json`** en su lugar. El constructor avisa si una pieza existe pero no está anotada.
4. `npm run revisar` (construye y prueba).

## Datos

Colecciones en la base de la app (Claude `db`): `posts`, `eventos`, `pedidos`, `comunidades`, `miembros` (id `comId__uid`), `reportes`, `verificaciones` (estas dos solo escritura). El perfil privado vive en `data/users/{cuenta}/perfil`. En modo local todo va en `localStorage` (`dora-local-v3`, `dora-perfil-v1`).

## Pendientes de arquitectura conocidos

- `js/acciones/acciones.js` tiene 155 líneas en un solo objeto `A`. Siguiente corte: separarlo por tema (comunidades, eventos, publicaciones, perfil).
- `centro/index.html` todavía es un solo archivo.
- Fotos guardadas como texto dentro de cada post (ítem b08 del backlog).
- Plataforma propia: en marcha en `web/` (semana 1: cimientos, login, perfil 18+, modelo de datos con RLS).
- Seguridad de encuentros: catálogo de lugares, mínimo de 5 y revisión del primer presencial ya están en la base de `web/` (migración `20261020160000_reglas_de_fuego_eventos.sql`). Faltan las pantallas de eventos y el contacto de confianza. Estado en `docs/SEGURIDAD.md`.
- Unirse a una institución hoy no pide aprobación: cualquiera puede declararse miembro. Antes de abrir contenido "solo comunidad" en instituciones, la membresía debe aprobarla su gestor.
