/**
 * CLAVES DE AVISO DE PRUEBA: imprime un par VAPID nuevo como variables de entorno, para el CI
 * (revisar.yml y capturas.yml lo suman a GITHUB_ENV). Nacen en cada corrida y nunca van al repo.
 * Las de verdad las crea Adrián en /admin/claves-aviso.
 */
import webpush from 'web-push';

const { publicKey, privateKey } = webpush.generateVAPIDKeys();
console.log(`NEXT_PUBLIC_VAPID_PUBLIC_KEY=${publicKey}\nVAPID_PRIVATE_KEY=${privateKey}`);
