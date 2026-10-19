# CLAUDE.md · Reglas para trabajar en DORA

Leé esto antes de tocar el repo. El mapa completo está en `docs/ARQUITECTURA.md`; el contexto del proyecto, en `docs/CONTEXTO.md`.

## Flujo de cada cambio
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

## Nunca
- Escribir, borrar ni "limpiar" datos reales de la base de la app. Las pruebas corren en modo local.
- Inventar personas, comunidades o publicaciones.
- Cambiar logo o palabra sin pedido explícito de Adrián. Sin lema ("Libera tu potencial" no se usa).
- Franjas o rellenos arcoíris en la interfaz; turquesa o verde en botones. Mandan los blancos luminosos.
- Debilitar las reglas de seguridad: solo mayores de 18; estudiantes solo vía su institución verificada; sin nombres completos ni rostros de menores.

## Tono
Español de Guatemala, con voseo, cálido y corto. Adrián está aprendiendo: explicale cada paso en simple.

## Comandos
```
npm install          # una vez (instala Playwright para las pruebas)
npm run construir    # arma app/dist/dora.html
npm run probar       # prueba de humo
npm run revisar      # las dos
```
