// The contract lives in the server's Zod schema; the client reuses it so both sides never drift
import type { Module } from "../../../server/src/schemas/module";

export { CATEGORIES, KINDS, PLANS, PLATFORMS } from "../../../server/src/schemas/module";
export type { Module };

export type ModuleKind = Module["kind"];
export type Plan = Module["plan"];
export type Category = Module["category"];
export type Platform = Module["platforms"][number];
