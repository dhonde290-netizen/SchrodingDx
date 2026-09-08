/** @type {import('next').NextConfig} */
const isProd = process.env.NODE_ENV === 'production';
const internalHost = process.env.TAURI_DEV_HOST || 'localhost';

const nextConfig = {
  output: 'export',
  images: {
    unoptimized: true,
  },
  // Ensure asset prefix correctly resolves during Tauri dev server and static build
  assetPrefix: isProd ? undefined : `http://${internalHost}:3000`,
  reactStrictMode: true,
};

export default nextConfig;
