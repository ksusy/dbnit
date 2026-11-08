import { ApiError } from "../errors.js";
import * as repo from "../repositories/modules.repository.js";
import type { StoredModule } from "../repositories/modules.repository.js";
import type { ListQuery } from "../schemas/list-query.js";
import type { Module } from "../schemas/module.js";

function notFound(slug: string): ApiError {
  return new ApiError(404, "NOT_FOUND", `Module "${slug}" not found`);
}

export async function listModules(query: ListQuery) {
  const { page, limit } = query;
  const { items, total } = await repo.list(query);
  return { data: items, meta: { page, limit, total, totalPages: Math.ceil(total / limit) } };
}

export async function getModule(slug: string): Promise<StoredModule> {
  const found = await repo.findBySlug(slug);
  if (!found) {
    throw notFound(slug);
  }
  return found;
}

// A taken slug is caught by the UNIQUE constraint and answered with 409 by the error handler
export async function createModule(input: Module): Promise<StoredModule> {
  return repo.insert(input);
}

// The slug is the identity, so it is not in the changes
export async function updateModule(
  slug: string,
  changes: Partial<Omit<Module, "slug">>,
): Promise<StoredModule> {
  const updated = await repo.update(slug, changes);
  if (!updated) {
    throw notFound(slug);
  }
  return updated;
}

export async function deleteModule(slug: string): Promise<void> {
  if (!(await repo.remove(slug))) {
    throw notFound(slug);
  }
}
