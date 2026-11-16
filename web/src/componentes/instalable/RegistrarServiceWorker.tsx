'use client';
/**
 * REGISTRAR SERVICE WORKER: enciende public/sw.js para que DORA instalada abra rápido
 * y, sin internet, muestre /sin-internet en vez del error del navegador.
 * Solo en producción: en desarrollo guardaría piezas viejas y confundiría.
 */
import { useEffect } from 'react';

export function RegistrarServiceWorker() {
  useEffect(() => {
    if (process.env.NODE_ENV !== 'production' || !('serviceWorker' in navigator)) return;
    navigator.serviceWorker.register('/sw.js', { scope: '/', updateViaCache: 'none' }).catch(() => {
      // Sin service worker DORA funciona igual, solo que sin la página "Sin internet".
    });
  }, []);
  return null;
}
