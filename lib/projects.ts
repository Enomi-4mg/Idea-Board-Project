import { getSupabaseServerClient, requireUser } from "@/lib/supabase";
import { Item, ItemStatus, Project, ProjectStatus, projectStatuses } from "@/lib/types";

const DEFAULT_PROJECT_ITEM_LIMIT = 50;
const MAX_PROJECT_ITEM_LIMIT = 100;
const PROJECT_ITEM_LIST_SELECT = "items!inner(id,user_id,url,title,type,status,quote_text,source_title,site_name,thumbnail_url,created_at,updated_at,tags:item_tags(tags(*)))";

type ProjectJoinRow = {
  projects: Project | null;
};

type ItemJoinRow = {
  items: RawItemRow | null;
};

type RawItemRow = Omit<Item, "tags" | "projects" | "note"> & {
  note?: string | null;
  source_title?: string | null;
  source_description?: string | null;
  site_name?: string | null;
  thumbnail_url?: string | null;
  metadata_fetched_at?: string | null;
  metadata_error?: string | null;
  tags?: { tags: NonNullable<Item["tags"]>[number] | null }[];
  projects?: { projects: NonNullable<Item["projects"]>[number] | null }[];
};

export type ProjectWithCount = Project & {
  item_count: number;
};

export type ProjectItemListPage = {
  items: Item[];
  page: number;
  limit: number;
  total: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
};

type ProjectInput = {
  name: string;
  description?: string;
  status?: ProjectStatus;
};

function normalizeProjectIds(projectIds?: string[]) {
  return Array.from(
    new Set(
      (projectIds || [])
        .map((projectId) => projectId.trim())
        .filter(Boolean)
    )
  );
}

function normalizeProjectNames(projectNames?: string[]) {
  const seen = new Set<string>();
  const names: string[] = [];

  for (const projectName of projectNames || []) {
    const name = projectName.trim();
    const key = name.toLowerCase();

    if (!name || seen.has(key)) continue;

    seen.add(key);
    names.push(name);
  }

  return names;
}

function normalizeListLimit(limit?: number) {
  if (!limit || !Number.isFinite(limit)) return DEFAULT_PROJECT_ITEM_LIMIT;
  return Math.min(Math.max(Math.trunc(limit), 1), MAX_PROJECT_ITEM_LIMIT);
}

function normalizePage(page?: number) {
  if (!page || !Number.isFinite(page)) return 1;
  return Math.max(Math.trunc(page), 1);
}

function normalizeItem(row: RawItemRow): Item {
  return {
    ...row,
    note: row.note ?? null,
    source_title: row.source_title ?? null,
    source_description: row.source_description ?? null,
    site_name: row.site_name ?? null,
    thumbnail_url: row.thumbnail_url ?? null,
    metadata_fetched_at: row.metadata_fetched_at ?? null,
    metadata_error: row.metadata_error ?? null,
    tags: (row.tags || []).map((join) => join.tags).filter(Boolean) as Item["tags"],
    projects: (row.projects || []).map((join) => join.projects).filter(Boolean) as Item["projects"]
  };
}

export function isProjectStatus(value: string): value is ProjectStatus {
  return projectStatuses.includes(value as ProjectStatus);
}

export function validateProjectName(value: string) {
  const name = value.trim();

  if (!name) {
    throw new Error("Project name is required.");
  }

  return name;
}

export function validateProjectStatus(value: ProjectStatus) {
  if (!isProjectStatus(value)) {
    throw new Error("Invalid project status.");
  }

  return value;
}

async function assertOwnedItem(itemId: string, userId: string) {
  const supabase = await getSupabaseServerClient();
  const { data, error } = await supabase
    .from("items")
    .select("id")
    .eq("id", itemId)
    .eq("user_id", userId)
    .single();

  if (error || !data) {
    throw error || new Error("Item not found.");
  }
}

