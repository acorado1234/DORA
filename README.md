# DORA

Red de comunidades que aprenden en Guatemala. Cualquiera crea o se suma a una comunidad; los colegios y universidades son comunidades oficiales verificadas que dan respaldo. Los eventos solo existen si llegan a su mínimo de inscritos.

> Meta: lista para el primer taller de enero 2027.

## Empezar

```
npm install          # una vez
npm run revisar      # construye app/dist/dora.html y corre la prueba de humo
```

## Dónde está cada cosa

| Carpeta | Qué guarda |
|---|---|
| `app/fuente/` | **El código de la app**, partido en piezas: `estilos/` (CSS) y `js/` (por capas). |
| `app/piezas.json` | El orden en que se unen las piezas. |
| `app/dist/` | La app ya unida en un archivo (se genera; no se sube a git). |
| `centro/` | El Centro de DORA: panel del equipo automático. |
| `marca/` | Logos oficiales (la app los toma de aquí) y scripts que los generan. |
| `herramientas/` | `construir.py`: une las piezas. |
| `pruebas/` | Prueba de humo con Playwright. |
| `docs/` | **`ARQUITECTURA.md` (el mapa: qué falla → dónde se cambia)**, `RUNBOOK.md` y `CONTEXTO.md`. |
| `CLAUDE.md` | Reglas de trabajo para Claude Code. |

## Tecnologías

- **HTML, CSS y JavaScript** sin frameworks.
- **Python** (biblioteca estándar) para construir y para generar la marca.
- **Node.js + Playwright** para las pruebas.
- **Fuentes:** Michroma y Quicksand (Google Fonts).
- **Runtime de Claude (prototipo):** base de datos (`db`), IA (`sample`) y cuenta (`user`).

## Dónde corre hoy

| Pieza | Enlace |
|---|---|
| App DORA | https://claude.ai/artifact/4NaBZifFS8SPQ9oojUrNyk |
| Centro | https://claude.ai/artifact/7NsWvD3PfToeiohKzMWMoi |

Este repositorio es la **fuente de verdad del código**. Lo que se publica es `app/dist/dora.html`.
