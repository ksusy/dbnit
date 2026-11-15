import type { NextFunction, Request, Response } from "express";
import { ApiError } from "../errors.js";
import { currentUser } from "../services/auth.service.js";
import { readSession } from "../session.js";

// The role is read from the DB, not the token, so a promote or demote works at once
export async function requireAdmin(req: Request, _res: Response, next: NextFunction) {
  const session = await readSession(req);
  const user = await currentUser(session?.userId);
  if (user.role !== "ADMIN") {
    throw new ApiError(403, "FORBIDDEN", "Only admins can change modules");
  }
  next();
}
