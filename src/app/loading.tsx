/** Skeleton that mirrors the deal-feed layout so the page doesn't jump. */
export default function Loading() {
  return (
    <div className="grid animate-pulse gap-5 lg:grid-cols-[minmax(0,1fr)_304px]">
      <div className="min-w-0">
        <div className="mb-3 h-7 w-52 rounded-lg bg-surface-2" />
        <div className="mb-3 flex gap-2 border-b border-line pb-2">
          {Array.from({ length: 5 }).map((_, index) => (
            <div key={index} className="h-9 w-24 rounded-lg bg-surface-2" />
          ))}
        </div>
        <div className="flex flex-col gap-3">
          {Array.from({ length: 6 }).map((_, index) => (
            <div key={index} className="card flex gap-4 p-4">
              <div className="h-16 w-11 shrink-0 rounded-xl bg-surface-2" />
              <div className="hidden h-[104px] w-[104px] shrink-0 rounded-xl bg-surface-2 sm:block" />
              <div className="flex-1 space-y-2.5">
                <div className="h-4 w-3/4 rounded bg-surface-2" />
                <div className="h-4 w-1/3 rounded bg-surface-2" />
                <div className="h-3 w-1/2 rounded bg-surface-2" />
              </div>
            </div>
          ))}
        </div>
      </div>
      <div className="hidden flex-col gap-3 lg:flex">
        {Array.from({ length: 3 }).map((_, index) => (
          <div key={index} className="card h-48" />
        ))}
      </div>
    </div>
  );
}
