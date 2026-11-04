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
};

export default nextConfig;
