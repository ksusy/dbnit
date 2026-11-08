import { pool } from "../db/pool.js";

export type CategoryCount = { slug: string; name: string; moduleCount: number };

// LEFT JOIN keeps categories that have no modules (count 0)
export async function listWithCounts(): Promise<CategoryCount[]> {
  const result = await pool.query<CategoryCount>(
    `SELECT c.slug, c.name, count(m.id)::int AS "moduleCount"
     FROM categories c
     LEFT JOIN modules m ON m.category_id = c.id
     GROUP BY c.id
     ORDER BY c.id`,
  );
  return result.rows;
}
