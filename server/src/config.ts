import { z } from "zod";

const envSchema = z.object({
  PORT: z.coerce.number().int().min(1).max(65535),
  // The browser sends a bare origin; a path or trailing slash would never match it
  CORS_ORIGIN: z.url().refine((value) => URL.canParse(value) && new URL(value).origin === value),
  DATABASE_URL: z.url(),
  // HS256 needs a key as long as the hash (32 bytes)
  JWT_SECRET: z.string().min(32),
});

const result = envSchema.safeParse(process.env);

if (!result.success) {
  // list only the key names: values may be secrets
  const badKeys = Object.keys(z.flattenError(result.error).fieldErrors).join(", ");
  console.error(`Invalid or missing environment variables: ${badKeys}. See .env.example.`);
  process.exit(1);
}

export const config = {
  port: result.data.PORT,
  corsOrigin: result.data.CORS_ORIGIN,
  databaseUrl: result.data.DATABASE_URL,
  jwtSecret: result.data.JWT_SECRET,
};
