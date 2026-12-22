import type { NextConfig } from 'next'

const nextConfig: NextConfig = {
  // The standalone portfolio page was retired; send old links to the homepage carousel.
  async redirects() {
    return [
      { source: '/portfolio', destination: '/#portfolio', permanent: true },
    ]
  },
}

export default nextConfig
