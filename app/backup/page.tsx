export const dynamic = "force-dynamic";

export default function BackupPage() {
  return (
    <div className="mx-auto grid max-w-2xl gap-5">
      <div>
        <h1 className="text-2xl font-semibold text-slate-950">Backup / Export</h1>
        <p className="mt-1 text-sm text-slate-600">Download a copy of your saved idea-board data.</p>
      </div>

      <section className="grid gap-4 rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
        <div className="flex flex-wrap gap-2">
          <a
            href="/api/backup/json"
            className="rounded-md bg-slate-950 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
          >
            Export JSON
          </a>
          <a
            href="/api/backup/markdown"
            className="rounded-md border border-slate-300 px-4 py-2 text-sm hover:bg-slate-50"
          >
            Export Markdown
          </a>
        </div>
        <p className="text-sm text-slate-600">Import is coming later.</p>
      </section>
    </div>
  );
}
