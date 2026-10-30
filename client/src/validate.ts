import { CATEGORIES, KINDS } from "./types/module";
import type { Module } from "./types/module";
import { ModuleSchema } from "../../server/src/schemas/module";

// list.some instead of list.includes: includes only accepts the narrow type, not unknown
function isOneOf<T extends string>(list: readonly T[], value: unknown): value is T {
  return list.some((item) => item === value);
}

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

export type FieldName = "name" | "kind" | "category" | "link" | "description" | "email" | "consent";

export interface SuggestionValues {
  name: string;
  kind: string;
  category: string;
  link: string;
  description: string;
  email: string;
  consent: boolean;
}

// The same rules as the constraint attributes in SuggestForm; the message text is what the user sees
export function validateSuggestion(values: SuggestionValues): Partial<Record<FieldName, string>> {
  const errors: Partial<Record<FieldName, string>> = {};
  const nameLength = values.name.trim().length;
  if (nameLength < 3 || nameLength > 60) {
    errors.name = "Enter a name of 3 to 60 characters.";
  }
  if (!isOneOf(KINDS, values.kind)) {
    errors.kind = "Choose a kind.";
  }
  if (!isOneOf(CATEGORIES, values.category)) {
    errors.category = "Choose a category.";
  }
  // The link is optional, but when it is filled it must be https
  const link = values.link.trim();
  if (link !== "" && !(link.startsWith("https://") && URL.canParse(link))) {
    errors.link = "Enter a link that starts with https://.";
  }
  const descriptionLength = values.description.trim().length;
  if (descriptionLength < 20 || descriptionLength > 500) {
    errors.description = "Describe the module in 20 to 500 characters.";
  }
  // Light check on purpose: something@domain.tld; the real check is a confirmation email (later)
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email.trim())) {
    errors.email = "Enter a valid email address.";
  }
  if (!values.consent) {
    errors.consent = "Please agree before sending.";
  }
  return errors;
}
