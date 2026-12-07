"use client";

import Image from "next/image";
import Link from "next/link";
import Button from "@/components/ui/Button";
import ChevronRight from "@/components/icons/chevron-right";
import PawPrint from "@/components/icons/paw-print";
import Plus from "@/components/icons/plus";
import DashboardSectionHeader from "@/components/dashboard/DashboardSectionHeader/DashboardSectionHeader";
import WeeklyTip from "@/components/dashboard/WeeklyTip/WeeklyTip";
import { describePet, PET_SPECIES_LABELS } from "@/lib/pets";
import { usePets } from "@/lib/use-pets";

/**
 * Mis mascotas (columna derecha del Dashboard): encabezado FAMILIA / Mis
 * mascotas con botón de agregar, lista de las mascotas del usuario
 * autenticado y el consejo de la semana.
 *
 * Las mascotas llegan de `/api/pets` mediante `usePets` (la sesión HTTP-only
 * identifica al propietario), con estados de carga, error con reintento y
 * estado vacío. No hay datos de ejemplo: si la cuenta no tiene mascotas, la
 * tarjeta lo dice y enlaza a `/my-pets` para registrar la primera.
 *
 * Cada fila conserva el patrón de tarjeta pequeña del design system (borde
 * `#dce7e3`, radio 16) con imagen circular, nombre, raza/edad declaradas y
 * chip de especie. No implementa CRUD: la gestión vive en `/my-pets`.
 */
export default function MyPets() {
  const { pets, loading, error, reload } = usePets();

  return (
    <section className="flex flex-col gap-5 rounded-card-lg border border-border bg-surface p-6 shadow-card">
      <DashboardSectionHeader
        eyebrow="FAMILIA"
        title="Mis mascotas"
        action={
          <Button
            type="secondary"
            showText={false}
            label="Agregar mascota"
            href="/my-pets"
            className="h-10 w-10 px-0"
            leftIcon={<Plus aria-hidden="true" className="size-5" />}
          />
        }
      />

      {loading ? (
        <p
          role="status"
          className="rounded-card border border-border p-4 text-note text-secondary"
        >
          Cargando tus mascotas…
        </p>
      ) : error ? (
        <div
          role="alert"
          className="flex flex-col items-start gap-3 rounded-card border border-accent bg-accent-warm p-4"
        >
          <p className="text-note text-accent-strong">{error}</p>
          <Button
            type="secondary"
            label="Reintentar"
            onClick={() => void reload()}
          />
        </div>
      ) : pets.length === 0 ? (
        <div className="flex flex-col items-start gap-3 rounded-card border border-border p-4">
          <p className="text-nav font-bold text-primary-500">
            Aún no has registrado mascotas
          </p>
          <p className="text-note text-secondary">
            Agrega a tu primera mascota y ten toda su información en un solo
            lugar.
          </p>
          <Button type="secondary" label="Agregar mascota" href="/my-pets" />
        </div>
      ) : (
        <ul className="flex flex-col gap-3">
          {pets.map((pet) => (
            <li key={pet.id}>
              <Link
                href="/my-pets"
                className="flex items-center gap-3 rounded-card border border-border p-3 transition-colors hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600"
              >
                {pet.photoUrl ? (
                  <Image
                    src={pet.photoUrl}
                    alt={pet.breed ? `${pet.name}, ${pet.breed}` : pet.name}
                    width={96}
                    height={96}
                    sizes="48px"
                    unoptimized={!pet.photoUrl.startsWith("/")}
                    className="size-12 shrink-0 rounded-2xl object-cover"
                  />
                ) : (
                  <span className="flex size-12 shrink-0 items-center justify-center rounded-2xl bg-chip text-primary-600">
                    <PawPrint aria-hidden="true" className="size-5" />
                  </span>
                )}

                <div className="flex min-w-0 flex-1 flex-col gap-1">
                  <p className="truncate text-nav font-bold text-primary-500">
                    {pet.name}
                  </p>
                  <p className="truncate text-note text-secondary">
                    {describePet(pet)}
                  </p>
                  <span className="w-fit rounded-full bg-chip px-2 py-0.5 text-note font-bold text-primary-600">
                    {PET_SPECIES_LABELS[pet.species]}
                  </span>
                </div>

                <ChevronRight
                  aria-hidden="true"
                  className="size-4 shrink-0 text-secondary"
                />
              </Link>
            </li>
          ))}
        </ul>
      )}

      <WeeklyTip />
    </section>
  );
}
