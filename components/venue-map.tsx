import { directionsHref, mapEmbedSrc, placeQuery, type Point } from "@/lib/geo";
import type { SeriesInfo } from "@/lib/series";

const linkClass =
  "inline-flex min-h-11 items-center font-semibold text-navy underline decoration-2 underline-offset-4 hover:decoration-4";

export const venueQuery = (series: SeriesInfo) =>
  placeQuery({
    point: series.venuePoint,
    name: series.venue,
    address: series.venueAddress,
  });

/** Peta lapangan dan tombol rute. Dengan `origin`, rute dimulai dari titik itu. */
export function VenueMap({
  series,
  origin = null,
}: {
  series: SeriesInfo;
  origin?: Point | null;
}) {
  const query = venueQuery(series);
  if (!query) return null;
  return (
    <div className="mt-4">
      <iframe
        title={`Peta lokasi ${series.venue ?? "lapangan"}`}
        src={mapEmbedSrc(query)}
        width={800}
        height={320}
        loading="lazy"
        referrerPolicy="no-referrer-when-downgrade"
        className="aspect-[5/2] h-auto min-h-56 w-full border-2 border-line"
      />
      <a
        href={directionsHref(query, origin)}
        target="_blank"
        rel="noopener noreferrer"
        className={linkClass}
      >
        {origin
          ? "Rute dari rumah di Google Maps"
          : "Rute ke lapangan di Google Maps"}
        <span className="sr-only"> (tab baru)</span>
      </a>
    </div>
  );
}
