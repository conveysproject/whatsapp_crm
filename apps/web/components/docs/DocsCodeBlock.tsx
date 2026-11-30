"use client";

import { useState, type JSX } from "react";

/**
 * Interactive syntax-formatted code container with a one-click clipboard copy button.
 */
export function DocsCodeBlock({
  title,
  language,
  code,
}: {
  title?: string;
  language: string;
  code: string;
}): JSX.Element {
  const [copied, setCopied] = useState(false);

  const handleCopy = async (): Promise<void> => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="dcb-wrap">
      <div className="dcb-head">
        <div className="dcb-meta">
          <span className="dcb-lang">{language}</span>
          {title && <span className="dcb-title">{title}</span>}
        </div>
        <button
          type="button"
          onClick={() => {
            void handleCopy();
          }}
          className="dcb-copy"
          aria-label={`Copy ${title ?? language} snippet`}
        >
          {copied ? "Copied ✓" : "Copy"}
        </button>
      </div>
      <pre className="dcb-pre">
        <code>{code}</code>
      </pre>
    </div>
  );
}
