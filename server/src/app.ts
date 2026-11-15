import cookieParser from "cookie-parser";
import cors from "cors";
import express from "express";
import helmet from "helmet";
import { config } from "./config.js";
import { errorHandler } from "./middleware/error-handler.js";
import { logger } from "./middleware/logger.js";
import { notFound } from "./middleware/not-found.js";
import { authRouter } from "./routes/auth.routes.js";
import { categoriesRouter } from "./routes/categories.routes.js";
import { modulesRouter } from "./routes/modules.routes.js";

export function createApp() {
  const app = express();
  // Security headers (also drops X-Powered-By)
  app.use(helmet());
  app.use(cors({ origin: config.corsOrigin }));
  app.use(logger);
  app.use(express.json({ limit: "10kb" }));
  app.use(cookieParser());
  app.use("/api/v1/auth", authRouter);
  app.use("/api/v1/categories", categoriesRouter);
  app.use("/api/v1/modules", modulesRouter);
  app.use(notFound);
  app.use(errorHandler);
  return app;
}
