import type { Request, Response } from "express";
import * as service from "../services/categories.service.js";

export async function list(_req: Request, res: Response) {
  res.json(await service.listCategories());
}
