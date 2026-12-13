export function SkeletonBox({ className = '' }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={`animate-pulse rounded-lg bg-slate-200/80 ${className}`}
    />
  )
}

export function EventCardSkeleton() {
  return (
    <div className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <SkeletonBox className="h-5 w-20 rounded-full" />
          <SkeletonBox className="h-4 w-16" />
        </div>
        <SkeletonBox className="h-6 w-3/4" />
        <SkeletonBox className="h-4 w-full" />
        <SkeletonBox className="h-4 w-5/6" />
      </div>
      <div className="mt-6 space-y-2 border-t border-slate-100 pt-4">
        <SkeletonBox className="h-4 w-1/2" />
        <SkeletonBox className="h-9 w-full" />
      </div>
    </div>
  )
}

