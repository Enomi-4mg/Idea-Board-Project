"use client";

import { useMemo, useState } from "react";
import { Plus, X } from "lucide-react";
import { Project } from "@/lib/types";

type SelectedProject = Pick<Project, "id" | "name" | "status"> & {
  isNew?: boolean;
};

function normalizeName(value: string) {
  return value.trim().toLowerCase();
}

export function ProjectMultiSelect({
  projects,
  selectedProjects = []
}: {
  projects: Project[];
  selectedProjects?: Project[];
}) {
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<SelectedProject[]>(selectedProjects);
  const [isOpen, setIsOpen] = useState(false);

  const selectedKeys = useMemo(
    () => new Set(selected.map((project) => project.id)),
    [selected]
  );
  const selectedNames = useMemo(
    () => new Set(selected.map((project) => normalizeName(project.name))),
    [selected]
  );
  const normalizedQuery = normalizeName(query);
  const exactMatch = projects.some((project) => normalizeName(project.name) === normalizedQuery);
  const canCreate = Boolean(normalizedQuery) && !exactMatch && !selectedNames.has(normalizedQuery);
  const suggestions = projects
    .filter((project) => !selectedKeys.has(project.id))
    .filter((project) => normalizeName(project.name).includes(normalizedQuery))
    .slice(0, 8);

  function addProject(project: SelectedProject) {
    setSelected((current) => {
      if (current.some((selectedProject) => selectedProject.id === project.id)) return current;
      return [...current, project];
    });
    setQuery("");
    setIsOpen(false);
  }

  function addTypedProject() {
    const name = query.trim();
    if (!name || selectedNames.has(normalizeName(name))) return;

    const existing = projects.find((project) => normalizeName(project.name) === normalizeName(name));
    if (existing) {
      addProject(existing);
      return;
    }

    addProject({
      id: `new:${name}`,
      name,
      status: "active",
      isNew: true
    });
  }

  function removeProject(projectId: string) {
    setSelected((current) => current.filter((project) => project.id !== projectId));
  }

  return (
    <div className="grid gap-2">
      <div className="flex min-h-11 flex-wrap items-center gap-2 rounded-md border border-slate-300 bg-white px-2 py-2">
        {selected.map((project) => (
          <span
            key={project.id}
            className="inline-flex max-w-full items-center gap-1 rounded-full bg-slate-100 px-2 py-1 text-xs text-slate-700"
          >
            <span className="truncate">{project.name}</span>
            {project.isNew ? <span className="text-slate-400">new</span> : null}
            <button
              type="button"
              onClick={() => removeProject(project.id)}
              className="rounded-full p-0.5 text-slate-500 hover:bg-slate-200 hover:text-slate-900"
              aria-label={`Remove ${project.name}`}
            >
              <X className="h-3 w-3" />
            </button>
            {project.isNew ? (
              <input type="hidden" name="project_names" value={project.name} />
            ) : (
              <input type="hidden" name="project_ids" value={project.id} />
            )}
          </span>
        ))}
        <input
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setIsOpen(true);
          }}
          onFocus={() => setIsOpen(true)}
          onBlur={() => {
            window.setTimeout(() => setIsOpen(false), 120);
          }}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              const firstSuggestion = suggestions[0];
              if (firstSuggestion && !canCreate) {
                addProject(firstSuggestion);
              } else {
                addTypedProject();
              }
            }

            if (event.key === "Backspace" && !query) {
              setSelected((current) => current.slice(0, -1));
            }
          }}
          placeholder={selected.length ? "Add project" : "Add projects"}
          className="min-w-40 flex-1 border-0 px-1 py-0 text-sm outline-none"
        />
      </div>

      {isOpen && (suggestions.length > 0 || canCreate) ? (
        <div className="overflow-hidden rounded-md border border-slate-200 bg-white text-sm shadow-sm">
          {suggestions.map((project) => (
            <button
              key={project.id}
              type="button"
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => addProject(project)}
              className="flex w-full items-center justify-between px-3 py-2 text-left hover:bg-slate-50"
            >
              <span>{project.name}</span>
              <span className="text-xs text-slate-400">{project.status}</span>
            </button>
          ))}
          {canCreate ? (
            <button
              type="button"
              onMouseDown={(event) => event.preventDefault()}
              onClick={addTypedProject}
              className="flex w-full items-center gap-2 border-t border-slate-100 px-3 py-2 text-left hover:bg-slate-50"
            >
              <Plus className="h-4 w-4" />
              Create &quot;{query.trim()}&quot;
            </button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}
