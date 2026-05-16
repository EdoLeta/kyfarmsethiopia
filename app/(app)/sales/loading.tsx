import { Shimmer, CardSkeleton } from "@/components/Skeleton";

export default function SalesLoading() {
  return (
    <div className="space-y-4">
      <Shimmer className="h-8 w-48" />
      <div className="grid grid-cols-3 gap-2">
        {[0, 1, 2].map((i) => (
          <div key={i} className="bg-[#faf6ea] rounded-2xl p-3 border border-[#3d4a2a]/10 space-y-1.5 text-center">
            <Shimmer className="h-3 w-12 mx-auto" />
            <Shimmer className="h-5 w-16 mx-auto" />
          </div>
        ))}
      </div>
      <Shimmer className="h-11 w-full rounded-full" />
      <Shimmer className="h-11 w-full rounded-full" />
      <div className="space-y-2">
        {[0, 1, 2, 3].map((i) => <CardSkeleton key={i} lines={1} />)}
      </div>
    </div>
  );
}
