import { PendingReviewForm } from "@/components/PendingReviewForm";
import { ProjectMultiSelect } from "@/components/ProjectMultiSelect";
import { TagInput } from "@/components/TagInput";
import { getFirstPendingItem, getTags } from "@/lib/items";
import { listProjects } from "@/lib/projects";
import { itemStatuses } from "@/lib/types";

export const dynamic = "force-dynamic";

function formatDate(value: string) {
  return new Intl.DateTimeFormat("en", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit"
  }).format(new Date(value));
}

function getDomain(value: string) {
  try {
    return new URL(value).hostname.replace(/^www\./, "");
  } catch {
    return value;
  }
}

export default async function PendingPage() {
  const [item, activeProjects, pausedProjects, tags] = await Promise.all([
    getFirstPendingItem(),
    listProjects({ status: "active" }),
    listProjects({ status: "paused" }),
    getTags()
  ]);

  if (!item) {
    return (
      <div className="mx-auto grid max-w-3xl gap-5">
        <div>
          <h1 className="text-2xl font-semibold text-slate-950">Pending review</h1>
          <p className="mt-1 text-sm text-slate-600">Process saved items one at a time.</p>
        </div>
        <p className="rounded-lg border border-dashed border-slate-300 bg-white p-6 text-sm text-slate-600">
          No pending items.
        </p>
      </div>
    );
  }

  const currentTags = item.tags?.map((tag) => tag.name) || [];
  const tagCandidates = tags.map((tag) => tag.name);
  const projectOptions = [...activeProjects, ...pausedProjects];

  return (
    <div className="mx-auto grid max-w-3xl gap-5">
      <div>
        <h1 className="text-2xl font-semibold text-slate-950">Pending review</h1>
        <p className="mt-1 text-sm text-slate-600">Oldest pending item first.</p>
      </div>

      <PendingReviewForm itemId={item.id}>
        <input type="hidden" name="id" value={item.id} />
        <div className="grid gap-2">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="min-w-0">
              <h2 className="text-lg font-semibold text-slate-950">{item.title}</h2>
              <a
                href={item.url}
                target="_blank"
                rel="noreferrer"
                className="mt-1 block break-all text-sm text-blue-700 hover:underline"
              >
                {getDomain(item.url)}
              </a>
            </div>
            <span className="rounded-full bg-slate-100 px-2 py-1 text-xs text-slate-600">{item.type}</span>
          </div>
          {item.quote_text ? (
            <blockquote className="line-clamp-3 border-l-2 border-slate-300 pl-3 text-sm text-slate-700">
              {item.quote_text}
            </blockquote>
          ) : null}
        </div>

        <TagInput
          label="Tags"
          defaultTags={currentTags}
          candidates={tagCandidates}
          placeholder="research, product, writing"
        />

        <div className="grid gap-1 text-sm font-medium text-slate-700">
          <p>Projects</p>
          <ProjectMultiSelect
            key={item.id}
            projects={projectOptions}
            selectedProjects={item.projects || []}
          />
        </div>

        <div className="flex flex-wrap gap-2">
          <a
            href={item.url}
            target="_blank"
            rel="noreferrer"
            className="rounded-md border border-slate-300 px-4 py-2 text-sm hover:bg-slate-50"
          >
            Open original
          </a>
          <button
            name="intent"
            value="organized"
            className="rounded-md bg-slate-950 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
          >
            Mark organized
          </button>
          <button
            name="intent"
            value="discarded"
            className="rounded-md border border-red-200 px-4 py-2 text-sm text-red-700 hover:bg-red-50"
          >
            Discard
          </button>
        </div>

        <details className="rounded-md border border-slate-200 p-3">
          <summary className="cursor-pointer text-sm font-medium text-slate-700">Details</summary>
          <div className="mt-4 grid gap-4">
            <label className="grid gap-1 text-sm font-medium text-slate-700">
              Title
              <input
                required
                name="title"
                defaultValue={item.title || ""}
                className="rounded-md border border-slate-300 px-3 py-2 font-normal"
              />
            </label>
            <label className="grid gap-1 text-sm font-medium text-slate-700">
              Note
              <textarea
                name="note"
                defaultValue={item.note || ""}
                rows={4}
                className="rounded-md border border-slate-300 px-3 py-2 font-normal"
              />
            </label>
            <label className="grid gap-1 text-sm font-medium text-slate-700">
              Full quote
              <textarea
                name="quote_text"
                defaultValue={item.quote_text || ""}
                rows={4}
                className="rounded-md border border-slate-300 px-3 py-2 font-normal"
              />
            </label>
            <dl className="grid gap-3 text-sm sm:grid-cols-2">
              <div>
                <dt className="font-medium text-slate-700">Status</dt>
                <dd className="mt-1 text-slate-600">{item.status}</dd>
              </div>
              <div>
                <dt className="font-medium text-slate-700">Type</dt>
                <dd className="mt-1 text-slate-600">{item.type}</dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="font-medium text-slate-700">Raw URL</dt>
                <dd className="mt-1 break-all text-slate-600">{item.url}</dd>
              </div>
              <div>
                <dt className="font-medium text-slate-700">Created</dt>
                <dd className="mt-1 text-slate-600">{formatDate(item.created_at)}</dd>
              </div>
              <div>
                <dt className="font-medium text-slate-700">Updated</dt>
                <dd className="mt-1 text-slate-600">{formatDate(item.updated_at)}</dd>
              </div>
            </dl>
            <label className="grid gap-1 text-sm font-medium text-slate-700">
              Status
              <select
                disabled
                defaultValue={item.status}
                className="rounded-md border border-slate-300 px-3 py-2 font-normal"
              >
                {itemStatuses.map((status) => (
                  <option key={status} value={status}>
                    {status}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </details>
      </PendingReviewForm>
      {/* TODO: Add Skip after there is a persisted queue cursor or explicit snooze/reorder model. */}
    </div>
  );
}
