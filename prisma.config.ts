import { defineConfig } from "prisma/config";
import { config } from "dotenv";
import { resolve } from "path";

// Load environment variables from .env or .env.local file FIRST
// Try .env.local first (Next.js convention), then .env
config({ path: resolve(process.cwd(), ".env.local") });
config({ path: resolve(process.cwd(), ".env") });

// Use process.env directly since Prisma config skips env loading
const databaseUrl = process.env.DATABASE_URL;
const directUrl = process.env.DIRECT_URL;

if (!databaseUrl) {
  throw new Error("DATABASE_URL environment variable is not set");
}

if (!directUrl) {
  throw new Error("DIRECT_URL environment variable is not set");
}

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: {
    path: "prisma/migrations",
  },
  engine: "classic",
  datasource: {
    url: databaseUrl,
    directUrl: directUrl,
  },
});
