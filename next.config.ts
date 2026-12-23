import type { NextConfig } from 'next';

const isDev = process.env.NODE_ENV !== 'production';
const supabase = new URL(process.env.NEXT_PUBLIC_SUPABASE_URL ?? 'http://127.0.0.1:54321');
const isLocal = supabase.hostname === '127.0.0.1' || supabase.hostname === 'localhost';

const csp = [
  "default-src 'self'",
  // React usa eval solo en desarrollo.
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ''}`,
  "style-src 'self' 'unsafe-inline'",
  "font-src 'self'",
  `img-src 'self' data: blob: ${supabase.origin} https://lh3.googleusercontent.com`,
  `connect-src 'self' ${supabase.origin} ${supabase.origin.replace('http', 'ws')}`,
  'frame-src https://www.google.com',
  "frame-ancestors 'none'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
].join('; ');

const nextConfig: NextConfig = {
  poweredByHeader: false,
  images: {
    // Next no optimiza imágenes de una IP local: en desarrollo se sirven tal cual.
    unoptimized: isLocal,
    // Cada foto subida tiene nombre único: se puede guardar un mes y no se vuelve a procesar.
    minimumCacheTTL: 60 * 60 * 24 * 31,
    remotePatterns: [
      { protocol: 'https', hostname: supabase.hostname, pathname: '/storage/v1/object/public/**' },
      { protocol: 'https', hostname: 'lh3.googleusercontent.com' },
    ],
  },
  async redirects() {
    return [{ source: '/:path*', has: [{ type: 'host', value: 'lasirenahmo.com' }], destination: 'https://www.lasirenahmo.com/:path*', permanent: true }];
  },
  async headers() {
    return [{
      source: '/(.*)',
      headers: [
        { key: 'Content-Security-Policy', value: csp },
        { key: 'X-Content-Type-Options', value: 'nosniff' },
        { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
        { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
        { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains; preload' },
      ],
    }];
  },
};

export default nextConfig;
