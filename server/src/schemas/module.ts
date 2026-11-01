import { z } from "zod";

// Shared contract: depends only on zod so the client can import this file too
export const KINDS = ["RULE", "SKILL", "AI", "PACK"] as const;
export const PLANS = ["FREE", "VIP"] as const;
export const CATEGORIES = [
  "structure",
  "keys-relations",
  "indexes",
  "triggers-timestamps",
  "constraints",
  "naming",
  "business-logic",
  "packs",
] as const;
export const PLATFORMS = ["claude-code", "codex", "cursor", "copilot", "antigravity"] as const;

// An empty slug or text would give an unnamed card and a broken install command
const filled = z.string().trim().min(1);

// Lowercase kebab-case keeps the slug safe inside URLs and the Location header
const slug = z
  .string()
  .max(60)
  .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "Use lowercase letters, digits and single hyphens");

// strict: a typo or an unexpected key is a 422, not silently dropped
export const ModuleSchema = z.strictObject({
  slug,
  kind: z.enum(KINDS),
  category: z.enum(CATEGORIES),
  plan: z.enum(PLANS),
  // Limits keep one card readable; 500 matches the suggest form's description limit
  summary: filled.max(160),
  description: filled.max(500),
  // Each platform once: a repeat would be a duplicate install target
  platforms: z
    .array(z.enum(PLATFORMS))
    .min(1)
    .refine((list) => new Set(list).size === list.length, "List each platform once"),
});

// A PATCH may send any field except the slug (strict rejects it); at least one is required
export const ModuleChangesSchema = ModuleSchema.omit({ slug: true })
  .partial()
  .refine((changes) => Object.keys(changes).length > 0, "Send at least one field to change");

export type Module = z.infer<typeof ModuleSchema>;
