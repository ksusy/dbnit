import * as repo from "../repositories/categories.repository.js";

export async function listCategories() {
  return { data: await repo.listWithCounts() };
}
