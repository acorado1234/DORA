/**
 * DORA EN ANDROID (Capacitor): la app abre la DORA real en vivo; no lleva una copia de la web adentro.
 * APP_ID se puede cambiar hasta el primer envío a la tienda; después queda fijo para siempre.
 * www/ solo guarda la página "Sin internet" que se ve si la app no logra abrir la DORA real.
 */
import type { CapacitorConfig } from '@capacitor/cli';

const APP_ID = 'gt.dora.app';
const DORA_EN_VIVO = 'https://dora-eight-sable.vercel.app';
const COLOR_FONDO = '#05060b';

const config: CapacitorConfig = {
  appId: APP_ID,
  appName: 'DORA',
  webDir: 'www',
  backgroundColor: COLOR_FONDO,
  server: {
    url: DORA_EN_VIVO,
    errorPath: 'index.html',
  },
  android: {
    backgroundColor: COLOR_FONDO,
  },
};

export default config;
