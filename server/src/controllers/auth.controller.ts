import type { Request, Response } from "express";
import { CredentialsSchema } from "../schemas/auth.js";
import * as service from "../services/auth.service.js";
import { COOKIE_NAME, cookieOptions, readSession } from "../session.js";
import { parseBody } from "../validate.js";

export async function register(req: Request, res: Response) {
  const { user, token } = await service.register(parseBody(CredentialsSchema, req.body));
  res
    .cookie(COOKIE_NAME, token, cookieOptions)
    .status(201)
    .json({ email: user.email, role: user.role });
}

export async function login(req: Request, res: Response) {
  const { user, token } = await service.login(parseBody(CredentialsSchema, req.body));
  res.cookie(COOKIE_NAME, token, cookieOptions).json({ email: user.email, role: user.role });
}

export function logout(_req: Request, res: Response) {
  // maxAge in the options is ignored by clearCookie in Express 5, the other flags must match
  res.clearCookie(COOKIE_NAME, cookieOptions).status(204).end();
}

export async function me(req: Request, res: Response) {
  const session = await readSession(req);
  const user = await service.currentUser(session?.userId);
  res.json({ email: user.email, role: user.role });
}
