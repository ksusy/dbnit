import type { z } from "zod";
import { ApiError } from "./errors.js";

// An issue about the whole body has an empty path: name the unknown keys, or the body itself
function fieldOf(issue: z.core.$ZodIssue): string {
  if (issue.path.length > 0) {
    return issue.path.join(".");
  }
  return issue.code === "unrecognized_keys" ? issue.keys.join(", ") : "body";
}

function toDetails(error: z.ZodError) {
  return error.issues.map((issue) => ({ field: fieldOf(issue), message: issue.message }));
}

// Bad body = well-formed request, wrong content: 422
export function parseBody<T extends z.ZodType>(schema: T, data: unknown): z.infer<T> {
  const result = schema.safeParse(data);
  if (!result.success) {
    throw new ApiError(422, "VALIDATION_ERROR", "Request body is invalid", toDetails(result.error));
  }
  return result.data;
}

// Bad query = malformed request: 400
export function parseQuery<T extends z.ZodType>(schema: T, data: unknown): z.infer<T> {
  const result = schema.safeParse(data);
  if (!result.success) {
    throw new ApiError(400, "BAD_REQUEST", "Query string is invalid", toDetails(result.error));
  }
  return result.data;
}
