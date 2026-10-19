import type { NextConfig } from 'next';
import path from 'node:path';

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  // La app vive en web/; el repo tiene otro package-lock.json en la raíz (el prototipo).
  turbopack: { root: path.resolve('.') },
  poweredByHeader: false,
};

export default nextConfig;
