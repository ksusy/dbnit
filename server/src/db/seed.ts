import { readFile } from "node:fs/promises";
import { ModuleSchema } from "../schemas/module.js";
import { pool, withTransaction } from "./pool.js";

const file = new URL("../../../client/public/data/modules.json", import.meta.url);
const modules = ModuleSchema.array().parse(JSON.parse(await readFile(file, "utf8")));

try {
  const added = await withTransaction(async (client) => {
    let count = 0;
    for (const m of modules) {
      // DO NOTHING keeps the seed safe to run twice; no row back = already there
      const { rows } = await client.query<{ id: string }>(
        `INSERT INTO modules (slug, kind, category_id, plan, summary, description)
         VALUES ($1, $2, (SELECT id FROM categories WHERE slug = $3), $4, $5, $6)
         ON CONFLICT (slug) DO NOTHING
         RETURNING id`,
        [m.slug, m.kind, m.category, m.plan, m.summary, m.description],
      );
      const row = rows[0];
      if (!row) continue;
      await client.query(
        `INSERT INTO module_platforms (module_id, platform_id)
         SELECT $1, id FROM platforms WHERE slug = ANY($2::text[])`,
        [row.id, m.platforms],
      );
      count++;
    }
    return count;
  });
  console.log(`Seeded ${added} new modules (${modules.length} total)`);
} finally {
  await pool.end();
}
