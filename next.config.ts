import type { NextConfig } from 'next';

const nextConfig: NextConfig = {
  reactStrictMode: true,
  output: 'export',
  // /settings/ -> settings/index.html : works the same on a normal web host and inside the Android app
  trailingSlash: true,
  images: { unoptimized: true },
};

export default nextConfig;
