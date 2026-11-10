import { z } from "zod";

// Shared contract: depends only on zod so the client can import this file too
const encoder = new TextEncoder();

// bcrypt reads only the first 72 bytes, so a longer password would be silently cut
export const CredentialsSchema = z.strictObject({
  // trim and lowercase first, then check the shape of what will be stored
  email: z.string().trim().toLowerCase().max(254).pipe(z.email()),
  password: z
    .string()
    .min(8)
    .refine((value) => encoder.encode(value).length <= 72, "Use at most 72 bytes"),
});

export type Credentials = z.infer<typeof CredentialsSchema>;
