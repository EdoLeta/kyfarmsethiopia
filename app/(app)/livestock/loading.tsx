import { Shimmer, CardSkeleton } from "@/components/Skeleton";

export default function LivestockLoading() {
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <Shimmer className="h-8 w-32" />
        <Shimmer className="h-11 w-32 rounded-full" />
      </div>
      <div className="space-y-3">
        {[0, 1, 2].map((i) => (
          <div key={i} className="bg-[#faf6ea] rounded-2xl p-5 border border-[#3d4a2a]/10 space-y-3">
            <div className="flex items-start gap-3">
              <div className="flex-1 space-y-2">
                <Shimmer className="h-5 w-2/5" />
                <Shimmer className="h-3.5 w-3/4" />
              </div>
              <Shimmer className="h-9 w-9 rounded-xl" />
            </div>
            <Shimmer className="h-2 w-full rounded-full" />
            <div className="flex justify-between">
              <Shimmer className="h-3 w-20" />
              <Shimmer className="h-3 w-20" />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
