import Link from "next/link";
import { getTagsWithCounts } from "@/lib/items";

export const dynamic = "force-dynamic";

export default async function TagsPage() {
  const tags = await getTagsWithCounts();

  return (
    <div className="grid gap-5">
      <div>
        <h1 className="text-2xl font-semibold text-slate-950">Tags</h1>
        <p className="mt-1 text-sm text-slate-600">Browse manually assigned tags.</p>
      </div>
      {tags.length === 0 ? (
        <p className="rounded-lg border border-dashed border-slate-300 bg-white p-6 text-sm text-slate-600">
          No tags yet.
        </p>
      ) : (
        <div className="flex flex-wrap gap-2">
          {tags.map((tag) => (
            <Link
              key={tag.id}
              href={`/tags/${encodeURIComponent(tag.name)}`}
              className="rounded-full bg-white px-3 py-1.5 text-sm text-slate-700 shadow-sm ring-1 ring-slate-200 hover:bg-slate-50"
            >
              #{tag.name}
              <span className="ml-2 text-slate-400">{tag.item_count}</span>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
