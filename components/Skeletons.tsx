type SkeletonBlockProps = {
  className?: string;
};

export function SkeletonBlock({ className = "" }: SkeletonBlockProps) {
  return (
    <div
      className={`animate-pulse rounded-md bg-slate-200 ${className}`}
      aria-hidden="true"
    />
  );
}

export function PageHeaderSkeleton({
  action = false
}: {
  action?: boolean;
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-3">
      <div className="grid gap-2">
        <SkeletonBlock className="h-8 w-44" />
        <SkeletonBlock className="h-4 w-72 max-w-full" />
      </div>
      {action ? <SkeletonBlock className="h-10 w-28" /> : null}
    </div>
  );
}

export function FilterBarSkeleton() {
  return (
    <div className="flex flex-wrap gap-2 rounded-lg border border-slate-200 bg-white p-3">
      <SkeletonBlock className="h-10 min-w-64 flex-1" />
      <SkeletonBlock className="h-10 w-32" />
      <SkeletonBlock className="h-10 w-28" />
      <SkeletonBlock className="h-10 w-28" />
      <SkeletonBlock className="h-10 w-20" />
    </div>
  );
}

export function ItemCardSkeleton() {
  return (
    <li className="grid gap-3 p-4">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="grid min-w-0 flex-1 gap-2">
          <SkeletonBlock className="h-5 w-2/3" />
          <SkeletonBlock className="h-4 w-full max-w-xl" />
        </div>
        <div className="flex gap-2">
          <SkeletonBlock className="h-8 w-16" />
          <SkeletonBlock className="h-8 w-20" />
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        <SkeletonBlock className="h-6 w-14 rounded-full" />
        <SkeletonBlock className="h-6 w-20 rounded-full" />
        <SkeletonBlock className="h-6 w-24 rounded-full" />
        <SkeletonBlock className="h-6 w-16 rounded-full" />
      </div>
      <SkeletonBlock className="h-10 w-full" />
      <div className="flex flex-wrap gap-2">
        <SkeletonBlock className="h-8 w-28" />
        <SkeletonBlock className="h-8 w-24" />
        <SkeletonBlock className="h-8 w-28" />
      </div>
    </li>
  );
}

export function ItemListSkeleton({ count = 4 }: { count?: number }) {
  return (
    <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
      <ul className="divide-y divide-slate-200">
        {Array.from({ length: count }).map((_, index) => (
          <ItemCardSkeleton key={index} />
        ))}
      </ul>
    </div>
  );
}

export function FormFieldSkeleton({
  multiline = false
}: {
  multiline?: boolean;
}) {
  return (
    <div className="grid gap-1">
      <SkeletonBlock className="h-4 w-20" />
      <SkeletonBlock className={multiline ? "h-24 w-full" : "h-10 w-full"} />
    </div>
  );
}

export function TagInputSkeleton() {
  return (
    <div className="grid gap-1">
      <SkeletonBlock className="h-4 w-14" />
      <div className="flex min-h-11 flex-wrap items-center gap-2 rounded-md border border-slate-300 bg-white px-2 py-2">
        <SkeletonBlock className="h-6 w-16 rounded-full" />
        <SkeletonBlock className="h-6 w-20 rounded-full" />
        <SkeletonBlock className="h-5 min-w-32 flex-1" />
      </div>
    </div>
  );
}

export function ProjectSelectSkeleton() {
  return (
    <div className="grid gap-1">
      <SkeletonBlock className="h-4 w-20" />
      <div className="flex min-h-11 flex-wrap items-center gap-2 rounded-md border border-slate-300 bg-white px-2 py-2">
        <SkeletonBlock className="h-6 w-28 rounded-full" />
        <SkeletonBlock className="h-5 min-w-36 flex-1" />
      </div>
    </div>
  );
}

export function ActionButtonsSkeleton({ count = 3 }: { count?: number }) {
  return (
    <div className="flex flex-wrap gap-2">
      {Array.from({ length: count }).map((_, index) => (
        <SkeletonBlock key={index} className="h-10 w-28" />
      ))}
    </div>
  );
}

export function FormSkeleton() {
  return (
    <div className="grid gap-4 rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
      <FormFieldSkeleton />
      <FormFieldSkeleton multiline />
      <TagInputSkeleton />
      <ProjectSelectSkeleton />
      <FormFieldSkeleton multiline />
      <FormFieldSkeleton />
      <ActionButtonsSkeleton count={4} />
    </div>
  );
}
