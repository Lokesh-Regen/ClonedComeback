import postgres from "postgres";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

const env = Object.fromEntries(
  readFileSync(".env.local", "utf8")
    .split(/\r?\n/)
    .filter((l) => l && !l.startsWith("#") && l.includes("="))
    .map((l) => {
      const i = l.indexOf("=");
      return [l.slice(0, i), l.slice(i + 1).trim()];
    }),
);

// Direct db.*.supabase.co is IPv6-only; use session pooler (IPv4).
const sql = postgres({
  host: "aws-1-ap-south-1.pooler.supabase.com",
  port: 5432,
  database: "postgres",
  username: `postgres.${env.SUPABASE_PROJECT_ID}`,
  password: env.SUPABASE_DB_PASSWORD,
  ssl: "require",
  max: 1,
  connect_timeout: 30,
});

const files = [
  ...readdirSync("supabase/migrations")
    .filter((f) => f.endsWith(".sql"))
    .sort()
    .map((f) => join("supabase/migrations", f)),
  ...readdirSync("drizzle/migrations")
    .filter((f) => f.endsWith(".sql"))
    .sort()
    .map((f) => join("drizzle/migrations", f)),
];

try {
  const v = await sql`select version()`;
  console.log("connected", String(v[0].version).slice(0, 80));
  for (const file of files) {
    const body = readFileSync(file, "utf8");
    process.stdout.write(`Applying ${file} ... `);
    try {
      await sql.unsafe(body);
      console.log("ok");
    } catch (e) {
      console.log("ERR", String(e.message).split("\n")[0]);
    }
  }
} catch (e) {
  console.error("CONNECT_FAIL", e.message);
  process.exitCode = 1;
} finally {
  await sql.end({ timeout: 5 });
}
