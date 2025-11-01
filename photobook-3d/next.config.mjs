/** @type {import('next').NextConfig} */
const nextConfig = {
  output: 'export',
  images: {
    unoptimized: true,
  },
  transpilePackages: ['three', '@react-three/fiber', '@react-three/drei', 'react-pageflip'],
  webpack: (config) => {
    config.externals = config.externals || {}
    config.externals['canvas'] = 'commonjs canvas'
    return config
  },
}

export default nextConfig
