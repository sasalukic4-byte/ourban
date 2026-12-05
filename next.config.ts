import type { NextConfig } from "next";

// Cache Components is intentionally off: almost every page depends on the
// logged-in user (cookie), so classic dynamic rendering is simpler and safer here.
const nextConfig: NextConfig = {
  // Lets the demo open a second session at http://127.0.0.1:3000 (separate cookies from localhost).
  allowedDevOrigins: ["127.0.0.1"],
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
