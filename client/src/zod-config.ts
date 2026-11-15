import { z } from "zod";

// The live site's CSP has no 'unsafe-eval': stop zod probing new Function (a CSP violation)
z.config({ jitless: true });
