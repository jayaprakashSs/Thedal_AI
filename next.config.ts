import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  reactCompiler: true,
  // Proxying to the FastAPI backend is handled in server route handlers
  // (src/app/api/**/route.ts) via src/lib/backend.ts, which enforces auth
  // correctly. The next.config.ts rewrites block has been removed.
  serverExternalPackages: ["@prisma/client", "bcryptjs"],
};

export default nextConfig;

