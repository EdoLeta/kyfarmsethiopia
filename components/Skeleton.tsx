export function Shimmer({ className = "" }: { className?: string }) {
  return (
    <div className={`bg-[#E8E3D5] rounded-xl animate-pulse ${className}`} />
  );
}

export function CardSkeleton({ lines = 2 }: { lines?: number }) {
  return (
    <div className="bg-[#FFFDF8] rounded-2xl p-5 border border-[#2F3A28]/10">
      <div className="flex items-start gap-3">
        <div className="flex-1 space-y-2">
          <Shimmer className="h-5 w-2/5" />
          {Array.from({ length: lines }).map((_, i) => (
            <Shimmer key={i} className={`h-3.5 ${i === lines - 1 ? "w-1/3" : "w-3/4"}`} />
          ))}
        </div>
        <Shimmer className="h-7 w-20 rounded-full" />
      </div>
    </div>
  );
}
