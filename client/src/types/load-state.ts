import type { Module } from "./module";

export type LoadState =
  | { status: "loading" }
  | { status: "error"; message: string }
  | { status: "ready"; modules: Module[] };
