import pg from "pg";
import { config } from "../config.js";

export const pool = new pg.Pool({
  connectionString: config.databaseUrl,
  // A runaway query is cut after 5 s instead of holding a connection
  statement_timeout: 5000,
});

// An idle connection can drop (DB restart, cloud timeout); without a listener that error kills the process
pool.on("error", (error) => {
  console.error("Idle database connection failed", error);
});

// All-or-nothing: if any step throws, nothing is saved
export async function withTransaction<T>(work: (client: pg.PoolClient) => Promise<T>): Promise<T> {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const result = await work(client);
    await client.query("COMMIT");
    return result;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
}
