'use client';
/**
 * REGISTRAR SERVICE WORKER: enciende public/sw.js para que DORA instalada abra rápido
 * y, sin internet, muestre /sin-internet en vez del error del navegador.
 * Solo en producción: en desarrollo guardaría piezas viejas y confundiría.
 * También escucha desde el arranque si Chrome ofrece instalar (ofertaDeInstalar.ts), porque avisa una sola vez.
 */
import { useEffect } from 'react';
import { escucharOfertaDeInstalar } from './ofertaDeInstalar';

export function RegistrarServiceWorker() {
  useEffect(escucharOfertaDeInstalar, []);
  useEffect(() => {
    if (process.env.NODE_ENV !== 'production' || !('serviceWorker' in navigator)) return;
    navigator.serviceWorker.register('/sw.js', { scope: '/', updateViaCache: 'none' }).catch(() => {
      // Sin service worker DORA funciona igual, solo que sin la página "Sin internet".
    });
  }, []);
  return null;
}
