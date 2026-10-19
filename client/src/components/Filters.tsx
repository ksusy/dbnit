import { CATEGORIES, KINDS } from "../types/module";
import { CATEGORY_LABELS, KIND_LABELS } from "../labels";

interface FiltersProps {
  query: string;
  category: string;
  kind: string;
  disabled: boolean;
  onChange: (name: "q" | "cat" | "kind", value: string) => void;
}

export function Filters({ query, category, kind, disabled, onChange }: FiltersProps) {
  return (
    <form
      className="filters"
      role="search"
      aria-label="Filter modules"
      // Enter in the search box must not reload the page
      onSubmit={(event) => event.preventDefault()}
    >
      <div className="field">
        <label className="field__label" htmlFor="filter-q">
          Search
        </label>
        <input
          className="field__control"
          type="search"
          id="filter-q"
          name="q"
          autoComplete="off"
          disabled={disabled}
          value={query}
          onChange={(event) => onChange("q", event.target.value)}
        />
      </div>
      <div className="field">
        <label className="field__label" htmlFor="filter-cat">
          Category
        </label>
        <select
          className="field__control"
          id="filter-cat"
          name="cat"
          disabled={disabled}
          value={category}
          onChange={(event) => onChange("cat", event.target.value)}
        >
          <option value="">All</option>
          {CATEGORIES.map((value) => (
            <option key={value} value={value}>
              {CATEGORY_LABELS[value]}
            </option>
          ))}
        </select>
      </div>
      <div className="field">
        <label className="field__label" htmlFor="filter-kind">
          Kind
        </label>
        <select
          className="field__control"
          id="filter-kind"
          name="kind"
          disabled={disabled}
          value={kind}
          onChange={(event) => onChange("kind", event.target.value)}
        >
          <option value="">All</option>
          {KINDS.map((value) => (
            <option key={value} value={value}>
              {KIND_LABELS[value]}
            </option>
          ))}
        </select>
      </div>
    </form>
  );
}
