import { FormSkeleton, PageHeaderSkeleton, SkeletonBlock } from "@/components/Skeletons";

export default function OrganizeItemLoading() {
  return (
    <div className="mx-auto grid max-w-3xl gap-5">
      <PageHeaderSkeleton action />

      <section className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
        <div className="grid gap-3 text-sm sm:grid-cols-3">
          <div className="grid gap-2">
            <SkeletonBlock className="h-4 w-12" />
            <SkeletonBlock className="h-4 w-20" />
          </div>
          <div className="grid gap-2">
            <SkeletonBlock className="h-4 w-16" />
            <SkeletonBlock className="h-4 w-24" />
          </div>
          <div className="grid gap-2">
            <SkeletonBlock className="h-4 w-14" />
            <SkeletonBlock className="h-4 w-28" />
          </div>
        </div>
        <SkeletonBlock className="mt-4 h-14 w-full" />
      </section>

      <FormSkeleton />
    </div>
  );
}
