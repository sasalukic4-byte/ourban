// Creates .env from .env.example on first run (cross-platform, no shell tricks).
import { copyFileSync, existsSync } from "node:fs";

if (!existsSync(".env")) {
  copyFileSync(".env.example", ".env");
  console.log("Created .env from .env.example");
} else {
  console.log(".env already exists, keeping it");
}
