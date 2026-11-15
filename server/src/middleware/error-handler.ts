import { STATUS_CODES } from "node:http";
import type { NextFunction, Request, Response } from "express";
import pg from "pg";
import { ApiError } from "../errors.js";

// Postgres codes for broken rules: FK (23503), CHECK (23514), NOT NULL (23502),
// and a text value Postgres cannot store, like a NUL byte (22021).
// Zod catches most of these first; the database is the last guard.
const BROKEN_RULE_CODES = new Set(["23503", "23514", "23502", "22021"]);

// body-parser errors are plain Errors with a `type` field
function hasType(err: unknown, type: string) {
  return typeof err === "object" && err !== null && "type" in err && err.type === type;
}

// Express and body-parser mark client mistakes (bad URL encoding, unknown charset, too large…)
// with a 4xx `status`; anything without one is our bug
function clientStatus(err: unknown): number | undefined {
  if (
    typeof err === "object" &&
    err !== null &&
    "status" in err &&
    typeof err.status === "number"
  ) {
    return err.status >= 400 && err.status < 500 ? err.status : undefined;
  }
  return undefined;
}

// "Payload Too Large" -> "PAYLOAD_TOO_LARGE"
function codeOf(status: number): string {
  return (STATUS_CODES[status] ?? "Bad Request").toUpperCase().replaceAll(" ", "_");
}

function send(
  res: Response,
  status: number,
  code: string,
  message: string,
  details: unknown[] = [],
) {
  res.status(status).json({ error: { code, message, details } });
}

// Express recognises an error handler by its 4 arguments, so unused `_next` must stay
export function errorHandler(err: unknown, _req: Request, res: Response, _next: NextFunction) {
  const status = clientStatus(err);
  if (err instanceof ApiError) {
    send(res, err.status, err.code, err.message, err.details);
  } else if (err instanceof pg.DatabaseError && err.code === "23505") {
    // UNIQUE: the only safe duplicate check, two requests can race past any SELECT first
    // The UNIQUEs a client can hit are named for the form field
    const details =
      err.constraint === "modules_slug_key"
        ? [{ field: "slug", message: "This slug is taken" }]
        : err.constraint === "users_email_key"
          ? [{ field: "email", message: "This email is already registered" }]
          : [];
    send(res, 409, "CONFLICT", "A record with this key already exists", details);
  } else if (err instanceof pg.DatabaseError && BROKEN_RULE_CODES.has(err.code ?? "")) {
    // The constraint name helps us debug, but stays out of the response
    console.error(`Broken database rule: ${err.constraint ?? err.code}`);
    send(res, 400, "BAD_REQUEST", "Request breaks a data rule");
  } else if (hasType(err, "entity.parse.failed")) {
    send(res, 400, "BAD_REQUEST", "Request body is not valid JSON");
  } else if (status !== undefined) {
    send(res, status, codeOf(status), STATUS_CODES[status] ?? "Bad Request");
  } else {
    // Log the real error, never show it to the client
    console.error(err);
    send(res, 500, "INTERNAL_ERROR", "Internal server error");
  }
}
