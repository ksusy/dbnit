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

export const ModuleSchema = z.object({
  slug: filled,
  kind: z.enum(KINDS),
  category: z.enum(CATEGORIES),
  plan: z.enum(PLANS),
  summary: filled,
  description: filled,
  platforms: z.array(z.enum(PLATFORMS)).min(1),
});

export type Module = z.infer<typeof ModuleSchema>;
