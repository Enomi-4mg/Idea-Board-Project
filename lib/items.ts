import { Item, ItemStatus, ItemType, itemStatuses, itemTypes } from "@/lib/types";
import { getSupabaseServerClient, requireUser } from "@/lib/supabase";

const ITEM_DETAIL_SELECT = "*, tags:item_tags(tags(*)), projects:item_projects(projects(*))";
const ITEM_LIST_SELECT = "id,user_id,url,title,type,status,quote_text,source_title,site_name,thumbnail_url,created_at,updated_at,tags:item_tags(tags(*))";
const ITEM_LIST_SELECT_WITH_TAG_FILTER = "id,user_id,url,title,type,status,quote_text,source_title,site_name,thumbnail_url,created_at,updated_at,tag_filter:item_tags!inner(tags!inner(name)),tags:item_tags(tags(*))";
const DEFAULT_ITEM_LIST_LIMIT = 50;
const MAX_ITEM_LIST_LIMIT = 100;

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

export type ItemListPage = {
  items: Item[];
  page: number;
  limit: number;
  total: number;
  hasNextPage: boolean;
  hasPreviousPage: boolean;
};

type ItemListOptions = {
  status?: ItemStatus;
  type?: ItemType;
  search?: string;
  order?: "asc" | "desc";
  limit?: number;
  page?: number;
  offset?: number;
  includeDiscarded?: boolean;
};

type ItemsByTagOptions = {
  status?: ItemStatus;
  type?: ItemType;
  search?: string;
  excludeStatus?: ItemStatus | ItemStatus[];
  order?: "asc" | "desc";
  limit?: number;
  page?: number;
  offset?: number;
};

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

function normalizeTags(tags?: string[] | string) {
  const rawTags = Array.isArray(tags) ? tags : (tags || "").split(",");

  return Array.from(
    new Set(
      rawTags
        .map((tag) => tag.trim())
        .filter(Boolean)
    )
  );
}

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
  if (!limit || !Number.isFinite(limit)) return DEFAULT_ITEM_LIST_LIMIT;
  return Math.min(Math.max(Math.trunc(limit), 1), MAX_ITEM_LIST_LIMIT);
}

function normalizePage(page?: number) {
  if (!page || !Number.isFinite(page)) return 1;
  return Math.max(Math.trunc(page), 1);
}

function getListRange(options: { page?: number; offset?: number; limit?: number }) {
  const limit = normalizeListLimit(options.limit);
  const offset = options.offset !== undefined && Number.isFinite(options.offset)
    ? Math.max(Math.trunc(options.offset), 0)
    : (normalizePage(options.page) - 1) * limit;
  const page = Math.floor(offset / limit) + 1;

  return {
    page,
    limit,
    from: offset,
    to: offset + limit - 1
  };
}

function buildItemListPage(data: RawItemRow[] | null, count: number | null, page: number, limit: number): ItemListPage {
  const total = count || 0;

  return {
    items: ((data || []) as RawItemRow[]).map(normalizeItem),
    page,
    limit,
    total,
    hasNextPage: page * limit < total,
    hasPreviousPage: page > 1
  };
}

export function isItemType(value: string): value is ItemType {
  return itemTypes.includes(value as ItemType);
}

export function isItemStatus(value: string): value is ItemStatus {
  return itemStatuses.includes(value as ItemStatus);
}

export function validateUrl(value: string) {
  const url = value.trim();

  if (!url) {
    throw new Error("URL is required.");
  }

  try {
    const parsed = new URL(url);
    if (!["http:", "https:"].includes(parsed.protocol)) {
      throw new Error("URL must start with http:// or https://.");
    }
  } catch {
    throw new Error("URL must be a valid http(s) URL.");
  }

  return url;
}

export function validateTitle(value: string) {
  const title = value.trim();

  if (!title) {
    throw new Error("Title is required.");
  }

  return title;
}

export function detectItemType(url: string): ItemType {
  try {
    const host = new URL(url).hostname.replace(/^www\./, "");

    if (host === "x.com" || host === "twitter.com") return "x_post";
    if (host === "youtube.com" || host === "youtu.be") return "youtube_video";
    return "web_article";
  } catch {
    return "unknown";
  }
}

