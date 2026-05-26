import { ActionButtonsSkeleton, ItemListSkeleton, SkeletonBlock } from "@/components/Skeletons";

export default function PoolLoading() {
  return (
    <div className="grid gap-5">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="grid gap-2">
          <SkeletonBlock className="h-8 w-40" />
          <SkeletonBlock className="h-4 w-72 max-w-full" />
        </div>
        <ActionButtonsSkeleton count={2} />
      </div>
      <div className="grid gap-3">
        <ItemListSkeleton count={4} />
      </div>
    </div>
  );
}
