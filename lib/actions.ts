"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import {
  createItem,
  getOwnedItemForMetadata,
  getNextInboxItem,
  isItemStatus,
  moveInboxItemsToPending,
  organizeItemWithRelations,
  updateItemMetadata,
  updateItemWithTags
} from "@/lib/items";
import { fetchItemMetadata } from "@/lib/metadata";
import {
  archiveProject,
  createProject,
  getOrCreateProjectsByName,
  replaceItemProjects,
  updateProject
} from "@/lib/projects";
import { safeInternalRedirectPath } from "@/lib/redirects";
import { ItemStatus, ProjectStatus } from "@/lib/types";

export type FormActionState = {
  ok: boolean;
  message?: string;
  kind?: "validation" | "auth" | "not_found" | "unexpected";
};

export type MetadataFetchState = {
  ok: boolean;
  message: string;
  thumbnail_url?: string | null;
  site_name?: string | null;
  source_title?: string | null;
};

type OrganizeSaveResult = {
  id: string;
  intent: ItemStatus | "next";
  status: ItemStatus;
};

function classifySaveError(error: unknown): FormActionState {
  const message = error instanceof Error ? error.message : "";
  const normalized = message.toLowerCase();

  if (normalized.includes("invalid") || normalized.includes("required")) {
    return {
      ok: false,
      kind: "validation",
      message: "Invalid form input. Please check the fields and try again."
    };
  }

  if (normalized.includes("not found") || normalized.includes("no rows")) {
    return {
      ok: false,
      kind: "not_found",
      message: "This item was not found. It may have been moved or deleted."
    };
  }

  if (
    normalized.includes("permission") ||
    normalized.includes("not authenticated") ||
    normalized.includes("auth") ||
    normalized.includes("rls") ||
    normalized.includes("row-level security")
  ) {
    return {
      ok: false,
      kind: "auth",
      message: "You do not have permission to update this item."
    };
  }

  console.error("Item save failed", error);

  return {
    ok: false,
    kind: "unexpected",
    message: "Could not save this item. Please try again."
  };
}

function getOptionalFormString(formData: FormData, name: string) {
  return formData.has(name) ? String(formData.get(name) || "") : undefined;
}

async function replaceItemProjectsFromForm(itemId: string, formData: FormData) {
  const projectIds = formData.getAll("project_ids").map((value) => String(value));
  const projectNames = formData.getAll("project_names").map((value) => String(value));
  const createdProjects = await getOrCreateProjectsByName(projectNames);

  await replaceItemProjects({
    itemId,
    projectIds: [...projectIds, ...createdProjects.map((project) => project.id)]
  });
}

function getProjectIdsFromForm(formData: FormData) {
  return formData.getAll("project_ids").map((value) => String(value));
}

function getProjectNamesFromForm(formData: FormData) {
  return formData.getAll("project_names").map((value) => String(value));
}

function safeMetadataError(error: unknown) {
  const message = error instanceof Error ? error.message : "";
  const normalized = message.toLowerCase();

  if (normalized.includes("not found") || normalized.includes("no rows")) {
    return "This item was not found.";
  }

  if (
    normalized.includes("permission") ||
    normalized.includes("not authenticated") ||
    normalized.includes("auth") ||
    normalized.includes("rls") ||
    normalized.includes("row-level security")
  ) {
    return "You do not have permission to update this item.";
  }

  if (
    normalized.includes("timed out") ||
    normalized.includes("not supported") ||
    normalized.includes("html") ||
    normalized.includes("metadata") ||
    normalized.includes("fetch") ||
    normalized.includes("http")
  ) {
    return message;
  }

  console.error("Metadata fetch failed", error);
  return "Could not fetch metadata for this item.";
}

async function saveOrganizeItem(formData: FormData): Promise<OrganizeSaveResult> {
  const intent = String(formData.get("intent") || "organized") as ItemStatus | "next";
  const status = intent === "next" ? "organized" : intent;
  const id = String(formData.get("id") || "");

  if (!id) {
    throw new Error("Invalid item id.");
  }

  if (!isItemStatus(status)) {
    throw new Error("Invalid item status.");
  }

  await organizeItemWithRelations({
    id,
    title: String(formData.get("title") || ""),
    status,
    note: String(formData.get("note") || ""),
    quote_text: String(formData.get("quote_text") || ""),
    tags: String(formData.get("tags") || ""),
    projectIds: getProjectIdsFromForm(formData),
    projectNames: getProjectNamesFromForm(formData)
  });

  revalidatePath("/pool");
  revalidatePath("/organize");
  revalidatePath("/items");
  revalidatePath("/tags");

  return { id, intent, status };
}

async function savePendingReview(formData: FormData) {
  const intent = String(formData.get("intent") || "organized");
  const id = String(formData.get("id") || "");
  const status = intent === "discarded" ? "discarded" : "organized";

  if (!id) {
    throw new Error("Invalid item id.");
  }

  if (!isItemStatus(status)) {
    throw new Error("Invalid item status.");
  }

  await updateItemWithTags({
    id,
    title: getOptionalFormString(formData, "title"),
    note: getOptionalFormString(formData, "note"),
    quote_text: getOptionalFormString(formData, "quote_text"),
    tags: String(formData.get("tags") || ""),
    returnItem: false
  });

  await replaceItemProjectsFromForm(id, formData);

  await updateItemWithTags({
    id,
    status,
    returnItem: false
  });

  revalidatePath("/pending");
  revalidatePath("/items");
  revalidatePath("/tags");
}

