export function CatalogSkeleton() {
  return (
    <div aria-busy="true" className="mt-10">
      <p className="sr-only">Loading demonstration products.</p>
      <div className="h-14 rounded-full bg-neutral-100 motion-reduce:animate-none animate-pulse" />
      <div className="mt-6 h-10 rounded-full bg-neutral-100 motion-reduce:animate-none animate-pulse" />
      <div className="mt-10 grid grid-cols-2 gap-x-4 gap-y-10 sm:gap-x-6 lg:grid-cols-4">
        {Array.from({ length: 8 }, (_, index) => (
          <div key={index} className="space-y-4">
            <div className="aspect-[3/4] rounded-2xl bg-neutral-100 motion-reduce:animate-none animate-pulse" />
            <div className="h-4 w-2/3 rounded bg-neutral-100 motion-reduce:animate-none animate-pulse" />
            <div className="h-3 w-1/3 rounded bg-neutral-100 motion-reduce:animate-none animate-pulse" />
          </div>
        ))}
      </div>
    </div>
  );
}
