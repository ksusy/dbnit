// Reference lists are the single source: the types come from them and the runtime checks use them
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

export type ModuleKind = (typeof KINDS)[number];
export type Plan = (typeof PLANS)[number];
export type Category = (typeof CATEGORIES)[number];
export type Platform = (typeof PLATFORMS)[number];

export interface Module {
  slug: string;
  kind: ModuleKind;
  category: Category;
  plan: Plan;
  summary: string;
  description: string;
  platforms: Platform[];
}
