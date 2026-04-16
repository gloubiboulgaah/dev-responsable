/** @type {import('next').NextConfig} */
const nextConfig = {
    output: "standalone",
    images: {
        formats: ["image/avif", "image/webp"],
        minimumCacheTTL: 86400,
        remotePatterns: [
            {
                protocol: "https",
                hostname: "image.tmdb.org",
            },
        ],
    },
    experimental: {
        optimizePackageImports: ["lucide-react"],
    },
    async rewrites() {
        const apiUrl = process.env.API_URL || "http://localhost:8000";
        return [
            {
                source: "/api/:path*",
                destination: `${apiUrl}/api/:path*`,
            },
        ];
    },
};

export default nextConfig;
