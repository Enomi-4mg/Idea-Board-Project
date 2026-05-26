import Link from "next/link";
import { Bookmark, ExternalLink, FileText, Globe, MessageSquare, Play } from "lucide-react";
import { markItemStatusAction } from "@/lib/actions";
import { Item, ItemStatus, ItemType } from "@/lib/types";

function formatDate(value: string) {
  return new Intl.DateTimeFormat("en", {
    year: "numeric",
    month: "short",
    day: "numeric"
  }).format(new Date(value));
}

function formatType(type: ItemType) {
  const labels: Record<ItemType, string> = {
    x_post: "X post",
    web_article: "Web article",
    youtube_video: "YouTube",
    unknown: "Other"
  };

  return labels[type];
}

function formatStatus(status: ItemStatus) {
  const labels: Record<ItemStatus, string> = {
    inbox: "Inbox",
    pending: "Pending",
    organized: "Organized",
    discarded: "Discarded"
  };

  return labels[status];
}

function statusClassName(status: ItemStatus) {
  if (status === "organized") return "bg-emerald-50 text-emerald-800";
  if (status === "pending") return "bg-amber-50 text-amber-800";
  if (status === "discarded") return "bg-red-50 text-red-700";
  return "bg-slate-100 text-slate-700";
}

function TypeIcon({ type }: { type: ItemType }) {
  const className = "h-5 w-5";

  if (type === "youtube_video") return <Play className={className} aria-hidden="true" />;
  if (type === "web_article") return <Globe className={className} aria-hidden="true" />;
  if (type === "x_post") return <MessageSquare className={className} aria-hidden="true" />;
  return <Bookmark className={className} aria-hidden="true" />;
}

function PreviewBlock({ label, children }: { label: string; children: string }) {
  return (
    <div className="rounded-md border-l-2 border-slate-200 bg-slate-50 px-3 py-2">
      <p className="text-xs font-medium uppercase tracking-wide text-slate-500">{label}</p>
      <p className="mt-1 line-clamp-2 text-sm leading-6 text-slate-700">{children}</p>
    </div>
  );
}

export function ItemList({
  items,
  emptyMessage = "No items match this view.",
  returnTo = "/items"
}: {
  items: Item[];
  emptyMessage?: string;
  returnTo?: string;
}) {
  if (items.length === 0) {
    return (
      <div className="rounded-lg border border-dashed border-slate-300 bg-white p-6">
        <p className="text-sm font-medium text-slate-700">{emptyMessage}</p>
        <p className="mt-1 text-sm text-slate-500">Saved items will appear here when this view has matches.</p>
      </div>
    );
  }

  return (
    <div>
      <ul className="grid gap-3">
        {items.map((item) => (
          <li
            key={item.id}
            className="grid gap-4 rounded-lg border border-slate-200 bg-white p-4 shadow-sm"
          >
            <div className="flex gap-3">
              <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-500">
                {item.thumbnail_url ? (
                  <div
                    className="h-full w-full rounded-lg bg-cover bg-center"
                    style={{ backgroundImage: `url(${item.thumbnail_url})` }}
                    aria-hidden="true"
                  />
                ) : (
                  <TypeIcon type={item.type} />
                )}
              </div>

              <div className="grid min-w-0 flex-1 gap-3">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0 flex-1">
                    <h2 className="text-base font-semibold leading-6 text-slate-950">
                      {item.title || "Untitled item"}
                    </h2>
                    <a
                      href={item.url}
                      target="_blank"
                      rel="noreferrer"
                      title={item.url}
                      className="mt-1 block max-w-full truncate text-sm text-blue-700 hover:underline"
                    >
                      {item.url}
                    </a>
                    {item.site_name || (item.source_title && item.source_title !== item.title) ? (
                      <p className="mt-1 truncate text-xs text-slate-500">
                        {[item.site_name, item.source_title && item.source_title !== item.title ? item.source_title : null]
                          .filter(Boolean)
                          .join(" · ")}
                      </p>
                    ) : null}
                  </div>

                  <div className="flex flex-wrap gap-2 text-sm">
                    <a
                      href={item.url}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 rounded-md border border-slate-300 px-3 py-1.5 text-slate-700 hover:bg-slate-50"
                    >
                      <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                      Open
                    </a>
                    <Link
                      href={`/organize/${item.id}`}
                      className="inline-flex items-center gap-1 rounded-md border border-slate-300 px-3 py-1.5 text-slate-700 hover:bg-slate-50"
                    >
                      <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                      Organize
                    </Link>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="rounded-full bg-slate-100 px-2 py-1 font-medium text-slate-700">
                    {formatType(item.type)}
                  </span>
                  <span className={`rounded-full px-2 py-1 font-medium ${statusClassName(item.status)}`}>
                    {formatStatus(item.status)}
                  </span>
                  <span className="text-slate-500">Saved {formatDate(item.created_at)}</span>
                </div>

                {item.quote_text || item.note ? (
                  <div className="grid gap-2">
                    {item.quote_text ? <PreviewBlock label="Quote">{item.quote_text}</PreviewBlock> : null}
                    {item.note ? <PreviewBlock label="Note">{item.note}</PreviewBlock> : null}
                  </div>
                ) : null}

                {item.tags?.length || item.projects?.length ? (
                  <div className="flex flex-wrap gap-2 text-xs">
                    {item.tags?.map((tag) => (
                      <Link
                        key={tag.id}
                        href={`/tags/${encodeURIComponent(tag.name)}`}
                        className="rounded-full bg-emerald-50 px-2 py-1 text-emerald-800 hover:bg-emerald-100"
                      >
                        #{tag.name}
                      </Link>
                    ))}
                    {item.projects?.map((project) => (
                      <Link
                        key={project.id}
                        href={`/projects/${project.id}`}
                        className="rounded-full bg-blue-50 px-2 py-1 text-blue-800 hover:bg-blue-100"
                      >
                        {project.name}
                      </Link>
                    ))}
                  </div>
                ) : null}
              </div>
            </div>

            <form action={markItemStatusAction} className="flex flex-wrap gap-2 border-t border-slate-100 pt-3">
              <input type="hidden" name="id" value={item.id} />
              <input type="hidden" name="return_to" value={returnTo} />
              {item.status !== "organized" ? (
                <button
                  name="status"
                  value="organized"
                  className="rounded-md border border-slate-300 px-3 py-1.5 text-sm text-slate-700 hover:bg-slate-50"
                >
                  Mark organized
                </button>
              ) : null}
              {item.status !== "pending" ? (
                <button
                  name="status"
                  value="pending"
                  className="rounded-md border border-slate-300 px-3 py-1.5 text-sm text-slate-700 hover:bg-slate-50"
                >
                  Mark pending
                </button>
              ) : null}
              {item.status !== "inbox" ? (
                <button
                  name="status"
                  value="inbox"
                  className="rounded-md border border-slate-300 px-3 py-1.5 text-sm text-slate-700 hover:bg-slate-50"
                >
                  Return to inbox
                </button>
              ) : null}
              {item.status !== "discarded" ? (
                <button
                  name="status"
                  value="discarded"
                  className="rounded-md border border-slate-300 px-3 py-1.5 text-sm text-red-700 hover:bg-red-50"
                >
                  Mark discarded
                </button>
              ) : null}
            </form>
          </li>
        ))}
      </ul>
    </div>
  );
}
