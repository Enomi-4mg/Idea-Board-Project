import { FilterBarSkeleton, ItemListSkeleton, PageHeaderSkeleton } from "@/components/Skeletons";

export default function ItemsLoading() {
  return (
    <div className="grid gap-5">
      <PageHeaderSkeleton />
      <FilterBarSkeleton />
      <div className="grid gap-3">
        <ItemListSkeleton count={5} />
      </div>
    </div>
  );
}
