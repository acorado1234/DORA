# DORA

Red de comunidades que aprenden en Guatemala. Cualquiera crea o se suma a una comunidad; los colegios y universidades son comunidades oficiales verificadas que dan respaldo. Los eventos solo existen si llegan a su mínimo de inscritos.

> Meta: lista para el primer taller de enero 2027.

## Qué hay en este repositorio

| Carpeta | Qué guarda |
|---|---|
| `app/` | La app DORA (hoy un solo archivo: HTML + CSS + JavaScript). |
| `centro/` | El Centro de DORA: panel del equipo automático (backlog, bitácora, pedidos). |
| `marca/` | Isotipo, palabra DORA y los scripts de Python que generan los SVG. |
| `pruebas/` | Prueba de humo con Playwright (abre la app y revisa que no haya errores). |
| `docs/` | Manual del equipo (`RUNBOOK.md`) y contexto del proyecto (`CONTEXTO.md`). |

## Tecnologías actuales

- **HTML, CSS y JavaScript** sin frameworks.
- **Fuentes:** Michroma (palabra DORA) y Quicksand (textos), de Google Fonts.
- **Runtime de Claude (prototipo):** base de datos compartida (`db`), IA (`sample`) y cuenta de usuario (`user`).
- **Python** para generar la marca; **Node.js + Playwright** para las pruebas.

## Dónde corre hoy

| Pieza | Enlace |
|---|---|
| App DORA | https://claude.ai/artifact/4NaBZifFS8SPQ9oojUrNyk |
| Centro | https://claude.ai/artifact/7NsWvD3PfToeiohKzMWMoi |

Este repositorio es la **fuente de verdad del código**. La app se sigue publicando como artifact de Claude hasta que exista la plataforma propia (base de datos, autenticación y hosting), que está en el plan del Arquitecto.

## Reglas de orden

- Todo cambio entra por un commit con mensaje claro en español.
- Un cambio por commit: pequeño, completo y probado.
- Nada de código muerto. Si algo se reemplaza, se borra lo anterior.
- Las reglas completas están en `docs/RUNBOOK.md` (secciones 2 y 2b).
