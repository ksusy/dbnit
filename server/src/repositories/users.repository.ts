import { pool } from "../db/pool.js";

export type User = { id: string; email: string; role: "FREE" | "ADMIN" };

export async function findByEmail(
  email: string,
): Promise<(User & { passwordHash: string }) | undefined> {
  const result = await pool.query<User & { passwordHash: string }>(
    `SELECT id, email, role, password_hash AS "passwordHash" FROM users WHERE email = $1`,
    [email],
  );
  return result.rows[0];
}

export async function findById(id: string): Promise<User | undefined> {
  const result = await pool.query<User>(`SELECT id, email, role FROM users WHERE id = $1`, [id]);
  return result.rows[0];
}

// A taken email is caught by the UNIQUE constraint (23505) and answered with 409 by the error handler
export async function insert(email: string, passwordHash: string): Promise<User> {
  const result = await pool.query<User>(
    `INSERT INTO users (email, password_hash) VALUES ($1, $2) RETURNING id, email, role`,
    [email, passwordHash],
  );
  return result.rows[0] as User;
}
