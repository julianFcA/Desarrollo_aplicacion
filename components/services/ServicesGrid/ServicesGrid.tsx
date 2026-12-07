import ServiceCard from "@/components/services/ServiceCard/ServiceCard";
import ServicesEmpty from "@/components/services/ServicesEmpty/ServicesEmpty";
import type { ServiceOffering } from "@/lib/service-requests-api";

export interface ServicesGridProps {
  offerings: readonly ServiceOffering[];
  favorites: readonly string[];
  onToggleFavorite: (id: string) => void;
  onClearFilters: () => void;
}

/**
 * Grid de ofertas paginadas: 1 columna en mobile, 2 desde `sm` y 3 en
 * pantallas muy anchas (`2xl`), donde el Aside + sidebar dejan espacio.
 */
export default function ServicesGrid({
  offerings,
  favorites,
  onToggleFavorite,
  onClearFilters,
}: ServicesGridProps) {
  if (offerings.length === 0) {
    return <ServicesEmpty onClear={onClearFilters} />;
  }

  return (
    <ul className="grid min-w-0 grid-cols-1 gap-5 sm:grid-cols-2 2xl:grid-cols-3">
      {offerings.map((offering) => (
        <li key={offering.id} className="min-w-0">
          <ServiceCard
            offering={offering}
            favorite={favorites.includes(offering.id)}
            onToggleFavorite={onToggleFavorite}
          />
        </li>
      ))}
    </ul>
  );
}
