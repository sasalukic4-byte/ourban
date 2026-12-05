import type { NextConfig } from "next";

// Cache Components is intentionally off: almost every page depends on the
// logged-in user (cookie), so classic dynamic rendering is simpler and safer here.
const nextConfig: NextConfig = {
  // Extra demo sessions with separate cookies: http://127.0.0.1:3000, http://127.0.0.2:3000 or any http://<name>.localhost:3000.
  allowedDevOrigins: ["127.0.0.1", "127.0.0.2", "*.localhost"],
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
