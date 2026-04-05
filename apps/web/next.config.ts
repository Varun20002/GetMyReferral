import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  transpilePackages: ['@gmr/shared', '@gmr/db', '@gmr/ai'],
  images: {
    remotePatterns: [
      { protocol: 'https', hostname: 'logo.clearbit.com' },
      { protocol: 'https', hostname: 'img.logo.dev' },
    ],
  },
};

export default nextConfig;