export async function createItem(input: {
  url: string;
  title: string;
  quote_text?: string;
  status?: ItemStatus;
}) {
  const supabase = await getSupabaseServerClient();
  const user = await requireUser();
  const url = validateUrl(input.url);
  const title = validateTitle(input.title);
  const status = input.status || "inbox";

  if (!isItemStatus(status)) {
    throw new Error("Invalid item status.");
  }

  const { data, error } = await supabase
    .from("items")
    .insert({
      user_id: user.id,
      url,
      title,
      type: detectItemType(url),
      status,
      quote_text: input.quote_text?.trim() || null
    })
    .select("*, tags:item_tags(tags(*)), projects:item_projects(projects(*))")
    .single();

  if (error) throw error;
  return normalizeItem(data as RawItemRow);
}

export async function getItemsList(options: ItemListOptions = {}) {
  const supabase = await getSupabaseServerClient();
  const user = await requireUser();
  const { page, limit, from, to } = getListRange(options);
  let query = supabase
    .from("items")
    .select(ITEM_LIST_SELECT, { count: "exact" })
    .eq("user_id", user.id)
    .order("created_at", { ascending: options.order === "asc" })
    .order("id", { ascending: options.order === "asc" })
    .range(from, to);

  if (options.status) {
    query = query.eq("status", options.status);
  } else if (!options.includeDiscarded) {
    query = query.neq("status", "discarded");
  }

  if (options.type) {
    query = query.eq("type", options.type);
  }

  if (options.search) {
    const escaped = options.search.replaceAll("%", "\\%").replaceAll("_", "\\_");
    query = query.or(`title.ilike.%${escaped}%,url.ilike.%${escaped}%,note.ilike.%${escaped}%,quote_text.ilike.%${escaped}%`);
  }

  const { data, error, count } = await query;
  if (error) throw error;

  return buildItemListPage(data as unknown as RawItemRow[] | null, count, page, limit);
}

export async function getItemsByTag(tagName: string, options: ItemsByTagOptions = {}) {
  const supabase = await getSupabaseServerClient();
  const user = await requireUser();
  const { page, limit, from, to } = getListRange(options);
  let query = supabase
    .from("items")
    .select(ITEM_LIST_SELECT_WITH_TAG_FILTER, { count: "exact" })
    .eq("user_id", user.id)
    .eq("tag_filter.tags.name", tagName)
    .order("created_at", { ascending: options.order === "asc" })
    .order("id", { ascending: options.order === "asc" })
    .range(from, to);

  if (options.status) {
    query = query.eq("status", options.status);
  } else {
    const excludedStatuses = Array.isArray(options.excludeStatus)
      ? options.excludeStatus
      : [options.excludeStatus || "discarded"];

    for (const status of excludedStatuses) {
      query = query.neq("status", status);
    }
  }

  if (options.type) {
    query = query.eq("type", options.type);
  }

  if (options.search) {
    const escaped = options.search.replaceAll("%", "\\%").replaceAll("_", "\\_");
    query = query.or(`title.ilike.%${escaped}%,url.ilike.%${escaped}%,note.ilike.%${escaped}%,quote_text.ilike.%${escaped}%`);
  }

  const { data, error, count } = await query;
  if (error) throw error;

  return buildItemListPage(data as unknown as RawItemRow[] | null, count, page, limit);
}

export async function listItems(options: ItemListOptions & { tag?: string } = {}) {
  if (options.tag) {
    return getItemsByTag(options.tag, options);
  }

  return getItemsList(options);
}

export async function getItems(options: Parameters<typeof listItems>[0] = {}) {
  const result = await listItems(options);
  return result.items;
}

export async function getNextInboxItem(excludeId?: string) {
  const supabase = await getSupabaseServerClient();
  const user = await requireUser();
  let query = supabase
    .from("items")
    .select("id")
    .eq("user_id", user.id)
    .eq("status", "inbox")
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    .limit(1);

  if (excludeId) {
    query = query.neq("id", excludeId);
  }

  const { data, error } = await query.maybeSingle();

  if (error) throw error;
  return data || null;
}

