"use client";

import { useEffect, useState } from "react";
import { Check, Copy } from "lucide-react";

export function BookmarkletTools({ bookmarklet }: { bookmarklet: string }) {
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!copied) return;

    const timer = window.setTimeout(() => {
      setCopied(false);
    }, 1800);

    return () => window.clearTimeout(timer);
  }, [copied]);

  async function copyBookmarklet() {
    try {
      await navigator.clipboard.writeText(bookmarklet);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className="grid gap-3">
      <a
        href={bookmarklet}
        className="w-fit rounded-md bg-slate-950 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
      >
        Save to Idea Board
      </a>

      <div className="grid gap-2">
        <div className="flex items-center justify-between gap-3">
          <p className="text-sm font-medium text-slate-700">Bookmarklet code</p>
          <button
            type="button"
            onClick={copyBookmarklet}
            className="inline-flex items-center gap-1.5 rounded-md border border-slate-300 px-3 py-1.5 text-sm text-slate-700 hover:bg-slate-50"
            aria-label="Copy bookmarklet code"
          >
            {copied ? <Check className="h-4 w-4" /> : <Copy className="h-4 w-4" />}
            {copied ? "Copied" : "Copy"}
          </button>
        </div>
        <pre className="overflow-x-auto rounded-md bg-slate-950 p-4 text-sm text-white">
          <code>{bookmarklet}</code>
        </pre>
      </div>
    </div>
  );
}
