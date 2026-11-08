import cors from "cors";
import express from "express";
import { config } from "./config.js";
import { errorHandler } from "./middleware/error-handler.js";
import { logger } from "./middleware/logger.js";
import { notFound } from "./middleware/not-found.js";
import { categoriesRouter } from "./routes/categories.routes.js";
import { modulesRouter } from "./routes/modules.routes.js";

export function createApp() {
  const app = express();
  app.use(cors({ origin: config.corsOrigin }));
  app.use(logger);
  app.use(express.json());
  app.use("/api/v1/categories", categoriesRouter);
  app.use("/api/v1/modules", modulesRouter);
  app.use(notFound);
  app.use(errorHandler);
  return app;
}
