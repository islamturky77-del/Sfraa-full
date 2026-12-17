/** @type {import('next').NextConfig} */
const nextConfig = {
  // RTL Arabic app; royal purple + gold theme
  reactStrictMode: true,
  async redirects() {
    return [
      // 360 tours removed 2026-12-17 at owner's request; old links land home.
      { source: '/tours', destination: '/', permanent: false },
    ];
  },
};

export default nextConfig;
