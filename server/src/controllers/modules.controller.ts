import type { Request, Response } from "express";
import { ListQuerySchema } from "../schemas/list-query.js";
import { ModuleChangesSchema, ModuleSchema } from "../schemas/module.js";
import * as service from "../services/modules.service.js";
import { parseBody, parseQuery } from "../validate.js";

export function list(req: Request, res: Response) {
  const { page, limit } = parseQuery(ListQuerySchema, req.query);
  res.json(service.listModules(page, limit));
}

export function get(req: Request<{ slug: string }>, res: Response) {
  res.json(service.getModule(req.params.slug));
}

export function create(req: Request, res: Response) {
  const created = service.createModule(parseBody(ModuleSchema, req.body));
  res.status(201).location(`/api/v1/modules/${created.slug}`).json(created);
}

export function update(req: Request<{ slug: string }>, res: Response) {
  res.json(service.updateModule(req.params.slug, parseBody(ModuleChangesSchema, req.body)));
}

export function remove(req: Request<{ slug: string }>, res: Response) {
  service.deleteModule(req.params.slug);
  res.status(204).end();
}
