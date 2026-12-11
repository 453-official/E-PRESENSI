// Menerapkan satu berkas migrasi SQL ke project Supabase lewat koneksi Postgres (pooler).
// Kredensial masuk lewat kartu rahasia (SUPABASE_DB_PASSWORD), tidak pernah ditulis ke repo.
// Pemakaian: node scripts/apply-migration.mjs supabase/migrations/<file>.sql
import { readFileSync } from 'node:fs';
import pg from 'pg';

const REF = 'przyzadovuauxyzotrpn';
const file = process.argv[2];
const dbPassword = (process.env.SUPABASE_DB_PASSWORD ?? '').trim();

if (!file) throw new Error('Sebutkan berkas migrasi: node scripts/apply-migration.mjs <path.sql>');
if (!dbPassword) throw new Error('SUPABASE_DB_PASSWORD tidak ada.');

const sql = readFileSync(file, 'utf8');
const client = new pg.Client({
  host: 'aws-1-ap-southeast-2.pooler.supabase.com',
  port: 5432,
  user: `postgres.${REF}`,
  password: dbPassword,
  database: 'postgres',
  ssl: { rejectUnauthorized: false },
  connectionTimeoutMillis: 20000
});

await client.connect();
try {
  await client.query('begin');
  await client.query(sql);
  await client.query('commit');
  const policies = await client.query(
    "select count(*)::int as n from pg_policies where schemaname = 'public'"
  );
  console.log(`ok  migrasi diterapkan: ${file}`);
  console.log(`ok  total kebijakan RLS publik: ${policies.rows[0].n}`);
} catch (error) {
  await client.query('rollback');
  throw error;
} finally {
  await client.end();
}
