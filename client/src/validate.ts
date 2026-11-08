import type { Module } from "./types/module";
import { ModuleSchema } from "../../server/src/schemas/module";

export function parseModules(data: unknown): Module[] {
  if (!Array.isArray(data)) {
    throw new Error("Modules data must be an array");
  }
  const modules: Module[] = [];
  // The slug is the card's id: two cards with one slug would share a checkbox state
  const seenSlugs = new Set<string>();
  data.forEach((item: unknown, index) => {
    const result = ModuleSchema.safeParse(item);
    if (!result.success) {
      throw new Error("Invalid module at index " + index);
    }
    if (seenSlugs.has(result.data.slug)) {
      throw new Error("Duplicate slug at index " + index + ": " + result.data.slug);
    }
    seenSlugs.add(result.data.slug);
    modules.push(result.data);
  });
  return modules;
}

// The API sends the stored fields too; the client only needs the contract's fields
const STORED_ONLY_KEYS = ["createdAt", "updatedAt"];

export function parseApiModules(body: unknown): Module[] {
  if (typeof body !== "object" || body === null || !("data" in body) || !Array.isArray(body.data)) {
    throw new Error("API response must be an object with a data array");
  }
  const items: unknown[] = body.data;
  return parseModules(
    items.map((item) =>
      typeof item === "object" && item !== null
        ? Object.fromEntries(
            Object.entries(item).filter(([key]) => !STORED_ONLY_KEYS.includes(key)),
          )
        : item,
    ),
  );
}

// The order of the form, so the first invalid field gets the focus
export const FIELD_ORDER = [
  "slug",
  "kind",
  "category",
  "plan",
  "summary",
  "description",
  "platforms",
] as const;

export type FieldName = (typeof FIELD_ORDER)[number];
export type FieldErrors = Partial<Record<FieldName, string>>;

// Select and radios start empty, so "" is a value the schema rejects
export interface ModuleFormValues {
  slug: string;
  kind: string;
  category: string;
  plan: string;
  summary: string;
  description: string;
  platforms: string[];
}

// What the user sees; the shared schema only decides which field is wrong
export const FIELD_MESSAGES: Record<FieldName, string> = {
  slug: "Use lowercase letters, digits and single hyphens, up to 60 characters.",
  kind: "Choose a kind.",
  category: "Choose a category.",
  plan: "Choose a plan.",
  summary: "Enter a summary of up to 160 characters.",
  description: "Enter a description of up to 500 characters.",
  platforms: "Choose at least one platform.",
};

export function toFieldName(name: unknown): FieldName | undefined {
  return FIELD_ORDER.find((field) => field === name);
}

// The module is set only when the values are valid (trimmed by the schema)
export function validateModule(values: ModuleFormValues): {
  errors: FieldErrors;
  module: Module | undefined;
} {
  const errors: FieldErrors = {};
  const result = ModuleSchema.safeParse(values);
  if (!result.success) {
    for (const issue of result.error.issues) {
      const field = toFieldName(issue.path[0]);
      if (field) {
        errors[field] = FIELD_MESSAGES[field];
      }
    }
  }
  return { errors, module: result.success ? result.data : undefined };
}
