#!/usr/bin/env bash
# Instala Chromium para Playwright en GitHub (recorridos y prueba de humo del prototipo).
# Por qué: a veces los espejos de Ubuntu del runner no responden (DNS caído) y
# `--with-deps` se queda 10 minutos reintentando y tumba el CI sin probar nada.
# La imagen ubuntu-24.04 ya trae las librerías de Chrome, así que si los paquetes
# no bajan en 4 minutos, se instala solo el navegador y las pruebas corren igual.
set -u
if timeout 240 npx playwright install --with-deps chromium; then
  exit 0
fi
echo "Los paquetes de Ubuntu no bajaron: instalo solo Chromium (la imagen ya trae sus librerías)."
npx playwright install chromium
