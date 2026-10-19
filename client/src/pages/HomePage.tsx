import { Link } from "react-router";
import { usePageTitle } from "../usePageTitle";
import { Layout } from "../components/Layout";
import { SectionNav } from "../components/SectionNav";
import type { SectionLink } from "../components/SectionNav";

const SECTIONS: SectionLink[] = [
  { id: "what-dbnit-checks", label: "What dbnit checks" },
  { id: "how-it-works", label: "How it works" },
  { id: "plans", label: "Plans" },
  { id: "get-started", label: "Get started" },
];

const CHECKS = [
  "Structure: tables, columns and data types",
  "Keys & relations: primary and foreign keys",
  "Indexes: missing or unused indexes",
  "Triggers & timestamps: created and updated times",
  "Constraints: NOT NULL, UNIQUE and CHECK rules",
  "Naming: consistent table and column names",
  "Business logic: rules the data must follow",
];

const STEPS = [
  "Paste your schema (DDL).",
  "Get findings ranked by severity.",
  "Apply the suggested SQL fix.",
];

const PLAN_ROWS = [
  { feature: "Browse catalog", free: "Yes", vip: "Yes" },
  { feature: "Copy install command", free: "Yes", vip: "Yes" },
  { feature: "Basic rules", free: "Yes", vip: "Yes" },
  { feature: "All rules", free: "No", vip: "Yes" },
  { feature: "Check history", free: "No", vip: "Yes" },
  { feature: "Statistics", free: "No", vip: "Yes" },
  { feature: "AI improvement plan", free: "No", vip: "Yes, monthly token quota" },
];

export function HomePage() {
  usePageTitle("dbnit — database quality checks");
  return (
    <Layout sidebar={<SectionNav links={SECTIONS} />}>
      <h1>dbnit</h1>
      <p>Find weak spots in your database before they hurt.</p>
      <p>
        dbnit checks database quality and keeps a catalog of AI-tool modules: rules, skills, AI
        checks and packs.
      </p>
      <figure>
        <svg
          className="schema-check"
          role="img"
          aria-label="A table without a primary key, flagged by dbnit with a suggested ALTER TABLE fix"
          viewBox="0 0 480 240"
          width="480"
          height="240"
        >
          <g fontFamily="system-ui, sans-serif" fontSize="16" fill="currentColor">
            <rect
              x="20"
              y="20"
              width="200"
              height="136"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            />
            <rect x="20" y="20" width="200" height="30" fill="currentColor" />
            <text className="schema-check__on-bar" x="32" y="41" fontWeight="700">
              users
            </text>
            <text x="32" y="76">
              id
            </text>
            <text x="32" y="102">
              email
            </text>
            <text x="32" y="128">
              name
            </text>
            <path
              d="M260 30l22 40h-44z"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinejoin="round"
            />
            <text x="260" y="62" textAnchor="middle" fontWeight="700">
              !
            </text>
            <text x="296" y="56" fontWeight="700">
              No primary key
            </text>
            <rect
              x="20"
              y="170"
              width="440"
              height="50"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            />
            <text x="32" y="200" fontFamily="ui-monospace, monospace" fontSize="15">
              ALTER TABLE users ADD PRIMARY KEY (id);
            </text>
          </g>
        </svg>
        <figcaption>A typical finding and its fix.</figcaption>
      </figure>
      <section className="page-section" id="what-dbnit-checks" tabIndex={-1}>
        <h2>What dbnit checks</h2>
        <ul>
          {CHECKS.map((check) => (
            <li key={check}>{check}</li>
          ))}
        </ul>
      </section>
      <section className="page-section" id="how-it-works" tabIndex={-1}>
        <h2>How it works</h2>
        <ol>
          {STEPS.map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ol>
      </section>
      <section className="page-section" id="plans" tabIndex={-1}>
        <h2>Plans</h2>
        <div className="table-wrap" role="region" aria-label="Plans table" tabIndex={0}>
          <table className="table">
            <caption className="table__caption">Free and VIP plans compared</caption>
            <thead>
              <tr>
                <th className="table__cell table__cell--head" scope="col">
                  Feature
                </th>
                <th className="table__cell table__cell--head" scope="col">
                  Free
                </th>
                <th className="table__cell table__cell--head" scope="col">
                  VIP
                </th>
              </tr>
            </thead>
            <tbody>
              {PLAN_ROWS.map((row) => (
                <tr key={row.feature}>
                  <th className="table__cell" scope="row">
                    {row.feature}
                  </th>
                  <td className="table__cell">{row.free}</td>
                  <td className="table__cell">{row.vip}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
      <section className="page-section" id="get-started" tabIndex={-1}>
        <h2>Get started</h2>
        <p>
          Browse the <Link to="/catalog">catalog</Link> or pick your tool on the{" "}
          <Link to="/platforms">platforms</Link> page.
        </p>
      </section>
    </Layout>
  );
}
