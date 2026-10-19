import type { Module } from "../types/module";
import { ModuleCard } from "./ModuleCard";

interface ModuleGridProps {
  modules: Module[];
  selected: Set<string>;
  onToggle: (slug: string) => void;
}

export function ModuleGrid({ modules, selected, onToggle }: ModuleGridProps) {
  return (
    <div className="card-grid">
      {modules.map((module) => (
        <ModuleCard
          key={module.slug}
          module={module}
          selected={selected.has(module.slug)}
          onToggle={onToggle}
        />
      ))}
    </div>
  );
}
