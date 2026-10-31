import { ApiError } from "../errors.js";
import * as repo from "../repositories/modules.repository.js";
import type { StoredModule } from "../repositories/modules.repository.js";
import type { ListQuery } from "../schemas/list-query.js";
import type { Module } from "../schemas/module.js";

function notFound(slug: string): ApiError {
  return new ApiError(404, "NOT_FOUND", `Module "${slug}" not found`);
}

function matchesText(item: StoredModule, q: string): boolean {
  const needle = q.toLowerCase();
  return [item.slug, item.summary, item.description].some((text) =>
    text.toLowerCase().includes(needle),
  );
}

function applyFilters(items: StoredModule[], query: ListQuery): StoredModule[] {
  return items.filter(
    (item) =>
      (!query.q || matchesText(item, query.q)) &&
      (!query.category || item.category === query.category) &&
      (!query.kind || item.kind === query.kind),
  );
}

function sortItems(items: StoredModule[], sort: ListQuery["sort"]): StoredModule[] {
  const field = sort.startsWith("-") ? sort.slice(1) : sort;
  const direction = sort.startsWith("-") ? -1 : 1;
  // Slug breaks ties: seed items share one createdAt
  return [...items].sort((a, b) => {
    const byField = field === "slug" ? 0 : a.createdAt.localeCompare(b.createdAt);
    return direction * (byField || a.slug.localeCompare(b.slug));
  });
}

export function listModules(query: ListQuery) {
  const { page, limit } = query;
  const found = sortItems(applyFilters(repo.list(), query), query.sort);
  const start = (page - 1) * limit;
  return {
    data: found.slice(start, start + limit),
    meta: { page, limit, total: found.length, totalPages: Math.ceil(found.length / limit) },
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
