-- Up Migration

-- The list filter: WHERE category_id = ? AND kind = ?
CREATE INDEX modules_category_id_kind_idx ON modules (category_id, kind);

-- The createdAt sort
CREATE INDEX modules_created_at_idx ON modules (created_at);

-- FK lookup by platform; the PK (module_id, platform_id) only helps module_id first
CREATE INDEX module_platforms_platform_id_idx ON module_platforms (platform_id);

-- Down Migration

DROP INDEX module_platforms_platform_id_idx;
DROP INDEX modules_created_at_idx;
DROP INDEX modules_category_id_kind_idx;
