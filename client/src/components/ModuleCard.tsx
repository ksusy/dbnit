import { Link } from "react-router";
import { KIND_LABELS, PLAN_LABELS } from "../labels";
import type { Module } from "../types/module";

interface ModuleCardProps {
  module: Module;
  selected: boolean;
  onToggle: (slug: string) => void;
  onOpen: (slug: string, opener: HTMLElement) => void;
}

export function ModuleCard({ module, selected, onToggle, onOpen }: ModuleCardProps) {
  const planClass = module.plan === "VIP" ? "card__plan card__plan--vip" : "card__plan";
  return (
    <article className="card">
      <header className="card__header">
        <h3 className="card__title">
          <button
            className="card__open"
            type="button"
            aria-haspopup="dialog"
            onClick={(event) => onOpen(module.slug, event.currentTarget)}
          >
            {module.slug}
          </button>
        </h3>
        <span className="card__kind">{KIND_LABELS[module.kind]}</span>
      </header>
      <p className="card__text">{module.summary}</p>
      <footer className="card__footer">
        <span className={planClass}>{PLAN_LABELS[module.plan]}</span>
        <label className="card__select">
          <input
            className="card__check"
            type="checkbox"
            value={module.slug}
            checked={selected}
            onChange={() => onToggle(module.slug)}
          />
          Select<span className="visually-hidden">{" " + module.slug}</span>
          {/* this trailing space gave the lab 6 label its width; the look stays the same */}{" "}
        </label>
        <Link className="card__action" to="/platforms">
          Install<span className="visually-hidden">{" " + module.slug}</span>
        </Link>
      </footer>
    </article>
  );
}
