import { Shimmer, CardSkeleton } from "@/components/Skeleton";

export default function SeedlingsLoading() {
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="space-y-2">
          <Shimmer className="h-8 w-40" />
          <Shimmer className="h-3.5 w-64" />
        </div>
        <Shimmer className="h-11 w-28 rounded-full" />
      </div>
      <div className="space-y-3">
        {[0, 1, 2].map((i) => <CardSkeleton key={i} lines={2} />)}
      </div>
    </div>
  );
}
