import { useState } from "react";
import { installCommand } from "../installCommand";

interface SelectionBarProps {
  slugs: string[];
}

interface CopyResult {
  command: string;
  text: string;
}

export function SelectionBar({ slugs }: SelectionBarProps) {
  const [copyResult, setCopyResult] = useState<CopyResult | null>(null);
  const command = installCommand(slugs);
  // The message belongs to one command: a changed selection hides it
  const status = copyResult?.command === command ? copyResult.text : "";

  async function copy(): Promise<void> {
    try {
      await navigator.clipboard.writeText(command);
      setCopyResult({ command, text: "Copied" });
    } catch {
      setCopyResult({ command, text: "Copy failed" });
    }
  }

  return (
    <section className="selection-bar" aria-label="Selected modules" hidden={slugs.length === 0}>
      <p className="selection-bar__count">{slugs.length + " selected"}</p>
      <code className="command selection-bar__command">{command}</code>
      <button className="button selection-bar__copy" type="button" onClick={() => void copy()}>
        Copy
      </button>
      <span className="selection-bar__status" role="status">
        {status}
      </span>
    </section>
  );
}
