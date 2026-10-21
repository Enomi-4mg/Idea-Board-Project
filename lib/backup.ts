import { getSupabaseServerClient, requireUser } from "@/lib/supabase";
import { Item, ItemProject, Project, Tag } from "@/lib/types";

type ItemTag = {
  item_id: string;
  tag_id: string;
  user_id: string;
};

type ExportItem = Omit<Item, "user_id"> & {
  source_title?: string | null;
  source_description?: string | null;
  site_name?: string | null;
  thumbnail_url?: string | null;
};

type ExportTag = Omit<Tag, "user_id">;
type ExportProject = Omit<Project, "user_id">;
type ExportItemTag = Omit<ItemTag, "user_id">;
type ExportItemProject = Omit<ItemProject, "user_id">;

type BackupData = {
  version: 1;
  exported_at: string;
  items: ExportItem[];
  tags: ExportTag[];
  item_tags: ExportItemTag[];
  projects: ExportProject[];
  item_projects: ExportItemProject[];
};

function compareByCreatedAtThenId<T extends { created_at?: string; id?: string }>(left: T, right: T) {
  const leftCreatedAt = left.created_at || "";
  const rightCreatedAt = right.created_at || "";

  if (leftCreatedAt !== rightCreatedAt) return leftCreatedAt.localeCompare(rightCreatedAt);
  return (left.id || "").localeCompare(right.id || "");
}

function markdownEscape(value: string) {
  return value.replaceAll("\\", "\\\\").replaceAll("|", "\\|");
}

function formatList(values: string[]) {
  return values.length > 0 ? values.map(markdownEscape).join(", ") : "-";
}

function sanitizeRecord<T extends Record<string, unknown>>(record: T) {
  const {
    user_id: _userId,
    raw_html: _rawHtml,
    html: _html,
    private_headers: _privateHeaders,
    headers: _headers,
    cookies: _cookies,
    session: _session,
    ...safeRecord
  } = record;

  return safeRecord;
}

function sanitizeRows<T extends Record<string, unknown>>(rows: T[]) {
  return rows.map(sanitizeRecord);
}

export async function getBackupData(): Promise<BackupData> {
  const supabase = await getSupabaseServerClient();
  const user = await requireUser();

  const [itemsResult, tagsResult, itemTagsResult, projectsResult, itemProjectsResult] = await Promise.all([
    supabase.from("items").select("*").eq("user_id", user.id).order("created_at", { ascending: true }).order("id"),
    supabase.from("tags").select("*").eq("user_id", user.id).order("name"),
    supabase.from("item_tags").select("*").eq("user_id", user.id).order("item_id").order("tag_id"),
    supabase.from("projects").select("*").eq("user_id", user.id).order("name"),
    supabase.from("item_projects").select("*").eq("user_id", user.id).order("item_id").order("project_id")
  ]);

  if (itemsResult.error) throw itemsResult.error;
  if (tagsResult.error) throw tagsResult.error;
  if (itemTagsResult.error) throw itemTagsResult.error;
  if (projectsResult.error) throw projectsResult.error;
  if (itemProjectsResult.error) throw itemProjectsResult.error;

  return {
    version: 1,
    exported_at: new Date().toISOString(),
    items: sanitizeRows((itemsResult.data || []) as Record<string, unknown>[])
      .sort(compareByCreatedAtThenId) as ExportItem[],
    tags: sanitizeRows((tagsResult.data || []) as Record<string, unknown>[]) as ExportTag[],
    item_tags: sanitizeRows((itemTagsResult.data || []) as Record<string, unknown>[]) as ExportItemTag[],
    projects: sanitizeRows((projectsResult.data || []) as Record<string, unknown>[]) as ExportProject[],
    item_projects: sanitizeRows((itemProjectsResult.data || []) as Record<string, unknown>[]) as ExportItemProject[]
  };
}

export function buildBackupJson(data: BackupData) {
  return `${JSON.stringify(data, null, 2)}\n`;
}

export function buildBackupMarkdown(data: BackupData) {
  const tagById = new Map(data.tags.map((tag) => [tag.id, tag]));
  const projectById = new Map(data.projects.map((project) => [project.id, project]));
  const tagNamesByItemId = new Map<string, string[]>();
  const projectNamesByItemId = new Map<string, string[]>();

  for (const join of data.item_tags) {
    const tag = tagById.get(join.tag_id);
    if (!tag) continue;

    tagNamesByItemId.set(join.item_id, [...(tagNamesByItemId.get(join.item_id) || []), tag.name]);
  }

  for (const join of data.item_projects) {
    const project = projectById.get(join.project_id);
    if (!project) continue;

    projectNamesByItemId.set(join.item_id, [...(projectNamesByItemId.get(join.item_id) || []), project.name]);
  }

  const lines = [
    "# Idea Board Export",
    "",
    `Exported at: ${data.exported_at}`,
    "",
    `Items: ${data.items.length}`,
    ""
  ];

  for (const item of data.items) {
    const tagNames = (tagNamesByItemId.get(item.id) || []).sort((left, right) => left.localeCompare(right));
    const projectNames = (projectNamesByItemId.get(item.id) || []).sort((left, right) => left.localeCompare(right));

    lines.push(`## ${item.title || "Untitled item"}`);
    lines.push("");
    lines.push(`- URL: ${item.url}`);
    lines.push(`- Type: ${item.type}`);
    lines.push(`- Status: ${item.status}`);
    lines.push(`- Tags: ${formatList(tagNames)}`);
    lines.push(`- Projects: ${formatList(projectNames)}`);
    lines.push(`- Created: ${item.created_at}`);

    if (item.source_title && item.source_title !== item.title) {
      lines.push(`- Source title: ${item.source_title}`);
    }

    if (item.site_name) {
      lines.push(`- Site: ${item.site_name}`);
    }

    if (item.thumbnail_url) {
      lines.push(`- Thumbnail: ${item.thumbnail_url}`);
    }

    if (item.source_description) {
      lines.push("");
      lines.push("### Source description");
      lines.push("");
      lines.push(item.source_description);
    }

    if (item.quote_text) {
      lines.push("");
      lines.push("### Quote");
      lines.push("");
      lines.push(item.quote_text);
    }

    if (item.note) {
      lines.push("");
      lines.push("### Note");
      lines.push("");
      lines.push(item.note);
    }

    lines.push("");
  }

  return `${lines.join("\n").trimEnd()}\n`;
}
