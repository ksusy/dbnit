import type { Category, ModuleKind, Plan, Platform } from "./types/module";

// Display names live here once: filters, form, sidebar and cards all read them
export const KIND_LABELS: Record<ModuleKind, string> = {
  RULE: "Rule",
  SKILL: "Skill",
  AI: "AI",
  PACK: "Pack",
};

export const PLAN_LABELS: Record<Plan, string> = { FREE: "Free", VIP: "VIP" };

export const PLATFORM_LABELS: Record<Platform, string> = {
  "claude-code": "Claude Code",
  codex: "Codex",
  cursor: "Cursor",
  copilot: "GitHub Copilot",
  antigravity: "Antigravity",
};

export const CATEGORY_LABELS: Record<Category, string> = {
  structure: "Structure",
  "keys-relations": "Keys & relations",
  indexes: "Indexes",
  "triggers-timestamps": "Triggers & timestamps",
  constraints: "Constraints",
  naming: "Naming",
  "business-logic": "Business logic",
  packs: "Packs",
};
