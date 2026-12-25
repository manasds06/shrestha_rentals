/** @type {import('next').NextConfig} */
const nextConfig = {
  // The app has no next/image usage; this turns the /_next/image endpoint off.
  images: { unoptimized: true },
};

module.exports = nextConfig;
