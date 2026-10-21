import Link from "next/link";
import { notFound } from "next/navigation";
import { MetadataFetchButton } from "@/components/MetadataFetchButton";
import { OrganizeItemForm } from "@/components/OrganizeItemForm";
import { ProjectMultiSelect } from "@/components/ProjectMultiSelect";
import { TagInput } from "@/components/TagInput";
import { getItemDetail, getNextInboxItem, getTags } from "@/lib/items";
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

export default async function OrganizeItemPage(
  props: {
    params: Promise<{ id: string }>;
  }
) {
  const params = await props.params;
  let item;

  try {
    item = await getItemDetail(params.id);
  } catch {
    notFound();
  }

  const [nextItem, activeProjects, pausedProjects, tags] = await Promise.all([
    getNextInboxItem(item.id),
    listProjects({ status: "active" }),
    listProjects({ status: "paused" }),
    getTags()
  ]);
  const currentTags = item.tags?.map((tag) => tag.name) || [];
  const tagCandidates = tags.map((tag) => tag.name);
  const projectOptions = [...activeProjects, ...pausedProjects];

  return (
    <div className="mx-auto grid max-w-3xl gap-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-slate-950">Organize item</h1>
          <p className="mt-1 break-all text-sm text-blue-700">
            <a href={item.url} target="_blank" rel="noreferrer">
              {item.url}
            </a>
          </p>
        </div>
        <Link
          href="/pool"
          className="rounded-md border border-slate-300 px-3 py-1.5 text-sm hover:bg-slate-50"
        >
          Back to pool
        </Link>
      </div>

      <section className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
        <dl className="grid gap-3 text-sm sm:grid-cols-3">
          <div>
            <dt className="font-medium text-slate-700">Type</dt>
            <dd className="mt-1 text-slate-600">{item.type}</dd>
          </div>
          <div>
            <dt className="font-medium text-slate-700">Status</dt>
            <dd className="mt-1 text-slate-600">{item.status}</dd>
          </div>
          <div>
            <dt className="font-medium text-slate-700">Created</dt>
            <dd className="mt-1 text-slate-600">{formatDate(item.created_at)}</dd>
          </div>
        </dl>
        {item.quote_text ? (
          <blockquote className="mt-4 border-l-2 border-slate-300 pl-3 text-sm text-slate-700">
            {item.quote_text}
          </blockquote>
        ) : null}
        <div className="mt-4 grid gap-3 border-t border-slate-100 pt-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-sm font-medium text-slate-700">Source metadata</h2>
              <p className="mt-1 text-sm text-slate-500">Fetch OGP metadata or a YouTube thumbnail manually.</p>
            </div>
            <MetadataFetchButton itemId={item.id} />
          </div>
          {item.thumbnail_url || item.source_title || item.source_description || item.site_name || item.metadata_error ? (
            <div className="flex gap-3 rounded-md border border-slate-200 bg-slate-50 p-3 text-sm">
              {item.thumbnail_url ? (
                <div
                  className="h-16 w-24 shrink-0 rounded-md border border-slate-200 bg-white bg-cover bg-center"
                  style={{ backgroundImage: `url(${item.thumbnail_url})` }}
                  aria-hidden="true"
                />
              ) : null}
              <div className="min-w-0">
                {item.site_name ? <p className="text-xs font-medium text-slate-500">{item.site_name}</p> : null}
                {item.source_title ? (
                  <p className="mt-1 truncate font-medium text-slate-800">{item.source_title}</p>
                ) : null}
                {item.source_description ? (
                  <p className="mt-1 line-clamp-2 text-slate-600">{item.source_description}</p>
                ) : null}
                {item.metadata_error ? (
                  <p className="mt-1 text-amber-700">Last fetch failed: {item.metadata_error}</p>
                ) : null}
              </div>
            </div>
          ) : null}
        </div>
      </section>

      <OrganizeItemForm>
        <input type="hidden" name="id" value={item.id} />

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

        <div className="grid gap-1">
          <TagInput
            label="Tags"
            defaultTags={currentTags}
            candidates={tagCandidates}
            placeholder="research, product, writing"
          />
          <span className="text-xs font-normal text-slate-500">
            Press Enter, comma, or Tab to add a tag.
          </span>
        </div>

        <div className="grid gap-1 text-sm font-medium text-slate-700">
          <p>Projects</p>
          <ProjectMultiSelect
            key={item.id}
            projects={projectOptions}
            selectedProjects={item.projects || []}
          />
          <span className="text-xs font-normal text-slate-500">
            Projects describe purpose, context, or work unit.
          </span>
        </div>

        <label className="grid gap-1 text-sm font-medium text-slate-700">
          Quote
          <textarea
            name="quote_text"
            defaultValue={item.quote_text || ""}
            rows={3}
            className="rounded-md border border-slate-300 px-3 py-2 font-normal"
          />
        </label>

        <label className="grid gap-1 text-sm font-medium text-slate-700">
          Status
          <select
            name="status"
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

        <div className="flex flex-wrap gap-2">
          <button
            name="intent"
            value="organized"
            className="rounded-md bg-slate-950 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
          >
            Save as organized
          </button>
          <button
            name="intent"
            value="pending"
            className="rounded-md border border-slate-300 px-4 py-2 text-sm hover:bg-slate-50"
          >
            Save as pending
          </button>
          <button
            name="intent"
            value="inbox"
            className="rounded-md border border-slate-300 px-4 py-2 text-sm hover:bg-slate-50"
          >
            Return to inbox
          </button>
          <button
            name="intent"
            value="discarded"
            className="rounded-md border border-red-200 px-4 py-2 text-sm text-red-700 hover:bg-red-50"
          >
            Discard
          </button>
          {nextItem ? (
            <button
              name="intent"
              value="next"
              className="rounded-md border border-slate-300 px-4 py-2 text-sm hover:bg-slate-50"
            >
              Save and go next
            </button>
          ) : null}
        </div>
      </OrganizeItemForm>
    </div>
  );
}
