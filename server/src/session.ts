import type { CookieOptions, Request } from "express";
import { jwtVerify, SignJWT } from "jose";
import { config } from "./config.js";

export const COOKIE_NAME = "session";
const ONE_DAY_SECONDS = 24 * 60 * 60;
const key = new TextEncoder().encode(config.jwtSecret);

// One place for the flags: set and clear must match, or the browser keeps the cookie
export const cookieOptions: CookieOptions = {
  httpOnly: true,
  secure: true,
  sameSite: "lax",
  path: "/",
  maxAge: ONE_DAY_SECONDS * 1000,
};

// Only the user id: the role is read from the DB, so a promote works at once
export function signSession(userId: string): Promise<string> {
  return new SignJWT()
    .setProtectedHeader({ alg: "HS256" })
    .setSubject(userId)
    .setIssuedAt()
    .setExpirationTime("1d")
    .sign(key);
}

// Bad, forged or expired token = not signed in
export async function readSession(req: Request): Promise<{ userId: string } | undefined> {
  const token: unknown = req.cookies?.[COOKIE_NAME];
  if (typeof token !== "string") {
    return undefined;
  }
  try {
    const { payload } = await jwtVerify(token, key, { algorithms: ["HS256"] });
    if (typeof payload.sub !== "string") {
      return undefined;
    }
    return { userId: payload.sub };
  } catch {
    return undefined;
  }
}
