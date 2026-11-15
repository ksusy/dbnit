import bcrypt from "bcryptjs";
import { ApiError } from "../errors.js";
import * as repo from "../repositories/users.repository.js";
import type { Credentials } from "../schemas/auth.js";
import { signSession } from "../session.js";

const COST = 12;
// Compared when the email is unknown, so a missing user costs the same time as a wrong password
const DUMMY_HASH = bcrypt.hashSync("not-a-real-password", COST);

export async function register({ email, password }: Credentials) {
  const user = await repo.insert(email, await bcrypt.hash(password, COST));
  return { user, token: await signSession(user.id) };
}

export async function login({ email, password }: Credentials) {
  const found = await repo.findByEmail(email);
  const ok = await bcrypt.compare(password, found?.passwordHash ?? DUMMY_HASH);
  if (!found || !ok) {
    throw new ApiError(401, "UNAUTHORIZED", "Invalid email or password");
  }
  return { user: found, token: await signSession(found.id) };
}

// Bad, forged or expired session, or a deleted user: not signed in
export async function currentUser(userId: string | undefined) {
  const user = userId === undefined ? undefined : await repo.findById(userId);
  if (!user) {
    throw new ApiError(401, "UNAUTHORIZED", "Sign in first");
  }
  return user;
}
