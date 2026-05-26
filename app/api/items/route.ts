import { NextRequest, NextResponse } from "next/server";
import { createItem, getItemsByTag, getItemsList, isItemStatus, isItemType } from "@/lib/items";
import { AuthenticationError } from "@/lib/supabase";
import { ItemStatus, ItemType } from "@/lib/types";

function apiError(error: unknown, status = 400) {
  if (error instanceof AuthenticationError) {
    return NextResponse.json({ error: error.message }, { status: 401 });
  }

  const message = error instanceof Error ? error.message : "Request failed.";
  return NextResponse.json({ error: message }, { status });
}

export async function GET(request: NextRequest) {
  try {
    const searchParams = request.nextUrl.searchParams;
    const status = searchParams.get("status") || undefined;
    const type = searchParams.get("type") || undefined;

    if (status && !isItemStatus(status)) {
      return apiError(new Error("Invalid status."), 400);
    }

    if (type && !isItemType(type)) {
      return apiError(new Error("Invalid type."), 400);
    }

    const page = Number(searchParams.get("page") || "1");
    const limit = Number(searchParams.get("limit") || "50");
    const tag = searchParams.get("tag") || undefined;
    const listOptions = {
      status: status as ItemStatus | undefined,
      type: type as ItemType | undefined,
      search: searchParams.get("q") || undefined,
      page,
      limit
    };
    const itemsPage = tag
      ? await getItemsByTag(tag, listOptions)
      : await getItemsList(listOptions);

    return NextResponse.json({
      items: itemsPage.items,
      page: itemsPage.page,
      limit: itemsPage.limit,
      total: itemsPage.total,
      has_next_page: itemsPage.hasNextPage
    });
  } catch (error) {
    return apiError(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const contentType = request.headers.get("content-type") || "";
    const body = contentType.includes("application/json")
      ? await request.json()
      : Object.fromEntries((await request.formData()).entries());

    const item = await createItem({
      url: String(body.url || ""),
      title: String(body.title || ""),
      quote_text: body.quote_text ? String(body.quote_text) : undefined
    });

    return NextResponse.json({ item }, { status: 201 });
  } catch (error) {
    return apiError(error);
  }
}
