import type { NextConfig } from 'next';

// Static export for GitHub Pages, served under /my-portfolio.
// Override with NEXT_PUBLIC_BASE_PATH="" for a root domain.
const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? '/my-portfolio';

const nextConfig: NextConfig = {
  output: 'export',
  basePath,
  trailingSlash: true,
  images: { unoptimized: true },
  env: { NEXT_PUBLIC_BASE_PATH: basePath },
};

export default nextConfig;
