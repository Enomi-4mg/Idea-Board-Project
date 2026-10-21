import Link from "next/link";
import { ItemList } from "@/components/ItemList";
import { Pagination } from "@/components/Pagination";
import { sendInboxToPendingAction } from "@/lib/actions";
import { getItemsList } from "@/lib/items";

export const dynamic = "force-dynamic";
const DEFAULT_PAGE_LIMIT = 50;

export default async function PoolPage(
  props: {
    searchParams: Promise<{ page?: string }>;
  }
) {
  const searchParams = await props.searchParams;
  const itemsPage = await getItemsList({
    status: "inbox",
    page: Number(searchParams.page || "1"),
    limit: DEFAULT_PAGE_LIMIT
  });

  return (
    <div className="grid gap-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="text-2xl font-semibold text-slate-950">Inbox pool</h1>
          <p className="mt-1 text-sm text-slate-600">Intake items land here before review.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {itemsPage.total > 0 ? (
            <form action={sendInboxToPendingAction}>
              <button className="rounded-md border border-slate-300 px-4 py-2 text-sm hover:bg-slate-50">
                Send all to pending
              </button>
            </form>
          ) : null}
          <Link
            href="/save"
            className="rounded-md bg-slate-950 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
          >
            Save item
          </Link>
        </div>
      </div>
      <div className="grid gap-3">
        <ItemList
          items={itemsPage.items}
          emptyMessage="No inbox items. Fresh saves will appear here."
          returnTo={itemsPage.page > 1 ? `/pool?page=${itemsPage.page}` : "/pool"}
        />
        <Pagination
          page={itemsPage.page}
          hasNextPage={itemsPage.hasNextPage}
          basePath="/pool"
        />
      </div>
    </div>
  );
}
