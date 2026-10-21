import Link from "next/link";
import { archiveProjectAction, createProjectAction, updateProjectAction } from "@/lib/actions";
import { isProjectStatus, listProjectsWithCounts } from "@/lib/projects";
import { ProjectStatus, projectStatuses } from "@/lib/types";

export const dynamic = "force-dynamic";

function formatDate(value: string) {
  return new Intl.DateTimeFormat("en", {
    year: "numeric",
    month: "short",
    day: "numeric"
  }).format(new Date(value));
}

export default async function ProjectsPage(
  props: {
    searchParams: Promise<{ status?: string }>;
  }
) {
  const searchParams = await props.searchParams;
  const status = searchParams.status && isProjectStatus(searchParams.status)
    ? searchParams.status
    : undefined;
  const projects = await listProjectsWithCounts({ status: status as ProjectStatus | undefined });
  const hasFilter = Boolean(status);
  const returnTo = `/projects${status ? `?status=${status}` : ""}`;

  return (
    <div className="grid gap-5">
      <div>
        <h1 className="text-2xl font-semibold text-slate-950">Projects</h1>
        <p className="mt-1 text-sm text-slate-600">Purpose, context, and work units for saved items.</p>
      </div>

      <form className="flex flex-wrap gap-2 rounded-lg border border-slate-200 bg-white p-3">
        <select
          name="status"
          defaultValue={status || ""}
          className="rounded-md border border-slate-300 px-3 py-2 text-sm"
        >
          <option value="">All statuses</option>
          {projectStatuses.map((projectStatus) => (
            <option key={projectStatus} value={projectStatus}>
              {projectStatus}
            </option>
          ))}
        </select>
        <button className="rounded-md bg-slate-950 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800">
          Filter
        </button>
        {hasFilter ? (
          <Link className="rounded-md px-4 py-2 text-sm text-slate-700 hover:bg-slate-100" href="/projects">
            Clear
          </Link>
        ) : null}
      </form>

      <form action={createProjectAction} className="grid gap-3 rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
        <h2 className="font-medium text-slate-950">Create project</h2>
        <div className="grid gap-3 md:grid-cols-[1fr_1fr_auto]">
          <input
            required
            name="name"
            placeholder="Project name"
            className="rounded-md border border-slate-300 px-3 py-2 text-sm"
          />
          <input
            name="description"
            placeholder="Description"
            className="rounded-md border border-slate-300 px-3 py-2 text-sm"
          />
          <select
            name="status"
            defaultValue="active"
            className="rounded-md border border-slate-300 px-3 py-2 text-sm"
          >
            {projectStatuses.map((projectStatus) => (
              <option key={projectStatus} value={projectStatus}>
                {projectStatus}
              </option>
            ))}
          </select>
        </div>
        <button className="w-fit rounded-md bg-slate-950 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800">
          Create
        </button>
      </form>

      {projects.length === 0 ? (
        <p className="rounded-lg border border-dashed border-slate-300 bg-white p-6 text-sm text-slate-600">
          No projects match this view.
        </p>
      ) : (
        <div className="grid gap-3">
          {projects.map((project) => (
            <section key={project.id} className="grid gap-3 rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <Link href={`/projects/${project.id}`} className="font-medium text-slate-950 hover:underline">
                    {project.name}
                  </Link>
                  <p className="mt-1 text-sm text-slate-600">{project.description || "No description."}</p>
                </div>
                <div className="flex flex-wrap gap-2 text-xs text-slate-600">
                  <span className="rounded-full bg-slate-100 px-2 py-1">{project.status}</span>
                  <span className="rounded-full bg-slate-100 px-2 py-1">{project.item_count} items</span>
                  <span className="rounded-full bg-slate-100 px-2 py-1">Updated {formatDate(project.updated_at)}</span>
                </div>
              </div>

              <details className="rounded-md border border-slate-200 p-3">
                <summary className="cursor-pointer text-sm font-medium text-slate-700">Edit</summary>
                <form action={updateProjectAction} className="mt-3 grid gap-3">
                  <input type="hidden" name="id" value={project.id} />
                  <input type="hidden" name="return_to" value={returnTo} />
                  <input
                    required
                    name="name"
                    defaultValue={project.name}
                    className="rounded-md border border-slate-300 px-3 py-2 text-sm"
                  />
                  <textarea
                    name="description"
                    defaultValue={project.description || ""}
                    rows={2}
                    className="rounded-md border border-slate-300 px-3 py-2 text-sm"
                  />
                  <select
                    name="status"
                    defaultValue={project.status}
                    className="rounded-md border border-slate-300 px-3 py-2 text-sm"
                  >
                    {projectStatuses.map((projectStatus) => (
                      <option key={projectStatus} value={projectStatus}>
                        {projectStatus}
                      </option>
                    ))}
                  </select>
                  <button className="w-fit rounded-md border border-slate-300 px-4 py-2 text-sm hover:bg-slate-50">
                    Save changes
                  </button>
                </form>
              </details>

              {project.status !== "archived" ? (
                <form action={archiveProjectAction}>
                  <input type="hidden" name="id" value={project.id} />
                  <input type="hidden" name="return_to" value={returnTo} />
                  <button className="rounded-md border border-red-200 px-3 py-1.5 text-sm text-red-700 hover:bg-red-50">
                    Archive
                  </button>
                </form>
              ) : null}
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
