import Link from "next/link";

export function Pagination({
  page,
  hasNextPage,
  basePath,
  searchParams
}: {
  page: number;
  hasNextPage: boolean;
  basePath: string;
  searchParams?: Record<string, string | undefined>;
}) {
  if (page <= 1 && !hasNextPage) return null;

  function hrefFor(nextPage: number) {
    const params = new URLSearchParams();

    for (const [key, value] of Object.entries(searchParams || {})) {
      if (value) params.set(key, value);
    }

    if (nextPage > 1) params.set("page", String(nextPage));
    else params.delete("page");

    const query = params.toString();
    return `${basePath}${query ? `?${query}` : ""}`;
  }

  return (
    <nav className="flex items-center justify-between gap-3 text-sm">
      {page > 1 ? (
        <Link
          href={hrefFor(page - 1)}
          className="rounded-md border border-slate-300 px-3 py-1.5 hover:bg-slate-50"
        >
          Previous
        </Link>
      ) : (
        <span />
      )}
      <span className="text-slate-600">Page {page}</span>
      {hasNextPage ? (
        <Link
          href={hrefFor(page + 1)}
          className="rounded-md border border-slate-300 px-3 py-1.5 hover:bg-slate-50"
        >
          Next
        </Link>
      ) : (
        <span />
      )}
    </nav>
  );
}
