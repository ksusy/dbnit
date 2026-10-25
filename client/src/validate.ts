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
