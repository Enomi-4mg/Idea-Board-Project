import {
  ActionButtonsSkeleton,
  FormFieldSkeleton,
  PageHeaderSkeleton,
  ProjectSelectSkeleton,
  SkeletonBlock,
  TagInputSkeleton
} from "@/components/Skeletons";

export default function PendingLoading() {
  return (
    <div className="mx-auto grid max-w-3xl gap-5">
      <PageHeaderSkeleton />

      <div className="grid gap-4 rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
        <div className="grid gap-2">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="grid min-w-0 flex-1 gap-2">
              <SkeletonBlock className="h-6 w-2/3" />
              <SkeletonBlock className="h-4 w-48" />
            </div>
            <SkeletonBlock className="h-6 w-16 rounded-full" />
          </div>
          <SkeletonBlock className="h-12 w-full" />
        </div>

        <TagInputSkeleton />
        <ProjectSelectSkeleton />
        <ActionButtonsSkeleton count={3} />

        <div className="rounded-md border border-slate-200 p-3">
          <SkeletonBlock className="h-5 w-20" />
          <div className="mt-4 grid gap-4">
            <FormFieldSkeleton />
            <FormFieldSkeleton multiline />
          </div>
        </div>
      </div>
    </div>
  );
}
