// Crée un administrateur et affiche un lien d'activation à usage unique (aucun mot de passe en clair).
// Usage : npm run admin:create -- prenom.nom@exemple.fr "Prénom Nom"
import { createHash, randomBytes } from "node:crypto";
import { sql } from "./_db.mjs";
const [email, name] = process.argv.slice(2);
if (!email?.includes("@") || !name) { console.error('Usage : npm run admin:create -- email "Prénom Nom"'); process.exit(1); }
const [existing] = await sql`select role from users where email = ${email.toLowerCase()}`;
if (existing && existing.role !== "admin") { console.error("Cette adresse appartient déjà à un compte entrepreneur."); process.exit(1); }
const [u] = await sql`insert into users (email, name, role) values (${email.toLowerCase()}, ${name}, 'admin')
  on conflict (email) do update set name = excluded.name returning id`;
const token = randomBytes(32).toString("base64url");
await sql`insert into invitations (token_hash, user_id, expires_at) values (${createHash("sha256").update(token).digest("hex")}, ${u.id}, now() + interval '7 days')`;
console.log(`Lien d'activation (7 jours, usage unique) :\n${process.env.APP_URL ?? "http://localhost:3000"}/espace/activer?jeton=${token}`);
await sql.end();
