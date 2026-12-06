/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Driver libSQL memakai modul native; jangan di-bundle agar jalan di Vercel.
  serverExternalPackages: ['@libsql/client', 'libsql'],
};

export default nextConfig;
