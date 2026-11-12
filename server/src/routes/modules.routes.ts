import { Router } from "express";
import * as controller from "../controllers/modules.controller.js";
import { requireAdmin } from "../middleware/require-admin.js";

export const modulesRouter = Router();

modulesRouter.get("/", controller.list);
modulesRouter.post("/", requireAdmin, controller.create);
modulesRouter.get("/:slug", controller.get);
modulesRouter.patch("/:slug", requireAdmin, controller.update);
modulesRouter.delete("/:slug", requireAdmin, controller.remove);
