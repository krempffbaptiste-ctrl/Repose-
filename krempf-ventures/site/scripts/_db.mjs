import postgres from "postgres";
import { existsSync } from "node:fs";
if (existsSync(".env")) process.loadEnvFile(".env");
if (!process.env.DATABASE_URL) { console.error("DATABASE_URL manquante (voir .env.example)"); process.exit(1); }
export const sql = postgres(process.env.DATABASE_URL, { max: 1, prepare: false, onnotice: () => {} });
