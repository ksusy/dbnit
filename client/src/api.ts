import type { Credentials } from "../../server/src/schemas/auth";
import type { Module } from "./types/module";
import { parseApiModules, parseModules } from "./validate";

// The API base including /api, same-origin so the session cookie travels with every request
const apiUrl = import.meta.env.VITE_API_URL ?? "";

// No API address: the Pages build, which only reads the data file
export const API_MODE = apiUrl !== "";

// Relative to the page, so the data file also works under /dbnit/lab-NN/. 100 is the API's page limit.
export const MODULES_URL = API_MODE ? apiUrl + "/v1/modules?limit=100" : "data/modules.json";
export const parseCatalog = API_MODE ? parseApiModules : parseModules;

export const SESSION_ERROR_TEXT =
  "Your session has expired or you are not an admin. Sign in again.";

// 401 = no valid session, 403 = signed in but not an admin
export function isAuthError(error: unknown): boolean {
  return error instanceof ApiError && (error.status === 401 || error.status === 403);
}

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

// 204 has no body; every other success answer is JSON
async function request(path: string, method: string, body?: object): Promise<unknown> {
  const response = await fetch(apiUrl + path, {
    method,
    headers: body ? { "Content-Type": "application/json" } : undefined,
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!response.ok) {
    // An error page without JSON still has a status
    const answer: unknown = await response.json().catch(() => undefined);
    throw new ApiError(response.status, readProblems(answer));
  }
  return response.status === 204 ? undefined : response.json();
}

export async function createModule(module: Module): Promise<void> {
  await request("/v1/modules", "POST", module);
}

export async function updateModule(slug: string, changes: Partial<Module>): Promise<void> {
  await request("/v1/modules/" + encodeURIComponent(slug), "PATCH", changes);
}

export async function deleteModule(slug: string): Promise<void> {
  await request("/v1/modules/" + encodeURIComponent(slug), "DELETE");
}

export interface User {
  email: string;
  role: string;
}

function readUser(answer: unknown): User {
  if (isRecord(answer) && typeof answer.email === "string" && typeof answer.role === "string") {
    return { email: answer.email, role: answer.role };
  }
  throw new Error("API answer is not a user");
}

export async function fetchMe(): Promise<User> {
  return readUser(await request("/v1/auth/me", "GET"));
}

export async function login(credentials: Credentials): Promise<User> {
  return readUser(await request("/v1/auth/login", "POST", credentials));
}

export async function register(credentials: Credentials): Promise<User> {
  return readUser(await request("/v1/auth/register", "POST", credentials));
}

export async function logout(): Promise<void> {
  await request("/v1/auth/logout", "POST");
}
