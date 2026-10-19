import { CATEGORIES } from "../types/module";
import type { Module } from "../types/module";
import { CATEGORY_LABELS } from "../labels";

interface CategorySidebarProps {
  // undefined until the data is ready: the counts stay empty
  modules: Module[] | undefined;
}

export function CategorySidebar({ modules }: CategorySidebarProps) {
  return (
    <aside className="sidebar" aria-labelledby="sidebar-title">
      <h2 className="sidebar__title" id="sidebar-title">
        Categories
      </h2>
      <ul className="sidebar__list">
        {CATEGORIES.map((category) => (
          <li className="sidebar__item" key={category}>
            {CATEGORY_LABELS[category]}{" "}
            <span className="sidebar__count">
              {modules?.filter((item) => item.category === category).length}
            </span>
          </li>
        ))}
      </ul>
    </aside>
  );
}
