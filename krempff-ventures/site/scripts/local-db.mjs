// Base PostgreSQL embarquée pour le développement et les tests. Usage : npm run db:local [-- --memory]
import { PGlite } from "@electric-sql/pglite";
import { PGLiteSocketServer } from "@electric-sql/pglite-socket";
const memory = process.argv.includes("--memory");
const db = await PGlite.create(memory ? undefined : ".pgdata");
const port = Number(process.env.LOCAL_DB_PORT ?? 5544);
const server = new PGLiteSocketServer({ db, port, host: "127.0.0.1", maxConnections: 10 });
await server.start();
console.log(`PostgreSQL local : postgres://postgres:postgres@127.0.0.1:${port}/postgres${memory ? " (mémoire)" : ""}`);
for (const s of ["SIGINT", "SIGTERM"]) process.on(s, async () => { await server.stop(); await db.close(); process.exit(0); });
