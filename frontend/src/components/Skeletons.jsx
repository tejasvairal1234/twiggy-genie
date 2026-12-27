export function RestaurantGridSkeleton({ count = 6 }) {
  return (
    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {Array.from({ length: count }).map((_, i) => (
        <div
          key={i}
          className="neu-card overflow-hidden rounded-3xl animate-pulse"
        >
          <div className="h-44 bg-[#F5EAE0]" />
          <div className="p-4 space-y-3">
            <div className="h-4 w-2/3 rounded bg-[#EFE3D3]" />
            <div className="h-3 w-1/2 rounded bg-[#F5EAE0]" />
            <div className="h-3 w-full rounded bg-[#F5EAE0]" />
          </div>
        </div>
      ))}
    </div>
  );
}

export function MenuSkeleton({ count = 4 }) {
  return (
    <div className="grid gap-4 md:grid-cols-2">
      {Array.from({ length: count }).map((_, i) => (
        <div key={i} className="neu-card flex gap-4 rounded-3xl p-4 animate-pulse">
          <div className="h-24 w-24 rounded-2xl bg-[#F5EAE0] shrink-0" />
          <div className="flex-1 space-y-2.5">
            <div className="h-4 w-1/2 rounded bg-[#EFE3D3]" />
            <div className="h-3 w-1/3 rounded bg-[#F5EAE0]" />
            <div className="h-8 w-20 rounded-xl bg-[#EFE3D3] mt-4" />
          </div>
        </div>
      ))}
    </div>
  );
}
