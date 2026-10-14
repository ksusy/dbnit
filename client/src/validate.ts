import { CATEGORIES, KINDS, PLANS, PLATFORMS } from "./types/module";
import type { Module, Platform } from "./types/module";

// list.some instead of list.includes: includes only accepts the narrow type, not unknown
function isOneOf<T extends string>(list: readonly T[], value: unknown): value is T {
  return list.some((item) => item === value);
}

// An empty slug or text would give an unnamed card and a broken install command
function isFilledString(value: unknown): value is string {
  return typeof value === "string" && value.trim() !== "";
}

function isPlatformList(value: unknown): value is Platform[] {
  return Array.isArray(value) && value.every((item) => isOneOf(PLATFORMS, item));
}

export function isModule(value: unknown): value is Module {
  return (
    typeof value === "object" &&
    value !== null &&
    "slug" in value &&
    isFilledString(value.slug) &&
    "kind" in value &&
    isOneOf(KINDS, value.kind) &&
    "category" in value &&
    isOneOf(CATEGORIES, value.category) &&
    "plan" in value &&
    isOneOf(PLANS, value.plan) &&
    "summary" in value &&
    isFilledString(value.summary) &&
    "description" in value &&
    isFilledString(value.description) &&
    "platforms" in value &&
    isPlatformList(value.platforms)
  );
}

export function parseModules(data: unknown): Module[] {
  if (!Array.isArray(data)) {
    throw new Error("Modules data must be an array");
  }
  const modules: Module[] = [];
  // The slug is the card's id: two cards with one slug would share a checkbox state
  const seenSlugs = new Set<string>();
  data.forEach((item: unknown, index) => {
    if (!isModule(item)) {
      throw new Error("Invalid module at index " + index);
    }
    if (seenSlugs.has(item.slug)) {
      throw new Error("Duplicate slug at index " + index + ": " + item.slug);
    }
    seenSlugs.add(item.slug);
    modules.push(item);
  });
  return modules;
}