async function assertOwnedProjects(projectIds: string[], userId: string) {
  if (projectIds.length === 0) return;

  const supabase = await getSupabaseServerClient();
  const { data, error } = await supabase
    .from("projects")
    .select("id")
    .eq("user_id", userId)
    .in("id", projectIds);

  if (error) throw error;

  const ownedProjectIds = new Set((data || []).map((project) => project.id));
  const missingProject = projectIds.find((projectId) => !ownedProjectIds.has(projectId));

  if (missingProject) {
    throw new Error("Project not found.");
  }
}

export async function createProject(input: ProjectInput) {
  const supabase = await getSupabaseServerClient();
  const user = await requireUser();
  const status = input.status || "active";

  validateProjectStatus(status);

  const { data, error } = await supabase
    .from("projects")
    .insert({
      user_id: user.id,
      name: validateProjectName(input.name),
      description: input.description?.trim() || null,
      status
    })
    .select("*")
    .single();

  if (error) throw error;
  return data as Project;
}

export async function updateProject(input: {
  id: string;
  name?: string;
  description?: string;
  status?: ProjectStatus;
}) {
  const supabase = await getSupabaseServerClient();
  const user = await requireUser();
  const updates: Partial<Pick<Project, "name" | "description" | "status">> = {};

  if (input.name !== undefined) updates.name = validateProjectName(input.name);
  if (input.description !== undefined) updates.description = input.description.trim() || null;
  if (input.status !== undefined) updates.status = validateProjectStatus(input.status);

  if (Object.keys(updates).length === 0) {
    const { data, error } = await supabase
      .from("projects")
      .select("*")
      .eq("id", input.id)
      .eq("user_id", user.id)
      .single();

    if (error) throw error;
    return data as Project;
  }

  const { data, error } = await supabase
    .from("projects")
    .update(updates)
    .eq("id", input.id)
    .eq("user_id", user.id)
    .select("*")
    .single();

  if (error) throw error;
  return data as Project;
}

export async function archiveProject(id: string) {
  return updateProject({ id, status: "archived" });
}

export async function listProjects(options: { status?: ProjectStatus } = {}) {
  const supabase = await getSupabaseServerClient();
  const user = await requireUser();
  let query = supabase
    .from("projects")
    .select("*")
    .eq("user_id", user.id)
    .order("name");

  if (options.status) {
    validateProjectStatus(options.status);
    query = query.eq("status", options.status);
  }

  const { data, error } = await query;

  if (error) throw error;
  return (data || []) as Project[];
}

export async function listProjectsWithCounts(options: { status?: ProjectStatus } = {}) {
  const supabase = await getSupabaseServerClient();
  const user = await requireUser();
  const [projectsResult, joinsResult] = await Promise.all([
    listProjects(options),
    supabase.from("item_projects").select("project_id").eq("user_id", user.id)
  ]);

  if (joinsResult.error) throw joinsResult.error;

  const counts = new Map<string, number>();
  for (const join of joinsResult.data || []) {
    counts.set(join.project_id, (counts.get(join.project_id) || 0) + 1);
  }

  return projectsResult.map((project) => ({
    ...project,
    item_count: counts.get(project.id) || 0
  }));
}

export async function getProject(id: string) {
  const supabase = await getSupabaseServerClient();
  const user = await requireUser();
  const { data, error } = await supabase
    .from("projects")
    .select("*")
    .eq("id", id)
    .eq("user_id", user.id)
    .single();

  if (error) throw error;
  return data as Project;
}

