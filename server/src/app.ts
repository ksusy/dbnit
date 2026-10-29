import cors from "cors";
import express from "express";
import { config } from "./config.js";
import { modulesRouter } from "./routes/modules.routes.js";

export function createApp() {
  const app = express();
  app.use(cors({ origin: config.corsOrigin }));
  app.use(express.json());
  app.use("/api/v1/modules", modulesRouter);
  return app;
}
