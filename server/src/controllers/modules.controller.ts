import type { Request, Response } from "express";
import { ListQuerySchema } from "../schemas/list-query.js";
import { ModuleChangesSchema, ModuleSchema } from "../schemas/module.js";
import * as service from "../services/modules.service.js";
import { parseBody, parseQuery } from "../validate.js";

export async function list(req: Request, res: Response) {
  res.json(await service.listModules(parseQuery(ListQuerySchema, req.query)));
}

export async function get(req: Request<{ slug: string }>, res: Response) {
  res.json(await service.getModule(req.params.slug));
}

export async function create(req: Request, res: Response) {
  const created = await service.createModule(parseBody(ModuleSchema, req.body));
  res.status(201).location(`/api/v1/modules/${created.slug}`).json(created);
}

export async function update(req: Request<{ slug: string }>, res: Response) {
  res.json(await service.updateModule(req.params.slug, parseBody(ModuleChangesSchema, req.body)));
}

export async function remove(req: Request<{ slug: string }>, res: Response) {
  await service.deleteModule(req.params.slug);
  res.status(204).end();
}
