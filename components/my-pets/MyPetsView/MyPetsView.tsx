"use client";

import { useCallback, useState } from "react";
import AddPetModal from "@/components/my-pets/AddPetModal/AddPetModal";
import MyPetsHeader from "@/components/my-pets/MyPetsHeader/MyPetsHeader";
import MyPetsStats from "@/components/my-pets/MyPetsStats/MyPetsStats";
import PetList from "@/components/my-pets/PetList/PetList";
import PetWellbeingCard from "@/components/my-pets/PetWellbeingCard/PetWellbeingCard";
import UpcomingRequest from "@/components/my-pets/UpcomingRequest/UpcomingRequest";
import Button from "@/components/ui/Button";
import type { Pet } from "@/lib/pets";
import { deletePet, PetsApiError } from "@/lib/pets-api";
import { usePets } from "@/lib/use-pets";

/**
 * Composición cliente de Mis Mascotas.
 *
 * Mantiene una única instancia de `AddPetModal` para crear y editar, y lee las
 * mascotas del usuario autenticado con `usePets` (`GET /api/pets`, sesión
 * HTTP-only). Crear y editar los resuelve el modal contra la API y `onSaved`
 * refresca la lista; eliminar se conecta aquí con `DELETE /api/pets/[id]`
 * (soft delete en el servidor). La página sigue siendo un Server Component con
 * `metadata`.
 */
export default function MyPetsView() {
  const { pets, loading, error, reload } = usePets();
  const [modalOpen, setModalOpen] = useState(false);
  const [editingPet, setEditingPet] = useState<Pet | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const hasPets = pets.length > 0;

  const openCreate = () => {
    setEditingPet(null);
    setActionError(null);
    setModalOpen(true);
  };

  const openEdit = (pet: Pet) => {
    setEditingPet(pet);
    setActionError(null);
    setModalOpen(true);
  };

  const closeModal = () => {
    setModalOpen(false);
    setEditingPet(null);
  };

  const handleSaved = useCallback(async () => {
    await reload();
    setActionError(null);
  }, [reload]);

  const handleDelete = async (pet: Pet) => {
    if (deletingId !== null) return;

    setActionError(null);
    setDeletingId(pet.id);

    try {
      await deletePet(pet.id);
      await reload();
    } catch (cause) {
      /* Un 404 significa que la mascota ya no existe (o es de otra cuenta):
         la lista se refresca en lugar de mostrar un error de eliminación. */
      if (cause instanceof PetsApiError && cause.status === 404) {
        await reload();
      } else {
        setActionError(
          cause instanceof Error
            ? cause.message
            : "No pudimos eliminar la mascota. Inténtalo de nuevo.",
        );
      }
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <>
      <div className="flex flex-col gap-6 xl:gap-8">
        <MyPetsHeader onAddPet={openCreate} />

        {loading ? (
          <section
            aria-busy="true"
            className="rounded-card border border-border bg-surface p-6 shadow-card"
          >
            <p role="status" className="text-description text-secondary">
              Cargando tus mascotas…
            </p>
          </section>
        ) : error && !hasPets ? (
          <section
            role="alert"
            className="flex flex-col items-start gap-3 rounded-card border border-accent bg-surface p-6 shadow-card"
          >
            <h2 className="text-form-title text-primary-500">
              No pudimos cargar tus mascotas
            </h2>
            <p className="text-description text-secondary">{error}</p>
            <Button
              type="secondary"
              label="Reintentar"
              onClick={() => void reload()}
            />
          </section>
        ) : (
          <>
            {hasPets ? <MyPetsStats petCount={pets.length} /> : null}

            {error || actionError ? (
              <div
                role="alert"
                className="flex flex-wrap items-center justify-between gap-3 rounded-card border border-accent bg-accent-warm p-4"
              >
                <p className="text-note text-accent-strong">
                  {error ?? actionError}
                </p>
                {error ? (
                  <Button
                    type="secondary"
                    label="Reintentar"
                    onClick={() => void reload()}
                    className="shrink-0"
                  />
                ) : null}
              </div>
            ) : null}

            <PetList
              pets={pets}
              onAddPet={openCreate}
              onEditPet={openEdit}
              onDeletePet={(pet) => void handleDelete(pet)}
              deletingId={deletingId}
            />

            {hasPets ? (
              <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,2fr)_minmax(0,1fr)] xl:gap-5">
                <UpcomingRequest />
                <PetWellbeingCard />
              </div>
            ) : null}
          </>
        )}
      </div>

      <AddPetModal
        key={editingPet?.id ?? "new"}
        open={modalOpen}
        pet={editingPet}
        onClose={closeModal}
        onSaved={handleSaved}
      />
    </>
  );
}
