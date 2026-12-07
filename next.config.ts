import type { NextConfig } from "next";


const nextConfig: NextConfig = {
  // Le driver mariadb reste côté Node, hors bundle.
  serverExternalPackages: ["mariadb", "@prisma/adapter-mariadb"],
  experimental: {
    optimizePackageImports: ["@phosphor-icons/react"],
  },
};

export default nextConfig;
