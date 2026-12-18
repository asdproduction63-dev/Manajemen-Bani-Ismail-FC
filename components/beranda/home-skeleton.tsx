/** Kerangka beranda: laga sorotan, lalu klasemen dan jadwal berdampingan. */
export function HomeSkeleton() {
  return (
    <div role="status">
      <p className="sr-only">Memuat klasemen dan jadwal</p>
      <div aria-hidden="true">
        <div className="hero-cut bg-navy pb-7 sm:pb-12">
          <div className="mx-auto max-w-6xl px-4 pt-5 sm:px-6 sm:pt-8">
            <div className="bone-dark h-6 w-40" />
            <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-3 py-4 sm:gap-8 sm:py-6">
              <div className="bone-dark ml-auto h-10 w-3/4 sm:h-16" />
              <div className="bone-dark size-20 !rounded-full sm:size-36" />
              <div className="bone-dark h-10 w-3/4 sm:h-16" />
            </div>
            <div className="bone-dark mx-auto h-5 w-48" />
          </div>
        </div>
        <div className="mx-auto grid max-w-6xl gap-10 px-4 py-8 sm:px-6 lg:grid-cols-2 lg:gap-14">
          {[6, 4].map((rows) => (
            <div key={rows} className="space-y-3">
              <div className="bone h-9 w-40" />
              {Array.from({ length: rows }, (_, index) => (
                <div key={index} className="bone h-11" />
              ))}
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
