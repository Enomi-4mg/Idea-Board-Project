import Link from "next/link";
import { notFound } from "next/navigation";
import { ItemList } from "@/components/ItemList";
import { Pagination } from "@/components/Pagination";
import { updateProjectAction } from "@/lib/actions";
import { getItemsForProject, getProject } from "@/lib/projects";
import { isItemStatus } from "@/lib/items";
import { ItemStatus, itemStatuses, projectStatuses } from "@/lib/types";

export const dynamic = "force-dynamic";
const DEFAULT_PAGE_LIMIT = 50;

function formatDate(value: string) {
  return new Intl.DateTimeFormat("en", {
    year: "numeric",
    month: "short",
    day: "numeric"
  }).format(new Date(value));
}

export default async function ProjectDetailPage(
  props: {
    params: Promise<{ project: string }>;
    searchParams: Promise<{ status?: string; page?: string }>;
  }
) {
  const searchParams = await props.searchParams;
  const params = await props.params;
  let project;

  try {
    project = await getProject(params.project);
  } catch {
    notFound();
  }

  const status = searchParams.status && isItemStatus(searchParams.status)
    ? searchParams.status
    : undefined;
  const itemsPage = await getItemsForProject(project.id, {
    status: status as ItemStatus | undefined,
    page: Number(searchParams.page || "1"),
    limit: DEFAULT_PAGE_LIMIT
  });
  const hasFilter = Boolean(status);
  const returnParams = new URLSearchParams();
  if (status) returnParams.set("status", status);
  if (itemsPage.page > 1) returnParams.set("page", String(itemsPage.page));
  const returnTo = `/projects/${project.id}${returnParams.toString() ? `?${returnParams.toString()}` : ""}`;

  return (
    <div className="grid gap-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-slate-950">{project.name}</h1>
          <p className="mt-1 text-sm text-slate-600">{project.description || "No description."}</p>
        </div>
        <Link
          href="/projects"
          className="rounded-md border border-slate-300 px-3 py-1.5 text-sm hover:bg-slate-50"
        >
          All projects
        </Link>
      </div>

      <section className="grid gap-3 rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
        <div className="flex flex-wrap gap-2 text-xs text-slate-600">
          <span className="rounded-full bg-slate-100 px-2 py-1">{project.status}</span>
          <span className="rounded-full bg-slate-100 px-2 py-1">Updated {formatDate(project.updated_at)}</span>
        </div>
        <form action={updateProjectAction} className="grid gap-3">
          <input type="hidden" name="id" value={project.id} />
          <input type="hidden" name="return_to" value={returnTo} />
          <input type="hidden" name="name" value={project.name} />
          <label className="grid gap-1 text-sm font-medium text-slate-700">
            Description
            <textarea
              name="description"
              defaultValue={project.description || ""}
              rows={3}
              className="rounded-md border border-slate-300 px-3 py-2 font-normal"
            />
          </label>
          <label className="grid gap-1 text-sm font-medium text-slate-700">
            Status
            <select
              name="status"
              defaultValue={project.status}
              className="rounded-md border border-slate-300 px-3 py-2 font-normal"
            >
              {projectStatuses.map((projectStatus) => (
                <option key={projectStatus} value={projectStatus}>
                  {projectStatus}
                </option>
              ))}
            </select>
          </label>
          <button className="w-fit rounded-md bg-slate-950 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800">
            Save project
          </button>
        </form>
      </section>

      <form className="flex flex-wrap gap-2 rounded-lg border border-slate-200 bg-white p-3">
        <select
          name="status"
          defaultValue={status || ""}
          className="rounded-md border border-slate-300 px-3 py-2 text-sm"
        >
          <option value="">All item statuses</option>
          {itemStatuses.map((itemStatus) => (
            <option key={itemStatus} value={itemStatus}>
              {itemStatus}
            </option>
          ))}
        </select>
        <button className="rounded-md bg-slate-950 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800">
          Filter
        </button>
        {hasFilter ? (
          <Link className="rounded-md px-4 py-2 text-sm text-slate-700 hover:bg-slate-100" href={`/projects/${project.id}`}>
            Clear
          </Link>
        ) : null}
      </form>

      <div className="flex flex-wrap gap-2 text-sm">
        <Link href={`/projects/${project.id}?status=pending`} className="rounded-md border border-slate-300 px-3 py-1.5 hover:bg-slate-50">
          Pending
        </Link>
        <Link href={`/projects/${project.id}?status=organized`} className="rounded-md border border-slate-300 px-3 py-1.5 hover:bg-slate-50">
          Organized
        </Link>
      </div>

      <ItemList
        items={itemsPage.items}
        emptyMessage={hasFilter ? "No linked items match this status." : "No items linked to this project yet."}
        returnTo={returnTo}
      />
      <Pagination
        page={itemsPage.page}
        hasNextPage={itemsPage.hasNextPage}
        basePath={`/projects/${project.id}`}
        searchParams={{ status }}
      />
    </div>
  );
}
