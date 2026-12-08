import { resolve } from "node:path";
import { config } from "dotenv";

config({
  path: resolve(__dirname, "../../.env"),
  quiet: true,
});

export function requireDatabaseUrl() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error("DATABASE_URL is not set");
  }
  return connectionString;
}
