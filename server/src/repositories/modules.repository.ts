import { readFileSync } from "node:fs";
import { ModuleSchema } from "../schemas/module.js";
import type { Module } from "../schemas/module.js";

export type StoredModule = Module & { createdAt: string; updatedAt: string };

const seedUrl = new URL("../../../client/public/data/modules.json", import.meta.url);

// shortcut: in-memory store, lost on restart — Postgres in lab 9
const store = new Map<string, StoredModule>();

// Bad seed data should stop the server at startup, not break a request later
const seed = ModuleSchema.array().parse(JSON.parse(readFileSync(seedUrl, "utf-8")));
// One timestamp for the whole seed: these records all appeared at startup
const seededAt = new Date().toISOString();
for (const item of seed) {
  store.set(item.slug, { ...item, createdAt: seededAt, updatedAt: seededAt });
}

export function list(): StoredModule[] {
  return [...store.values()];
}

export function findBySlug(slug: string): StoredModule | undefined {
  return store.get(slug);
}

export function insert(item: Module): StoredModule {
  const now = new Date().toISOString();
  const stored = { ...item, createdAt: now, updatedAt: now };
  store.set(item.slug, stored);
  return stored;
}

export function update(slug: string, changes: Partial<Module>): StoredModule | undefined {
  const current = store.get(slug);
  if (!current) {
    return undefined;
  }
  const stored = { ...current, ...changes, slug, updatedAt: new Date().toISOString() };
  store.set(slug, stored);
  return stored;
}

export function remove(slug: string): boolean {
  return store.delete(slug);
}
