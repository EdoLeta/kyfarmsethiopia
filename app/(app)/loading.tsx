import { Shimmer } from "@/components/Skeleton";

export default function DashboardLoading() {
  return (
    <div className="space-y-6">
      <div>
        <Shimmer className="h-3 w-32 mb-2" />
        <Shimmer className="h-9 w-56" />
      </div>
      <div className="grid grid-cols-2 gap-3">
        {[0, 1, 2, 3].map((i) => (
          <div key={i} className="bg-[#FFFDF8] rounded-2xl p-5 border border-[#2F3A28]/10 space-y-2">
            <Shimmer className="h-3 w-12" />
            <Shimmer className="h-8 w-16" />
            <Shimmer className="h-3 w-24" />
          </div>
        ))}
      </div>
      <div className="space-y-2">
        <Shimmer className="h-6 w-40 rounded-lg mb-3" />
        <div className="grid grid-cols-2 gap-2">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="bg-[#FFFDF8] rounded-2xl p-4 border border-[#2F3A28]/10 flex items-center gap-3">
              <Shimmer className="w-9 h-9 rounded-full flex-shrink-0" />
              <Shimmer className="h-4 flex-1" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