async function redirectAfterOrganizeSave(result: OrganizeSaveResult): Promise<never> {
  if (result.intent === "next") {
    const nextItem = await getNextInboxItem(result.id);

    if (nextItem) {
      return redirect(`/organize/${nextItem.id}`);
    }
  }

  if (result.status === "inbox") {
    return redirect("/pool");
  }

  if (result.status === "pending" || result.status === "discarded") {
    return redirect(`/items?status=${result.status}`);
  }

  return redirect("/items");
}

export async function saveItemAction(formData: FormData) {
  await createItem({
    url: String(formData.get("url") || ""),
    title: String(formData.get("title") || ""),
    quote_text: String(formData.get("quote_text") || "")
  });

  revalidatePath("/pool");
  redirect("/pool");
}

export async function sendInboxToPendingAction() {
  await moveInboxItemsToPending();

  revalidatePath("/pool");
  revalidatePath("/pending");
  revalidatePath("/items");
  redirect("/pending");
}

export async function savePendingAndCloseAction(formData: FormData) {
  try {
    await createItem({
      url: String(formData.get("url") || ""),
      title: String(formData.get("title") || ""),
      quote_text: String(formData.get("quote_text") || ""),
      status: "pending"
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unable to save item.";
    redirect(`/save?error=${encodeURIComponent(message)}`);
  }

  revalidatePath("/items");
  redirect("/save/saved");
}

export async function savePendingAndEditAction(formData: FormData) {
  let item;

  try {
    item = await createItem({
      url: String(formData.get("url") || ""),
      title: String(formData.get("title") || ""),
      quote_text: String(formData.get("quote_text") || ""),
      status: "pending"
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unable to save item.";
    redirect(`/save?error=${encodeURIComponent(message)}`);
  }

  revalidatePath("/items");
  redirect(`/organize/${item.id}`);
}

export async function organizeItemAction(formData: FormData) {
  const result = await saveOrganizeItem(formData);
  return await redirectAfterOrganizeSave(result);
}

export async function organizeItemFormAction(
  _state: FormActionState,
  formData: FormData
): Promise<FormActionState> {
  let result;

  try {
    result = await saveOrganizeItem(formData);
  } catch (error) {
    return classifySaveError(error);
  }

  return await redirectAfterOrganizeSave(result);
}

export async function reviewPendingItemAction(formData: FormData) {
  await savePendingReview(formData);
  redirect("/pending");
}

export async function reviewPendingItemFormAction(
  _state: FormActionState,
  formData: FormData
): Promise<FormActionState> {
  try {
    await savePendingReview(formData);
  } catch (error) {
    return classifySaveError(error);
  }

  redirect("/pending");
}

export async function fetchItemMetadataAction(itemId: string): Promise<MetadataFetchState> {
  try {
    const item = await getOwnedItemForMetadata(itemId);
    const metadata = await fetchItemMetadata(item.url);

    await updateItemMetadata({
      id: item.id,
      ...metadata,
      metadata_fetched_at: new Date().toISOString(),
      metadata_error: null
    });

    revalidatePath("/items");
    revalidatePath("/pool");
    revalidatePath("/pending");
    revalidatePath(`/organize/${item.id}`);
    revalidatePath("/tags");
    revalidatePath("/projects");

    return {
      ok: true,
      message: "Metadata fetched.",
      thumbnail_url: metadata.thumbnail_url,
      site_name: metadata.site_name,
      source_title: metadata.source_title
    };
  } catch (error) {
    const message = safeMetadataError(error);

    try {
      await updateItemMetadata({
        id: itemId,
        metadata_error: message,
        metadata_fetched_at: new Date().toISOString()
      });
    } catch (updateError) {
      console.error("Unable to store metadata error", updateError);
    }

    return {
      ok: false,
      message
    };
  }
}

export async function markItemStatusAction(formData: FormData) {
  const id = String(formData.get("id") || "");
  const status = String(formData.get("status") || "pending") as ItemStatus;
  const returnTo = safeInternalRedirectPath(formData.get("return_to"), "/items");

  if (!isItemStatus(status)) {
    throw new Error("Invalid item status.");
  }

  await updateItemWithTags({ id, status, returnItem: false });

  revalidatePath("/pool");
  revalidatePath("/items");
  revalidatePath("/tags");
  redirect(returnTo);
}

export async function createProjectAction(formData: FormData) {
  await createProject({
    name: String(formData.get("name") || ""),
    description: String(formData.get("description") || ""),
    status: String(formData.get("status") || "active") as ProjectStatus
  });

  revalidatePath("/projects");
  redirect("/projects");
}

export async function updateProjectAction(formData: FormData) {
  const id = String(formData.get("id") || "");
  const returnTo = safeInternalRedirectPath(formData.get("return_to"), "/projects");

  await updateProject({
    id,
    name: String(formData.get("name") || ""),
    description: String(formData.get("description") || ""),
    status: String(formData.get("status") || "active") as ProjectStatus
  });

  revalidatePath("/projects");
  revalidatePath(`/projects/${id}`);
  redirect(returnTo);
}

export async function archiveProjectAction(formData: FormData) {
  const id = String(formData.get("id") || "");
  const returnTo = safeInternalRedirectPath(formData.get("return_to"), "/projects");

  await archiveProject(id);

  revalidatePath("/projects");
  revalidatePath(`/projects/${id}`);
  redirect(returnTo);
}
