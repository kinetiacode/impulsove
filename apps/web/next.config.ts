import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  // @impulsove/shared se consume como fuente TypeScript (sin build propio).
  transpilePackages: ['@impulsove/shared'],
  typedRoutes: true,
  // La página de revisión sube el banner del evento (máx. 1 MB) por Server Action.
  experimental: { serverActions: { bodySizeLimit: '2mb' } },
  poweredByHeader: false,
  turbopack: {
    rules: {
      '*.css': {
        loaders: ['@tailwindcss/turbopack'],
        as: '*.css',
      },
    },
  },
  images: {
    formats: ['image/avif', 'image/webp'],
    remotePatterns: [{ protocol: 'https', hostname: '*.supabase.co', pathname: '/storage/v1/object/public/**' }],
  },
};

export default nextConfig;
