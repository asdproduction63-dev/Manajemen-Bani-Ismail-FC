export function PageSkeleton({ label }: { label: string }) {
  return (
    <div role="status">
      <p className="sr-only">{label}</p>
      <div aria-hidden="true">
        <div className="h-56 bg-navy sm:h-80" />
        <div className="mx-auto max-w-6xl space-y-3 px-4 py-8 sm:px-6">
          <div className="h-11 rounded-[4px] bg-tint" />
          <div className="h-11 rounded-[4px] bg-tint" />
          <div className="h-11 rounded-[4px] bg-tint" />
        </div>
      </div>
    </div>
  );
}
