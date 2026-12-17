// Isi tagihan contoh ke branch Neon uji coba:
//   SEED_DATABASE_URL=<alamat branch> npm run db:seed:patungan
import { config } from "dotenv";
import { drizzle } from "drizzle-orm/node-postgres";
import { Client } from "pg";

import { seedBills } from "../lib/db/seed-bills.ts";
import { seedTargetProblem } from "../lib/db/seed-target.ts";

const env: Record<string, string> = {};
config({ path: ".env.local", processEnv: env, quiet: true });

const target = process.env.SEED_DATABASE_URL;
const problem = seedTargetProblem(target, [
  env.DATABASE_URL,
  env.DATABASE_URL_UNPOOLED,
]);
if (problem) {
  console.error(problem);
  process.exit(1);
}

const client = new Client({ connectionString: target });
await client.connect();
try {
  const result = await seedBills(drizzle({ client }));
  console.log(
    "created" in result
      ? `${result.created} tagihan contoh dibuat.`
      : `Dilewati: ${result.skipped}`,
  );
} finally {
  await client.end();
}
