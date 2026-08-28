"use client";

import { useState } from "react";

// LinkedIn's share dialog (linkedin.com/sharing/share-offsite) only
// reliably accepts a `url` param -- it does NOT let you pre-populate the
// post's text via URL params (that capability was deprecated years ago
// across LinkedIn's share endpoints). The honest fix: copy the suggested
// caption to the clipboard and open the share dialog, so the visitor
// pastes it themselves, rather than silently building a link that looks
// like it should pre-fill text but won't.
export function LinkedInShareButton({ score, siteUrl }: { score: number; siteUrl: string }) {
  const [copied, setCopied] = useState(false);

  const caption = `I just ran the Agent Governance Scorecard -- scored ${score}/100. If you're deploying production AI agents, run yours: ${siteUrl}`;

  async function handleClick() {
    try {
      await navigator.clipboard.writeText(caption);
      setCopied(true);
      setTimeout(() => setCopied(false), 3000);
    } catch {
      // Clipboard API can fail (permissions, insecure context) -- opening
      // the share dialog is still useful even if the copy silently
      // didn't happen, so don't block on it.
    }
    window.open(
      `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(siteUrl)}`,
      "_blank",
      "noopener,noreferrer"
    );
  }

  return (
    <div>
      <button
        type="button"
        onClick={handleClick}
        className="rounded-lg border border-border bg-surface px-5 py-3 text-sm font-medium text-foreground/80 hover:border-primary/50 hover:text-foreground transition-colors"
      >
        Share on LinkedIn
      </button>
      {copied && (
        <p className="mt-2 text-xs font-mono text-green">Caption copied -- paste it into your post.</p>
      )}
    </div>
  );
}
