import { z } from "zod";
import { CATEGORIES, KINDS } from "./module.js";

export const SORTS = ["slug", "-slug", "createdAt", "-createdAt"] as const;

// Unknown query keys are stripped (zod default), so trackers like ?utm_source do not break requests
export const ListQuerySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  q: z.string().trim().max(100).optional(),
  category: z.enum(CATEGORIES).optional(),
  kind: z.enum(KINDS).optional(),
  sort: z.enum(SORTS).default("slug"),
});

export type ListQuery = z.infer<typeof ListQuerySchema>;
