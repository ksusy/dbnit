import type { Module } from "./types/module";
import { parseApiModules, parseModules } from "./validate";

const apiUrl = import.meta.env.VITE_API_URL ?? "";

// No API address: the Pages build, which only reads the data file
export const API_MODE = apiUrl !== "";

// Relative to the page, so the data file also works under /dbnit/lab-NN/. 100 is the API's page limit.
export const MODULES_URL = API_MODE ? apiUrl + "/api/v1/modules?limit=100" : "data/modules.json";
export const parseCatalog = API_MODE ? parseApiModules : parseModules;

export interface FieldProblem {
  field: string;
  message: string;
}

// Thrown for any non-2xx answer; `problems` comes from the error envelope's details
export class ApiError extends Error {
  status: number;
  problems: FieldProblem[];

  constructor(status: number, problems: FieldProblem[]) {
    super("Request failed with status " + status);
    this.status = status;
    this.problems = problems;
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null;
}

function readProblems(body: unknown): FieldProblem[] {
  if (!isRecord(body) || !isRecord(body.error) || !Array.isArray(body.error.details)) {
    return [];
  }
  const problems: FieldProblem[] = [];
  const details: unknown[] = body.error.details;
  for (const item of details) {
    if (isRecord(item) && typeof item.field === "string" && typeof item.message === "string") {
      problems.push({ field: item.field, message: item.message });
    }
  }
  return problems;
}

async function send(path: string, method: string, body?: object): Promise<void> {
  const response = await fetch(apiUrl + "/api/v1/modules" + path, {
    method,
    headers: body ? { "Content-Type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!response.ok) {
    // An error page without JSON still has a status
    const answer: unknown = await response.json().catch(() => undefined);
    throw new ApiError(response.status, readProblems(answer));
  }
}

export function createModule(module: Module): Promise<void> {
  return send("", "POST", module);
}

export function updateModule(slug: string, changes: Partial<Module>): Promise<void> {
  return send("/" + encodeURIComponent(slug), "PATCH", changes);
}

export function deleteModule(slug: string): Promise<void> {
  return send("/" + encodeURIComponent(slug), "DELETE");
}
