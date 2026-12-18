# Recorridos · simulaciones de DORA con personas de prueba

Un recorrido es una persona de mentira usando DORA en un teléfono de 390 px, paso a paso, con capturas. Sirve para saber que un cambio funciona **antes** de que Adrián lo fusione, sin que él tenga que probarlo.

## Cómo corren
En cada PR, GitHub (job **Recorridos** de `.github/workflows/revisar.yml`):
1. Levanta una **Supabase local** desechable (`supabase start`, con `web/supabase/config.toml`) y le aplica `web/supabase/migrations/`.
2. Construye la plataforma apuntando a esa base y la arranca.
   Los correos que manda esa base caen en un buzón de mentira (Mailpit, puerto 54324): `ultimoCorreoDe()` en `personas.ts` los lee.
3. `preparar.ts` crea las 5 personas de prueba (Prueba Uno a Cinco, `pruebaN@dora.test`) y un lugar público de prueba.
4. Corre los `*.recorrido.ts` con Playwright.
5. Sube las capturas como artifact **capturas** (y el reporte, como **reporte**). Se ven en la página del run, en GitHub → Actions.

Nada de esto toca la base real: `personas.ts` se niega a correr si la base no es `127.0.0.1`. La clave de admin que usa es la de la base local desechable (la imprime `supabase status`), nunca la de producción.

## Galería para Adrián (la beta vista desde el teléfono)
Las capturas de cada PR viven un día. Para que Adrián vea siempre la última versión, `.github/workflows/capturas.yml` corre los recorridos (el **37**, ensayo de la beta, usa lo que dejan los anteriores) después de cada fusión a `main` (y una vez al día, de respaldo) y guarda las pantallas del 37 (las `ensayo-*`) en la rama aparte `capturas`, con la fecha y el commit:

**https://github.com/acorado1234/DORA/blob/capturas/README.md**

Si esa versión de `main` ya está capturada, no hace nada. Usa solo GITHUB_TOKEN y la Supabase local desechable: ningún secreto ni la base real. El README lo arma `web/scripts/galeria-capturas.mjs`. Para ver otra pantalla ahí, agregá un `capturar(pagina, 'ensayo-…')` dentro del recorrido 37.

## Velocidad (`velocidad.recorrido.ts`)
Corre después del principal. Con red 4G simulada (~9 Mbps, 170 ms) y CPU 4 veces más lenta, Dos (con sesión) abre una página de ganas, Mi semana y Cerca, y toca "Yo también". La tabla de tiempos sale en el **resumen del run** (GitHub → Actions → el run → Summary). Falla si el contenido tarda más de 2.5 s o el toque más de 300 ms (la meta real es 1.5 s y 100 ms). Para probar que falla: `DORA_PRESUPUESTO_CONTENIDO_MS=1 npm run recorridos -- velocidad`.

## Agregar un recorrido
- Cada pantalla nueva o cambiada lleva su recorrido (RUNBOOK 2c). Agregá un `test(...)` al archivo que corresponda o un archivo nuevo `algo.recorrido.ts`.
- Buscá los elementos como los ve una persona: `getByLabel('Nombre')`, `getByRole('button', { name: 'Voy' })`. Si no se puede, falta una etiqueta: arreglá la pantalla.
- Importá las fotos de `capturas.ts`, no llames a `screenshot` por tu cuenta: `capturar(pagina, 'nombre-corto')` (la página entera) o `capturarPantalla(...)` (solo lo que se ve) en los momentos que Adrián querría ver, y `sinDesborde(pagina)` en cada pantalla. Se guardan a 390 px de ancho para que pesen poco; las de las tiendas van aparte, en `ficha-tienda.recorrido.ts`.
- Nunca inventes datos que parezcan reales: solo "Prueba …" y "… de prueba".

## Correrlos en tu máquina (necesita Docker)
```
cd web
npx supabase start
eval "$(npx supabase status -o env | sed -nE 's/^(API_URL|ANON_KEY|SERVICE_ROLE_KEY)=/export \1=/p')"
export NEXT_PUBLIC_SUPABASE_URL=$API_URL NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=$ANON_KEY SUPABASE_LOCAL_SECRET=$SERVICE_ROLE_KEY
export $(node scripts/claves-de-aviso-de-prueba.mjs)
npm run build && npm run recorridos
npx supabase stop --no-backup
```
