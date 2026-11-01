import { Router } from "express";
import * as controller from "../controllers/modules.controller.js";

export const modulesRouter = Router();

modulesRouter.get("/", controller.list);
modulesRouter.post("/", controller.create);
modulesRouter.get("/:slug", controller.get);
modulesRouter.patch("/:slug", controller.update);
modulesRouter.delete("/:slug", controller.remove);
