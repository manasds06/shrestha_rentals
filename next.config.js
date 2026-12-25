/** @type {import('next').NextConfig} */
const nextConfig = {
  // The app has no next/image usage; this turns the /_next/image endpoint off.
  images: { unoptimized: true },
  // Room for a photo of a receipt or a scanned lease. See src/lib/uploads.ts.
  experimental: { serverActions: { bodySizeLimit: "5mb" } },
};

module.exports = nextConfig;
