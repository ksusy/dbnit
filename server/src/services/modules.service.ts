import { ApiError } from "../errors.js";
import * as repo from "../repositories/modules.repository.js";
import type { StoredModule } from "../repositories/modules.repository.js";
import type { Module } from "../schemas/module.js";

function notFound(slug: string): ApiError {
  return new ApiError(404, "NOT_FOUND", `Module "${slug}" not found`);
}

export function listModules(page: number, limit: number) {
  const all = repo.list();
  const start = (page - 1) * limit;
  return {
    data: all.slice(start, start + limit),
    meta: { page, limit, total: all.length, totalPages: Math.ceil(all.length / limit) },
  };
}

export function getModule(slug: string): StoredModule {
  const found = repo.findBySlug(slug);
  if (!found) {
    throw notFound(slug);
  }
  return found;
}

export function createModule(input: Module): StoredModule {
  if (repo.findBySlug(input.slug)) {
    throw new ApiError(409, "CONFLICT", `Module "${input.slug}" already exists`);
  }
  return repo.insert(input);
}

// The slug is the identity, so it is not in the changes
export function updateModule(slug: string, changes: Partial<Omit<Module, "slug">>): StoredModule {
  const updated = repo.update(slug, changes);
  if (!updated) {
    throw notFound(slug);
  }
  return updated;
}

export function deleteModule(slug: string): void {
  if (!repo.remove(slug)) {
    throw notFound(slug);
  }
}
