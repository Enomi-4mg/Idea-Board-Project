import Link from "next/link";
import { ItemList } from "@/components/ItemList";
import { Pagination } from "@/components/Pagination";
import { getItemsByTag, getItemsList, getTags, isItemStatus, isItemType } from "@/lib/items";
import { itemStatuses, itemTypes, ItemStatus, ItemType } from "@/lib/types";

export const dynamic = "force-dynamic";
const DEFAULT_PAGE_LIMIT = 50;

export default async function ItemsPage(
  props: {
    searchParams: Promise<{ q?: string; tag?: string; status?: string; type?: string; page?: string }>;
  }
) {
  const searchParams = await props.searchParams;
  const status = searchParams.status && isItemStatus(searchParams.status)
    ? searchParams.status
    : undefined;
  const type = searchParams.type && isItemType(searchParams.type)
    ? searchParams.type
    : undefined;
  const page = Number(searchParams.page || "1");
  const listOptions = {
    search: searchParams.q,
    status: status as ItemStatus | undefined,
    type: type as ItemType | undefined,
    page,
    limit: DEFAULT_PAGE_LIMIT
  };
  const [itemsPage, tags] = await Promise.all([
    searchParams.tag
      ? getItemsByTag(searchParams.tag, listOptions)
      : getItemsList(listOptions),
    getTags()
  ]);
  const returnParams = new URLSearchParams();
  if (searchParams.q) returnParams.set("q", searchParams.q);
  if (searchParams.tag) returnParams.set("tag", searchParams.tag);
  if (status) returnParams.set("status", status);
  if (type) returnParams.set("type", type);
  if (itemsPage.page > 1) returnParams.set("page", String(itemsPage.page));
  const returnTo = `/items${returnParams.toString() ? `?${returnParams.toString()}` : ""}`;
  const hasFilters = Boolean(searchParams.q || searchParams.tag || status || type);

  return (
    <div className="grid gap-5">
      <div>
        <h1 className="text-2xl font-semibold text-slate-950">All items</h1>
        <p className="mt-1 text-sm text-slate-600">Search saved material and filter by manual tags.</p>
      </div>
      <form className="flex flex-wrap gap-2 rounded-lg border border-slate-200 bg-white p-3">
        <input
          name="q"
          defaultValue={searchParams.q || ""}
          placeholder="Search title, URL, note, or quote"
          className="min-w-64 flex-1 rounded-md border border-slate-300 px-3 py-2 text-sm"
        />
        <select
          name="status"
          defaultValue={status || ""}
          className="rounded-md border border-slate-300 px-3 py-2 text-sm"
        >
          <option value="">All non-discarded</option>
          {itemStatuses.map((itemStatus) => (
            <option key={itemStatus} value={itemStatus}>
              {itemStatus}
            </option>
          ))}
        </select>
        <select
          name="type"
          defaultValue={type || ""}
          className="rounded-md border border-slate-300 px-3 py-2 text-sm"
        >
          <option value="">All types</option>
          {itemTypes.map((itemType) => (
            <option key={itemType} value={itemType}>
              {itemType}
            </option>
          ))}
        </select>
        <select
          name="tag"
          defaultValue={searchParams.tag || ""}
          className="rounded-md border border-slate-300 px-3 py-2 text-sm"
        >
          <option value="">All tags</option>
          {tags.map((tag) => (
            <option key={tag.id} value={tag.name}>
              {tag.name}
            </option>
          ))}
        </select>
        <button className="rounded-md bg-slate-950 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800">
          Filter
        </button>
        {hasFilters ? (
          <Link className="rounded-md px-4 py-2 text-sm text-slate-700 hover:bg-slate-100" href="/items">
            Clear
          </Link>
        ) : null}
      </form>
      <div className="grid gap-3">
        <ItemList
          items={itemsPage.items}
          emptyMessage={hasFilters ? "No search results match these filters." : "No saved items yet."}
          returnTo={returnTo}
        />
        <Pagination
          page={itemsPage.page}
          hasNextPage={itemsPage.hasNextPage}
          basePath="/items"
          searchParams={{ q: searchParams.q, tag: searchParams.tag, status, type }}
        />
      </div>
    </div>
  );
}
