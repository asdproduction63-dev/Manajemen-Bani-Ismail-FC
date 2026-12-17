const bar = "rounded-[4px] bg-tint";

export function HomeSkeleton() {
  return (
    <div role="status">
      <p className="sr-only">Memuat klasemen dan jadwal</p>
      <div aria-hidden="true">
        <div className="h-56 bg-navy sm:h-80" />
        <div className="mx-auto grid max-w-6xl gap-10 px-4 py-8 sm:px-6 lg:grid-cols-2 lg:gap-14">
          {[6, 4].map((rows) => (
            <div key={rows} className="space-y-3">
              <div className={`h-9 w-40 ${bar}`} />
              {Array.from({ length: rows }, (_, index) => (
                <div key={index} className={`h-11 ${bar}`} />
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
