"use client";

import { useState, useTransition } from "react";
import { RefreshCw } from "lucide-react";
import { fetchItemMetadataAction, MetadataFetchState } from "@/lib/actions";

export function MetadataFetchButton({ itemId }: { itemId: string }) {
  const [isPending, startTransition] = useTransition();
  const [result, setResult] = useState<MetadataFetchState | null>(null);

  return (
    <div className="grid gap-2">
      <button
        type="button"
        disabled={isPending}
        onClick={() => {
          startTransition(async () => {
            setResult(await fetchItemMetadataAction(itemId));
          });
        }}
        className="inline-flex w-fit items-center gap-2 rounded-md border border-slate-300 px-3 py-1.5 text-sm text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
      >
        <RefreshCw className={`h-4 w-4 ${isPending ? "animate-spin" : ""}`} aria-hidden="true" />
        {isPending ? "Fetching..." : "Fetch metadata"}
      </button>
      {result ? (
        <div className="grid gap-1">
          <p className={`text-sm ${result.ok ? "text-emerald-700" : "text-amber-700"}`}>
            {result.message}
          </p>
          {result.ok && (result.site_name || result.source_title || result.thumbnail_url) ? (
            <p className="text-xs text-slate-500">
              {[result.site_name, result.source_title, result.thumbnail_url ? "thumbnail available" : null]
                .filter(Boolean)
                .join(" · ")}
            </p>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
