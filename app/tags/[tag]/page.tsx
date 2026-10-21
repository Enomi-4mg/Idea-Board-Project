import Link from "next/link";
import { ItemList } from "@/components/ItemList";
import { Pagination } from "@/components/Pagination";
import { getItemsByTag } from "@/lib/items";

export const dynamic = "force-dynamic";
const DEFAULT_PAGE_LIMIT = 50;

export default async function TagPage(
  props: {
    params: Promise<{ tag: string }>;
    searchParams: Promise<{ page?: string }>;
  }
) {
  const searchParams = await props.searchParams;
  const params = await props.params;
  const tag = decodeURIComponent(params.tag);
  const itemsPage = await getItemsByTag(tag, {
    page: Number(searchParams.page || "1"),
    limit: DEFAULT_PAGE_LIMIT
  });
  const basePath = `/tags/${encodeURIComponent(tag)}`;

  return (
    <div className="grid gap-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-slate-950">#{tag}</h1>
          <p className="mt-1 text-sm text-slate-600">Items with this tag.</p>
        </div>
        <Link
          href="/tags"
          className="rounded-md border border-slate-300 px-3 py-1.5 text-sm hover:bg-slate-50"
        >
          All tags
        </Link>
      </div>
      <ItemList
        items={itemsPage.items}
        emptyMessage="No active items have this tag."
        returnTo={itemsPage.page > 1 ? `${basePath}?page=${itemsPage.page}` : basePath}
      />
      <Pagination page={itemsPage.page} hasNextPage={itemsPage.hasNextPage} basePath={basePath} />
    </div>
  );
}
