export default function Loading() {
  return (
    <div className="container-x py-12" aria-busy="true" aria-label="Loading page">
      <div className="h-10 w-64 animate-pulse rounded bg-shell" />
      <div className="mt-3 h-5 w-96 max-w-full animate-pulse rounded bg-shell/80" />
      <div className="mt-10 grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-3 lg:grid-cols-4">
        {Array.from({ length: 8 }).map((_, i) => (
          <div key={i} className="space-y-3">
            <div className="aspect-[4/5] w-full animate-pulse bg-shell" />
            <div className="h-3 w-20 animate-pulse rounded bg-shell" />
            <div className="h-4 w-4/5 animate-pulse rounded bg-shell" />
            <div className="h-4 w-24 animate-pulse rounded bg-shell" />
          </div>
        ))}
      </div>
    </div>
  );
}
