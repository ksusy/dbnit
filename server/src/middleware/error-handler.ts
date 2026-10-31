import { STATUS_CODES } from "node:http";
import type { NextFunction, Request, Response } from "express";
import { ApiError } from "../errors.js";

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
