import Image from "next/image";
import Badge from "@/components/ui/Badge";
import CalendarDays from "@/components/icons/calendar-days";
import PawPrint from "@/components/icons/paw-print";
import {
  PET_SPECIES_LABELS,
  formatPetAge,
  formatRegisteredAt,
  type Pet,
} from "@/lib/pets";

export interface PetCardProps {
  pet: Pet;
  /** Abre el modal de edición con los datos de la mascota. */
  onEdit?: (pet: Pet) => void;
  /** Elimina (soft delete) la mascota a través de la API. */
  onDelete?: (pet: Pet) => void;
  /** La eliminación de esta mascota está en curso. */
  deleting?: boolean;
}

/**
 * Tarjeta de mascota: foto con badge de especie, nombre + estado, raza y edad,
 * fecha de registro y acciones de edición/eliminación.
 *
 * Consume el modelo de `lib/pets.ts` normalizado desde `/api/pets`. El estado
 * del badge es el de la mascota en el listado (solo llegan mascotas activas);
 * el modelo no guarda un estado de salud. Las acciones las resuelve
 * `MyPetsView` contra la API.
 */
export default function PetCard({
  pet,
  onEdit,
  onDelete,
  deleting = false,
}: PetCardProps) {
  const breedLabel = pet.breed?.trim() ? pet.breed : "Raza no registrada";

  return (
    <article className="flex h-full flex-col overflow-hidden rounded-card border border-border bg-surface shadow-card">
      <div className="relative aspect-3/2 w-full shrink-0 overflow-hidden bg-chip">
        {pet.photoUrl ? (
          <Image
            src={pet.photoUrl}
            alt={pet.breed ? `${pet.name}, ${pet.breed}` : pet.name}
            fill
            sizes="(min-width: 1280px) 360px, (min-width: 768px) 45vw, 100vw"
            unoptimized={!pet.photoUrl.startsWith("/")}
            className="object-cover"
          />
        ) : (
          <div className="flex h-full flex-col items-center justify-center gap-2 px-4 text-center">
            <PawPrint
              aria-hidden="true"
              className="size-10 text-primary-600/50"
            />
            <p className="text-note text-secondary">Foto no disponible</p>
          </div>
        )}

        <Badge className="absolute left-4 top-4">
          <PawPrint aria-hidden="true" className="size-3.5" />
          {PET_SPECIES_LABELS[pet.species]}
        </Badge>
      </div>

      <div className="flex flex-1 flex-col gap-3 p-4 xl:p-5">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <h3 className="text-service-name font-bold text-ink">{pet.name}</h3>
          <Badge type="success" showIndicator>
            Activa
          </Badge>
        </div>

        <p className="text-control-sm text-secondary">
          {breedLabel} · {formatPetAge(pet)}
        </p>

        {pet.createdAt ? (
          <p className="flex items-center gap-1.5 text-note text-secondary">
            <CalendarDays
              aria-hidden="true"
              className="size-4 shrink-0 text-primary-600"
            />
            <span>Registrado el {formatRegisteredAt(pet.createdAt)}</span>
          </p>
        ) : null}

        <div className="mt-auto flex items-center gap-5 border-t border-border pt-3">
          <button
            type="button"
            onClick={() => onEdit?.(pet)}
            disabled={deleting}
            aria-label={`Editar a ${pet.name}`}
            className="text-note font-bold text-primary-600 transition-colors hover:text-primary-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Editar
          </button>
          <button
            type="button"
            onClick={() => onDelete?.(pet)}
            disabled={deleting}
            aria-label={`Eliminar a ${pet.name}`}
            aria-busy={deleting || undefined}
            className="text-note font-bold text-accent-strong transition-colors hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent-strong disabled:cursor-not-allowed disabled:opacity-50"
          >
            {deleting ? "Eliminando…" : "Eliminar"}
          </button>
        </div>
      </div>
    </article>
  );
}
