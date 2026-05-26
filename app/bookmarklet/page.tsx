import { BookmarkletTools } from "@/app/bookmarklet/BookmarkletTools";

export default function BookmarkletPage() {
  const appUrl = process.env.NEXT_PUBLIC_APP_URL || "http://localhost:3000";
  const bookmarklet = `javascript:(()=>{const s=window.getSelection?window.getSelection():null;const u=encodeURIComponent(window.location.href);const t=encodeURIComponent(document.title||window.location.href);const q=encodeURIComponent(s?s.toString():"");window.open("${appUrl}/save?url="+u+"&title="+t+"&quote="+q,"_blank","noopener,noreferrer");})();`;

  return (
    <div className="mx-auto grid max-w-3xl gap-5">
      <div>
        <h1 className="text-2xl font-semibold text-slate-950">Bookmarklet</h1>
        <p className="mt-1 text-sm text-slate-600">A one-click capture shortcut for the current browser page.</p>
      </div>
      <section className="grid gap-3 rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
        <p className="text-sm text-slate-700">
          Drag this link to your bookmarks bar, or copy the code and paste it into a bookmark URL.
        </p>
        <BookmarkletTools bookmarklet={bookmarklet} />
        <ol className="list-decimal space-y-2 pl-5 text-sm text-slate-700">
          <li>Click the bookmarklet on a page you want to save.</li>
          <li>Choose Pending to save and close the capture tab.</li>
          <li>Choose Edit now to save and open the organize screen.</li>
        </ol>
        <p className="rounded-md bg-amber-50 p-3 text-sm text-amber-900">
          This prototype stores only the page URL, page title, and selected text. Tags and notes are added later during organizing.
        </p>
        <p className="text-sm text-slate-600">
          Set <code>NEXT_PUBLIC_APP_URL</code> when the app is not running at <code>http://localhost:3000</code>.
        </p>
      </section>
    </div>
  );
}
