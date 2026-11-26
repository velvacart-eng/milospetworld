export default function Loading() {
  return (
    <div className="mx-auto w-full max-w-[var(--container-content)] px-4 py-16 sm:px-6 lg:px-8">
      <div className="animate-pulse space-y-8">
        <div className="h-10 w-2/3 rounded-md bg-border/70" />
        <div className="h-5 w-1/3 rounded-md bg-border/70" />
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }).map((_, i) => (
            <div key={i} className="h-48 rounded-[var(--radius-card)] bg-border/50" />
          ))}
        </div>
      </div>
    </div>
  );
}
