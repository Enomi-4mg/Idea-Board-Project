import { NextRequest, NextResponse } from "next/server";
import { discardItem, getItemDetail, isItemStatus, isItemType, updateItemWithTags } from "@/lib/items";
import { AuthenticationError } from "@/lib/supabase";
import { ItemStatus, ItemType } from "@/lib/types";

function apiError(error: unknown, status = 400) {
  if (error instanceof AuthenticationError) {
    return NextResponse.json({ error: error.message }, { status: 401 });
  }

  const message = error instanceof Error ? error.message : "Request failed.";
  return NextResponse.json({ error: message }, { status });
}

function parseTags(value: unknown) {
  if (value === undefined) return undefined;
  if (typeof value === "string") return value;
  if (Array.isArray(value) && value.every((tag) => typeof tag === "string")) return value;
  throw new Error("Tags must be a comma-separated string or an array of strings.");
}

export async function GET(_request: NextRequest, props: { params: Promise<{ id: string }> }) {
  const params = await props.params;
  try {
    const item = await getItemDetail(params.id);
    return NextResponse.json({ item });
  } catch (error) {
    return apiError(error, 404);
  }
}

export async function PATCH(request: NextRequest, props: { params: Promise<{ id: string }> }) {
  const params = await props.params;
  try {
    const body = await request.json();

    if (body.status !== undefined && !isItemStatus(String(body.status))) {
      return apiError(new Error("Invalid status."), 400);
    }

    if (body.type !== undefined && !isItemType(String(body.type))) {
      return apiError(new Error("Invalid type."), 400);
    }

    const item = await updateItemWithTags({
      id: params.id,
      title: body.title !== undefined ? String(body.title) : undefined,
      note: body.note !== undefined ? String(body.note) : undefined,
      type: body.type !== undefined ? (String(body.type) as ItemType) : undefined,
      status: body.status !== undefined ? (String(body.status) as ItemStatus) : undefined,
      quote_text: body.quote_text !== undefined ? String(body.quote_text) : undefined,
      tags: parseTags(body.tags)
    });

    return NextResponse.json({ item });
  } catch (error) {
    return apiError(error);
  }
}

export async function DELETE(_request: NextRequest, props: { params: Promise<{ id: string }> }) {
  const params = await props.params;
  try {
    const item = await discardItem(params.id);
    return NextResponse.json({ item });
  } catch (error) {
    return apiError(error);
  }
}
