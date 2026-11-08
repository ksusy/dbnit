import type pg from "pg";
import { pool, withTransaction } from "../db/pool.js";
import type { ListQuery } from "../schemas/list-query.js";
import type { Module } from "../schemas/module.js";

export type StoredModule = Module & { createdAt: string; updatedAt: string };

type ModuleRow = Omit<Module, "category"> & {
  category: string;
  created_at: Date;
  updated_at: Date;
};

const SELECT_MODULES = `
  SELECT m.slug, m.kind, c.slug AS category, m.plan, m.summary, m.description,
         m.created_at, m.updated_at,
         array_agg(p.slug ORDER BY p.id) AS platforms
  FROM modules m
  JOIN categories c ON c.id = m.category_id
  JOIN module_platforms mp ON mp.module_id = m.id
  JOIN platforms p ON p.id = mp.platform_id`;

const GROUP_BY = "GROUP BY m.id, c.slug";

// Every filter is a bound parameter; a null param switches its condition off
const FILTERS = `
  ($1::text IS NULL OR strpos(lower(m.slug || ' ' || m.summary || ' ' || m.description), lower($1)) > 0)
  AND ($2::text IS NULL OR c.slug = $2)
  AND ($3::text IS NULL OR m.kind = $3)`;

// Safe to interpolate: the value comes from this constant, never from user text
const ORDER_BY: Record<ListQuery["sort"], string> = {
  slug: "m.slug ASC",
  "-slug": "m.slug DESC",
  // Slug breaks ties: seeded rows share one created_at
  createdAt: "m.created_at ASC, m.slug ASC",
  "-createdAt": "m.created_at DESC, m.slug ASC",
};

function toStored(row: ModuleRow): StoredModule {
  return {
    slug: row.slug,
    kind: row.kind,
    category: row.category as Module["category"],
    plan: row.plan,
    summary: row.summary,
    description: row.description,
    platforms: row.platforms,
    createdAt: row.created_at.toISOString(),
    updatedAt: row.updated_at.toISOString(),
  };
}

export async function list(query: ListQuery): Promise<{ items: StoredModule[]; total: number }> {
  const filterParams = [query.q ?? null, query.category ?? null, query.kind ?? null];

  const count = await pool.query<{ total: number }>(
    `SELECT count(*)::int AS total FROM modules m JOIN categories c ON c.id = m.category_id WHERE ${FILTERS}`,
    filterParams,
  );
  const page = await pool.query<ModuleRow>(
    `${SELECT_MODULES} WHERE ${FILTERS} ${GROUP_BY} ORDER BY ${ORDER_BY[query.sort]} LIMIT $4 OFFSET $5`,
    [...filterParams, query.limit, (query.page - 1) * query.limit],
  );
  return { items: page.rows.map(toStored), total: count.rows[0]?.total ?? 0 };
}

export async function findBySlug(slug: string): Promise<StoredModule | undefined> {
  return readBySlug(pool, slug);
}

async function readBySlug(db: pg.Pool | pg.PoolClient, slug: string) {
  const result = await db.query<ModuleRow>(`${SELECT_MODULES} WHERE m.slug = $1 ${GROUP_BY}`, [
    slug,
  ]);
  return result.rows[0] ? toStored(result.rows[0]) : undefined;
}

// Linked by module slug so callers never need the numeric id
async function linkPlatforms(client: pg.PoolClient, slug: string, platforms: string[]) {
  await client.query(
    `INSERT INTO module_platforms (module_id, platform_id)
     SELECT m.id, p.id FROM modules m, platforms p
     WHERE m.slug = $1 AND p.slug = ANY($2::text[])`,
    [slug, platforms],
  );
}

export async function insert(item: Module): Promise<StoredModule> {
  return withTransaction(async (client) => {
    await client.query(
      `INSERT INTO modules (slug, kind, category_id, plan, summary, description)
       VALUES ($1, $2, (SELECT id FROM categories WHERE slug = $3), $4, $5, $6)`,
      [item.slug, item.kind, item.category, item.plan, item.summary, item.description],
    );
    await linkPlatforms(client, item.slug, item.platforms);
    const created = await readBySlug(client, item.slug);
    if (!created) {
      // Cannot happen while every module has a platform; throwing rolls the insert back
      throw new Error(`Module ${item.slug} was not readable after insert`);
    }
    return created;
  });
}

export async function update(
  slug: string,
  changes: Partial<Module>,
): Promise<StoredModule | undefined> {
  return withTransaction(async (client) => {
    // A null param keeps the old value (COALESCE), so one fixed statement covers every PATCH
    const updated = await client.query(
      `UPDATE modules SET
         kind = COALESCE($2, kind),
         category_id = COALESCE((SELECT id FROM categories WHERE slug = $3), category_id),
         plan = COALESCE($4, plan),
         summary = COALESCE($5, summary),
         description = COALESCE($6, description),
         updated_at = now()
       WHERE slug = $1`,
      [
        slug,
        changes.kind ?? null,
        changes.category ?? null,
        changes.plan ?? null,
        changes.summary ?? null,
        changes.description ?? null,
      ],
    );
    if (updated.rowCount === 0) {
      return undefined;
    }
    if (changes.platforms) {
      await client.query(
        "DELETE FROM module_platforms WHERE module_id = (SELECT id FROM modules WHERE slug = $1)",
        [slug],
      );
      await linkPlatforms(client, slug, changes.platforms);
    }
    return readBySlug(client, slug);
  });
}

export async function remove(slug: string): Promise<boolean> {
  // CASCADE removes the platform links
  const result = await pool.query("DELETE FROM modules WHERE slug = $1", [slug]);
  return (result.rowCount ?? 0) > 0;
}
