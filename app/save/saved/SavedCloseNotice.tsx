"use client";

import { useEffect, useState } from "react";

export function SavedCloseNotice() {
  const [showFallback, setShowFallback] = useState(false);

  useEffect(() => {
    window.close();
    const timer = window.setTimeout(() => {
      setShowFallback(true);
    }, 300);

    return () => window.clearTimeout(timer);
  }, []);

  if (!showFallback) return null;

  return (
    <p className="rounded-lg border border-slate-200 bg-white p-4 text-sm text-slate-700 shadow-sm">
      Saved to pending. You can close this tab.
    </p>
  );
}
