import cors from "cors";
import express from "express";
import { config } from "./config.js";

export function createApp() {
  const app = express();
  app.use(cors({ origin: config.corsOrigin }));
  app.use(express.json());
  return app;
}
