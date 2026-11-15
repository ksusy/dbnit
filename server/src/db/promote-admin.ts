import { pool } from "./pool.js";

const email = process.argv[2];
if (!email) {
  console.error("Usage: npm run promote-admin -- <email>");
  process.exit(1);
}

try {
  // Same normalising as registration, so the typed email matches the stored one
  const { rows } = await pool.query<{ email: string }>(
    `UPDATE users SET role = 'ADMIN' WHERE email = lower(trim($1)) RETURNING email`,
    [email],
  );
  if (!rows[0]) {
    console.error("No user with this email");
    process.exitCode = 1;
  } else {
    console.log(`${rows[0].email} is now an admin`);
  }
} finally {
  await pool.end();
}