export async function listItemsForProject(projectId: string, options: {
  status?: ItemStatus;
  page?: number;
  limit?: number;
} = {}) {
  const supabase = await getSupabaseServerClient();
  const user = await requireUser();
  const page = normalizePage(options.page);
  const limit = normalizeListLimit(options.limit);
  const from = (page - 1) * limit;
  const to = from + limit - 1;

  await assertOwnedProjects([projectId], user.id);

  let query = supabase
    .from("item_projects")
    .select(PROJECT_ITEM_LIST_SELECT, { count: "exact" })
    .eq("user_id", user.id)
    .eq("project_id", projectId)
    .order("created_at", { ascending: false })
    .range(from, to);

  if (options.status) {
    query = query.eq("items.status", options.status);
  }

  const { data, error, count } = await query;

  if (error) throw error;

  const items = ((data || []) as unknown as ItemJoinRow[])
    .map((join) => join.items)
    .filter(Boolean)
    .map((item) => normalizeItem(item as RawItemRow));

  const total = count || 0;

  return {
    items,
    page,
    limit,
    total,
    hasNextPage: page * limit < total,
    hasPreviousPage: page > 1
  };
}

export async function getItemsForProject(projectId: string, options: Parameters<typeof listItemsForProject>[1] = {}) {
  return listItemsForProject(projectId, options);
}

export async function getOrCreateProjectsByName(projectNames: string[]) {
  const supabase = await getSupabaseServerClient();
  const user = await requireUser();
  const names = normalizeProjectNames(projectNames);

  if (names.length === 0) return [];

  const { data: existingProjects, error: existingError } = await supabase
    .from("projects")
    .select("*")
    .eq("user_id", user.id)
    .in("name", names);

  if (existingError) throw existingError;

  const existingNames = new Set((existingProjects || []).map((project) => project.name.toLowerCase()));
  const missingProjects = names
    .filter((name) => !existingNames.has(name.toLowerCase()))
    .map((name) => ({
      user_id: user.id,
      name,
      status: "active"
    }));

  if (missingProjects.length > 0) {
    const { error: insertError } = await supabase.from("projects").insert(missingProjects);
    if (insertError) throw insertError;
  }

  const { data, error } = await supabase
    .from("projects")
    .select("*")
    .eq("user_id", user.id)
    .in("name", names);

  if (error) throw error;
  return (data || []) as Project[];
}

export async function getProjectsForItem(itemId: string) {
  const supabase = await getSupabaseServerClient();
  const user = await requireUser();

  await assertOwnedItem(itemId, user.id);

  const { data, error } = await supabase
    .from("item_projects")
    .select("projects(*)")
    .eq("user_id", user.id)
    .eq("item_id", itemId);

  if (error) throw error;

  return ((data || []) as unknown as ProjectJoinRow[])
    .map((join) => join.projects)
    .filter(Boolean) as Project[];
}

export async function attachProjectsToItem(input: { itemId: string; projectIds: string[] }) {
  const supabase = await getSupabaseServerClient();
  const user = await requireUser();
  const projectIds = normalizeProjectIds(input.projectIds);

  await assertOwnedItem(input.itemId, user.id);
  await assertOwnedProjects(projectIds, user.id);

  if (projectIds.length === 0) {
    return getProjectsForItem(input.itemId);
  }

  const rows = projectIds.map((projectId) => ({
    user_id: user.id,
    item_id: input.itemId,
    project_id: projectId
  }));

  const { error } = await supabase
    .from("item_projects")
    .upsert(rows, { onConflict: "item_id,project_id", ignoreDuplicates: true });

  if (error) throw error;
  return getProjectsForItem(input.itemId);
}

export async function replaceItemProjects(input: { itemId: string; projectIds: string[] }) {
  const supabase = await getSupabaseServerClient();
  const user = await requireUser();
  const projectIds = normalizeProjectIds(input.projectIds);

  await assertOwnedItem(input.itemId, user.id);
  await assertOwnedProjects(projectIds, user.id);

  const { error: deleteError } = await supabase
    .from("item_projects")
    .delete()
    .eq("user_id", user.id)
    .eq("item_id", input.itemId);

  if (deleteError) throw deleteError;

  if (projectIds.length === 0) {
    return [];
  }

  return attachProjectsToItem({ itemId: input.itemId, projectIds });
}
