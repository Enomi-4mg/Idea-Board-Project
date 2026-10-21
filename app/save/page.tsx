import { saveItemAction, savePendingAndCloseAction, savePendingAndEditAction } from "@/lib/actions";
import { validateUrl } from "@/lib/items";

export const dynamic = "force-dynamic";

export default async function SavePage(
  props: {
    searchParams: Promise<{ url?: string; title?: string; quote?: string; error?: string }>;
  }
) {
  const searchParams = await props.searchParams;
  const url = searchParams.url || "";
  const title = searchParams.title || url;
  const quote = searchParams.quote || "";
  const hasBookmarkletInput = Boolean(searchParams.url || searchParams.title || searchParams.quote);
  let urlError = "";

  if (hasBookmarkletInput) {
    try {
      validateUrl(url);
    } catch (error) {
      urlError = error instanceof Error ? error.message : "Invalid URL.";
    }
  }

  return (
    <div className="mx-auto grid max-w-2xl gap-5">
      <div>
        <h1 className="text-2xl font-semibold text-slate-950">Save item</h1>
        <p className="mt-1 text-sm text-slate-600">Capture quickly now. Organize later.</p>
      </div>
      {searchParams.error ? (
        <p className="rounded-md bg-red-50 p-3 text-sm text-red-700">{searchParams.error}</p>
      ) : null}

      {hasBookmarkletInput ? (
        <section className="grid gap-4 rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
          {urlError ? (
            <p className="rounded-md bg-red-50 p-3 text-sm text-red-700">{urlError}</p>
          ) : null}
          <div className="grid gap-2 text-sm">
            <h2 className="font-medium text-slate-950">{title || "Untitled item"}</h2>
            <p className="break-all text-blue-700">{url || "No URL provided"}</p>
            {quote ? (
              <blockquote className="line-clamp-4 border-l-2 border-slate-300 pl-3 text-slate-700">
                {quote}
              </blockquote>
            ) : null}
          </div>
          <div className="flex flex-wrap gap-2">
            <form action={savePendingAndCloseAction}>
              <input type="hidden" name="url" value={url} />
              <input type="hidden" name="title" value={title} />
              <input type="hidden" name="quote_text" value={quote} />
              <button
                disabled={Boolean(urlError)}
                className="rounded-md bg-slate-950 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:cursor-not-allowed disabled:bg-slate-300"
              >
                Pending
              </button>
            </form>
            <form action={savePendingAndEditAction}>
              <input type="hidden" name="url" value={url} />
              <input type="hidden" name="title" value={title} />
              <input type="hidden" name="quote_text" value={quote} />
              <button
                disabled={Boolean(urlError)}
                className="rounded-md border border-slate-300 px-4 py-2 text-sm hover:bg-slate-50 disabled:cursor-not-allowed disabled:text-slate-400"
              >
                Edit now
              </button>
            </form>
          </div>
        </section>
      ) : null}

      {!hasBookmarkletInput ? (
      <form action={saveItemAction} className="grid gap-4 rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
        <label className="grid gap-1 text-sm font-medium text-slate-700">
          URL
          <input
            required
            name="url"
            type="url"
            defaultValue={url}
            placeholder="https://..."
            className="rounded-md border border-slate-300 px-3 py-2 font-normal"
          />
        </label>
        <label className="grid gap-1 text-sm font-medium text-slate-700">
          Title
          <input
            required
            name="title"
            defaultValue={title}
            placeholder="Readable title"
            className="rounded-md border border-slate-300 px-3 py-2 font-normal"
          />
        </label>
        <label className="grid gap-1 text-sm font-medium text-slate-700">
          Selected text
          <textarea
            name="quote_text"
            defaultValue={quote}
            rows={2}
            className="rounded-md border border-slate-300 px-3 py-2 font-normal"
          />
        </label>
        <button className="w-fit rounded-md bg-slate-950 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800">
          Save to pool
        </button>
      </form>
      ) : null}
    </div>
  );
}
