import type { NextConfig } from 'next';
import path from 'node:path';

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  // La app vive en web/; el repo tiene otro package-lock.json en la raíz (el prototipo).
  turbopack: { root: path.resolve('.') },
  poweredByHeader: false,
  // Las fotos de Recuerdos llegan ya comprimidas (1 MB máx.); el resto es el margen del formulario.
  experimental: { serverActions: { bodySizeLimit: '1200kb' } },
  // El service worker nunca se guarda en caché: así cada teléfono recibe la versión nueva en cuanto sale.
  async headers() {
    return [{
      source: '/sw.js',
      headers: [
        { key: 'Content-Type', value: 'application/javascript; charset=utf-8' },
        { key: 'Cache-Control', value: 'no-cache, no-store, must-revalidate' },
        { key: 'Content-Security-Policy', value: "default-src 'self'; script-src 'self'" },
      ],
    }];
  },
};

export default nextConfig;
