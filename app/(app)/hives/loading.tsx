import { Shimmer, CardSkeleton } from "@/components/Skeleton";

export default function HivesLoading() {
  return (
    <div className="space-y-4">
      <div className="flex items-start justify-between gap-3">
        <div className="space-y-2">
          <Shimmer className="h-8 w-44" />
          <div className="flex gap-1.5 mt-2">
            <Shimmer className="h-6 w-24 rounded-full" />
            <Shimmer className="h-6 w-28 rounded-full" />
            <Shimmer className="h-6 w-32 rounded-full" />
          </div>
        </div>
        <Shimmer className="h-11 w-28 rounded-full flex-shrink-0" />
      </div>
      <div className="space-y-3">
        {[0, 1, 2].map((i) => <CardSkeleton key={i} lines={2} />)}
      </div>
    </div>
  );
}