export async function getFirstPendingItem() {
  const supabase = await getSupabaseServerClient();
  const user = await requireUser();
  const { data, error } = await supabase
    .from("items")
    .select(ITEM_DETAIL_SELECT)
    .eq("user_id", user.id)
    .eq("status", "pending")
    .order("created_at", { ascending: true })
    .order("id", { ascending: true })
    .limit(1)
    .maybeSingle();

  if (error) throw error;
  return data ? normalizeItem(data as RawItemRow) : null;
}

export async function getItemDetail(id: string) {
  const supabase = await getSupabaseServerClient();
  const user = await requireUser();
  const { data, error } = await supabase
    .from("items")
    .select(ITEM_DETAIL_SELECT)
    .eq("id", id)
    .eq("user_id", user.id)
    .single();

  if (error) throw error;
  return normalizeItem(data as RawItemRow);
}

export async function getItem(id: string) {
  return getItemDetail(id);
}

export async function getOwnedItemForMetadata(id: string) {
  const supabase = await getSupabaseServerClient();
  const user = await requireUser();
  const { data, error } = await supabase
    .from("items")
    .select("id,url,user_id")
    .eq("id", id)
    .eq("user_id", user.id)
    .single();

  if (error || !data) {
    throw error || new Error("Item not found.");
  }

  return data as Pick<Item, "id" | "url" | "user_id">;
}

export async function updateItemMetadata(input: {
  id: string;
  source_title?: string | null;
  source_description?: string | null;
  site_name?: string | null;
  thumbnail_url?: string | null;
  metadata_fetched_at?: string | null;
  metadata_error?: string | null;
}) {
  const supabase = await getSupabaseServerClient();
  const user = await requireUser();
  const updates: Partial<
    Pick<
      Item,
      | "source_title"
      | "source_description"
      | "site_name"
      | "thumbnail_url"
      | "metadata_fetched_at"
      | "metadata_error"
    >
  > = {};

  if (input.source_title !== undefined) updates.source_title = input.source_title;
  if (input.source_description !== undefined) updates.source_description = input.source_description;
  if (input.site_name !== undefined) updates.site_name = input.site_name;
  if (input.thumbnail_url !== undefined) updates.thumbnail_url = input.thumbnail_url;
  if (input.metadata_fetched_at !== undefined) updates.metadata_fetched_at = input.metadata_fetched_at;
  if (input.metadata_error !== undefined) updates.metadata_error = input.metadata_error;

  const { error } = await supabase
    .from("items")
    .update(updates)
    .eq("id", input.id)
    .eq("user_id", user.id);

  if (error) throw error;
}

export async function getTags() {
  const supabase = await getSupabaseServerClient();
  const user = await requireUser();
  const { data, error } = await supabase
    .from("tags")
    .select("*")
    .eq("user_id", user.id)
    .order("name");
  if (error) throw error;
  return data || [];
}

export async function getTagsWithCounts() {
  const supabase = await getSupabaseServerClient();
  const user = await requireUser();
  const [tagsResult, joinsResult] = await Promise.all([
    supabase.from("tags").select("*").eq("user_id", user.id).order("name"),
    supabase.from("item_tags").select("tag_id").eq("user_id", user.id)
  ]);

  if (tagsResult.error) throw tagsResult.error;
  if (joinsResult.error) throw joinsResult.error;

  const counts = new Map<string, number>();
  for (const join of joinsResult.data || []) {
    counts.set(join.tag_id, (counts.get(join.tag_id) || 0) + 1);
  }

  return (tagsResult.data || []).map((tag) => ({
    ...tag,
    item_count: counts.get(tag.id) || 0
  }));
}

