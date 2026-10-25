import type { ReactNode } from "react";
import { usePageTitle } from "../usePageTitle";
import { Link } from "react-router";
import { Layout } from "../components/Layout";
import { SectionNav } from "../components/SectionNav";
import type { SectionLink } from "../components/SectionNav";

interface Platform {
  id: string;
  name: string;
  intro: ReactNode;
  paths: string[];
}

const SECTIONS: SectionLink[] = [
  { id: "setup", label: "Setup in three steps" },
  { id: "claude-code", label: "Claude Code" },
  { id: "codex", label: "Codex" },
  { id: "cursor", label: "Cursor" },
  { id: "copilot", label: "GitHub Copilot" },
  { id: "antigravity", label: "Antigravity" },
];

const PLATFORMS: Platform[] = [
  {
    id: "claude-code",
    name: "Claude Code",
    intro: "Claude Code reads its instructions and extensions from these places.",
    paths: ["CLAUDE.md", ".claude/agents/", ".claude/commands/", ".claude/skills/"],
  },
  {
    id: "codex",
    name: "Codex",
    intro: "Codex reads one instructions file in the project root.",
    paths: ["AGENTS.md"],
  },
  {
    id: "cursor",
    name: "Cursor",
    intro: "Cursor keeps its project rules in one folder.",
    paths: [".cursor/rules/"],
  },
  {
    id: "copilot",
    name: "GitHub Copilot",
    intro: (
      <>
        Copilot reads a single instructions file inside the <code>.github</code> folder.
      </>
    ),
    paths: [".github/copilot-instructions.md"],
  },
  {
    id: "antigravity",
    name: "Antigravity",
    intro: "Antigravity reads the shared instructions file and a rules folder.",
    paths: ["AGENTS.md", ".agents/rules/"],
  },
];

export function PlatformsPage() {
  usePageTitle("Platforms — dbnit");
  return (
    <Layout sidebar={<SectionNav links={SECTIONS} />}>
      <h1>Platforms</h1>
      <svg
        className="page-icon"
        viewBox="0 0 48 48"
        width="48"
        height="48"
        fill="none"
        stroke="currentColor"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
        focusable="false"
      >
        <path d="M17 6v10M31 6v10" />
        <path d="M10 16h28v8a14 14 0 0 1-28 0z" />
        <path d="M24 38v6" />
      </svg>
      <p>
        dbnit modules work with several AI coding tools. The module is the same everywhere; only the
        place it goes into is different.
      </p>
      <section className="page-section" id="setup" tabIndex={-1}>
        <h2>Setup in three steps</h2>
        <ol>
          <li>
            Pick modules in the <Link to="/catalog">catalog</Link>.
          </li>
          <li>Copy the install command.</li>
          <li>Run it in your project root.</li>
        </ol>
      </section>
      {PLATFORMS.map((platform) => (
        <section className="page-section" id={platform.id} tabIndex={-1} key={platform.id}>
          <h2>{platform.name}</h2>
          <p>{platform.intro}</p>
          <ul>
            {platform.paths.map((path) => (
              <li key={path}>
                <code>{path}</code>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </Layout>
  );
}