export async function updateItemWithTags(input: {
  id: string;
  title?: string;
  type?: ItemType;
  status?: ItemStatus;
  note?: string;
  quote_text?: string;
  tags?: string[] | string;
  returnItem?: boolean;
}) {
  const supabase = await getSupabaseServerClient();
  const user = await requireUser();
  const tagNames = normalizeTags(input.tags);

  if (input.type && !isItemType(input.type)) {
    throw new Error("Invalid item type.");
  }

  if (input.status && !isItemStatus(input.status)) {
    throw new Error("Invalid item status.");
  }

  const { data: ownedItem, error: ownedItemError } = await supabase
    .from("items")
    .select("id")
    .eq("id", input.id)
    .eq("user_id", user.id)
    .single();

  if (ownedItemError || !ownedItem) {
    throw ownedItemError || new Error("Item not found.");
  }

  const updates: Partial<Pick<Item, "title" | "type" | "status" | "note" | "quote_text">> = {};

  if (input.title !== undefined) updates.title = validateTitle(input.title);
  if (input.type !== undefined) updates.type = input.type;
  if (input.status !== undefined) updates.status = input.status;
  if (input.note !== undefined) updates.note = input.note.trim() || null;
  if (input.quote_text !== undefined) updates.quote_text = input.quote_text.trim() || null;

  if (Object.keys(updates).length > 0) {
    const { error: itemError } = await supabase
      .from("items")
      .update(updates)
      .eq("id", input.id)
      .eq("user_id", user.id);

    if (itemError) throw itemError;
  }

  if (input.tags !== undefined) {
    const { error: deleteError } = await supabase
      .from("item_tags")
      .delete()
      .eq("item_id", input.id)
      .eq("user_id", user.id);

    if (deleteError) throw deleteError;

    if (tagNames.length > 0) {
      const { data: existingTags, error: existingError } = await supabase
        .from("tags")
        .select("*")
        .eq("user_id", user.id)
        .in("name", tagNames);

      if (existingError) throw existingError;

      const existingNames = new Set((existingTags || []).map((tag) => tag.name));
      const missingTags = tagNames
        .filter((name) => !existingNames.has(name))
        .map((name) => ({ name, user_id: user.id }));

      if (missingTags.length > 0) {
        const { error: insertTagsError } = await supabase.from("tags").insert(missingTags);
        if (insertTagsError) throw insertTagsError;
      }

      const { data: allTags, error: tagsError } = await supabase
        .from("tags")
        .select("id,name")
        .eq("user_id", user.id)
        .in("name", tagNames);

      if (tagsError) throw tagsError;

      const joins = (allTags || []).map((tag) => ({
        item_id: input.id,
        tag_id: tag.id,
        user_id: user.id
      }));

      if (joins.length > 0) {
        const { error: joinError } = await supabase.from("item_tags").insert(joins);
        if (joinError) throw joinError;
      }
    }
  }

  if (input.returnItem === false) {
    return null;
  }

  return getItemDetail(input.id);
}

export async function organizeItemWithRelations(input: {
  id: string;
  title: string;
  status: ItemStatus;
  note?: string;
  quote_text?: string;
  tags?: string[] | string;
  projectIds?: string[];
  projectNames?: string[];
}) {
  const supabase = await getSupabaseServerClient();
  await requireUser();
  const title = validateTitle(input.title);

  if (!isItemStatus(input.status)) {
    throw new Error("Invalid item status.");
  }

  const { error } = await supabase.rpc("organize_item", {
    p_item_id: input.id,
    p_title: title,
    p_note: input.note ?? "",
    p_quote_text: input.quote_text ?? "",
    p_tag_names: normalizeTags(input.tags),
    p_project_ids: normalizeProjectIds(input.projectIds),
    p_project_names: normalizeProjectNames(input.projectNames),
    p_status: input.status
  });

  if (error) throw error;
}

export async function discardItem(id: string) {
  return updateItemWithTags({ id, status: "discarded" });
}

export async function moveInboxItemsToPending() {
  const supabase = await getSupabaseServerClient();
  const user = await requireUser();

  const { data, error } = await supabase
    .from("items")
    .update({ status: "pending" })
    .eq("user_id", user.id)
    .eq("status", "inbox")
    .select("id");

  if (error) throw error;
  return data?.length || 0;
}
