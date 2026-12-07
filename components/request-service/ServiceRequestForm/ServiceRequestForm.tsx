"use client";

import Image from "next/image";
import Badge, { type BadgeType } from "@/components/ui/Badge";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import Select, { type SelectOption } from "@/components/ui/Select";
import Check from "@/components/icons/check";
import PawPrint from "@/components/icons/paw-print";
import ShieldCheck from "@/components/icons/shield-check";
import { describePet, type Pet } from "@/lib/pets";
import {
  MAX_REQUEST_NOTES,
  type RequestFormStatus,
  type ServiceRequestErrors,
  type ServiceRequestValues,
} from "@/lib/request-service";
import type { ServiceCatalogItem } from "@/lib/service-requests-api";

interface StatusConfig {
  label: string;
  type?: BadgeType;
}

/**
 * Estado del formulario → variante existente del Badge (§5.7):
 * `draft` gris, `submitting` azul, `submitted` verde y `error` cálido.
 */
const STATUS_CONFIG: Record<RequestFormStatus, StatusConfig> = {
  draft: { label: "Sin enviar", type: "disabled" },
  submitting: { label: "Enviando…", type: "review" },
  submitted: { label: "Enviada", type: "success" },
  error: { label: "No se pudo enviar", type: "canceled" },
};

const ERROR_BANNER_CLASSES =
  "flex flex-col items-start gap-3 rounded-input border border-accent bg-accent-soft px-3.5 py-2.5 text-note text-accent-strong";

export interface ServiceRequestFormProps {
  status: RequestFormStatus;
  values: ServiceRequestValues;
  errors: ServiceRequestErrors;
  /** Mascotas del usuario autenticado, identificadas por `id`. */
  petOptions: readonly SelectOption[];
  /** Servicios activos de `GET /api/services`. */
  serviceOptions: readonly SelectOption[];
  /** Proveedores activos del servicio seleccionado. */
  providerOptions: readonly SelectOption[];
  selectedPet?: Pet;
  selectedService?: ServiceCatalogItem;
  servicesLoading: boolean;
  servicesError: string | null;
  providersLoading: boolean;
  providersError: string | null;
  petsLoading: boolean;
  petsError: string | null;
  submitError: string | null;
  createdRequestId?: string;
  onRetryServices: () => void;
  onRetryProviders: () => void;
  onRetryPets: () => void;
  onChange: (patch: Partial<ServiceRequestValues>) => void;
}

/**
 * Card "Detalles del servicio" con el formulario de la solicitud.
 *
 * Reutiliza `Select`, `Input` y `Badge` del UI Kit y mantiene el estado en
 * `RequestServiceView` (componente controlado). Los selectores trabajan con
 * IDs reales; los nombres nunca identifican una mascota, servicio o proveedor.
 */
export default function ServiceRequestForm({
  status,
  values,
  errors,
  petOptions,
  serviceOptions,
  providerOptions,
  selectedPet,
  selectedService,
  servicesLoading,
  servicesError,
  providersLoading,
  providersError,
  petsLoading,
  petsError,
  submitError,
  createdRequestId,
  onRetryServices,
  onRetryProviders,
  onRetryPets,
  onChange,
}: ServiceRequestFormProps) {
  const statusConfig = STATUS_CONFIG[status];
  const notesPlaceholder = selectedPet
    ? `Revisión anual de ${selectedPet.name}. Llevaré su cartilla de vacunación actualizada.`
    : "Cuéntale al proveedor lo que necesite saber sobre tu mascota.";

  const servicePlaceholder = servicesLoading
    ? "Cargando servicios…"
    : servicesError
      ? "No se pudieron cargar los servicios"
      : "Elige un servicio";

  const providerPlaceholder = !values.serviceId
    ? "Elige primero un servicio"
    : providersLoading
      ? "Cargando proveedores…"
      : providersError
        ? "No se pudieron cargar los proveedores"
        : providerOptions.length === 0
          ? "Sin proveedores disponibles"
          : "Elige un proveedor";

  return (
    <section
      aria-labelledby="request-form-title"
      className="flex min-w-0 flex-col gap-5 rounded-card-lg border border-border bg-surface p-5 shadow-card xl:p-6"
    >
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-1">
          <h2
            id="request-form-title"
            className="text-form-title font-bold text-primary-500"
          >
            Detalles del servicio
          </h2>
          <p className="text-control-sm text-secondary">
            Completa los datos para preparar tu solicitud.
          </p>
        </div>

        <Badge
          type={statusConfig.type}
          showIndicator={status === "submitting"}
        >
          {statusConfig.label}
        </Badge>
      </header>

      {servicesError ? (
        <div role="alert" className={ERROR_BANNER_CLASSES}>
          <p>{servicesError}</p>
          <Button
            type="secondary"
            label="Reintentar catálogo"
            onClick={onRetryServices}
          />
        </div>
      ) : null}

      {petsError ? (
        <div role="alert" className={ERROR_BANNER_CLASSES}>
          <p>{petsError}</p>
          <Button
            type="secondary"
            label="Reintentar mascotas"
            onClick={onRetryPets}
          />
        </div>
      ) : null}

      {submitError ? (
        <div role="alert" className={ERROR_BANNER_CLASSES}>
          <p>{submitError}</p>
        </div>
      ) : null}

      {status === "submitted" ? (
        <div
          role="status"
          className="flex items-start gap-3 rounded-card border border-border bg-chip p-4"
        >
          <Check
            aria-hidden="true"
            className="mt-0.5 size-5 shrink-0 text-primary-600"
          />
          <div className="flex min-w-0 flex-col gap-1">
            <p className="text-control-sm font-bold text-primary-500">
              Tu solicitud fue enviada
            </p>
            <p className="text-note text-secondary">
              Quedará pendiente hasta que el proveedor la confirme.
              {createdRequestId
                ? ` Número de solicitud: ${createdRequestId}.`
                : ""}
            </p>
          </div>
        </div>
      ) : null}

      <div className="flex flex-col gap-4">
        <div className="flex flex-col gap-2">
          <Select
            label="Seleccionar Mascota"
            options={petOptions}
            value={values.petId}
            onChange={(petId) => onChange({ petId })}
            placeholder={petsLoading ? "Cargando mascotas…" : "Elige una mascota"}
            error={errors.pet}
            required
            disabled={petsLoading || petOptions.length === 0}
          />

          {selectedPet ? (
            <div className="flex items-center gap-3 rounded-card border border-border bg-surface-muted p-3">
              {selectedPet.photoUrl ? (
                <Image
                  src={selectedPet.photoUrl}
                  alt={
                    selectedPet.breed
                      ? `${selectedPet.name}, ${selectedPet.breed}`
                      : selectedPet.name
                  }
                  width={96}
                  height={96}
                  sizes="48px"
                  unoptimized={!selectedPet.photoUrl.startsWith("/")}
                  className="size-12 shrink-0 rounded-full object-cover"
                />
              ) : (
                <span
                  aria-hidden="true"
                  className="flex size-12 shrink-0 items-center justify-center rounded-full bg-chip text-primary-600"
                >
                  <PawPrint className="size-5" />
                </span>
              )}
              <div className="flex min-w-0 flex-col">
                <p className="truncate text-control-sm font-bold text-body">
                  {selectedPet.name}
                </p>
                <p className="truncate text-note text-secondary">
                  {describePet(selectedPet)}
                </p>
              </div>
            </div>
          ) : null}
        </div>

        <div className="flex flex-col gap-2">
          <Select
            label="Seleccionar Servicio"
            options={serviceOptions}
            value={values.serviceId}
            onChange={(serviceId) => onChange({ serviceId })}
            placeholder={servicePlaceholder}
            error={errors.service}
            required
            disabled={
              servicesLoading || Boolean(servicesError) || serviceOptions.length === 0
            }
          />

          {selectedService?.description ? (
            <p className="text-support text-secondary">
              {selectedService.description}
            </p>
          ) : null}
        </div>

        <div className="flex flex-col gap-2">
          <Select
            label="Seleccionar Proveedor"
            options={providerOptions}
            value={values.providerId}
            onChange={(providerId) => onChange({ providerId })}
            placeholder={providerPlaceholder}
            error={errors.provider}
            required
            disabled={
              !values.serviceId ||
              providersLoading ||
              Boolean(providersError) ||
              providerOptions.length === 0
            }
          />

          {providersLoading ? (
            <p className="text-support text-secondary" aria-live="polite">
              Cargando proveedores del servicio…
            </p>
          ) : null}

          {providersError ? (
            <div role="alert" className={ERROR_BANNER_CLASSES}>
              <p>{providersError}</p>
              <Button
                type="secondary"
                label="Reintentar proveedores"
                onClick={onRetryProviders}
              />
            </div>
          ) : null}

          {!providersLoading &&
          !providersError &&
          values.serviceId !== "" &&
          providerOptions.length === 0 ? (
            <p className="text-support text-secondary">
              Este servicio no tiene proveedores disponibles. Elige otro
              servicio para continuar.
            </p>
          ) : null}
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Input
            label="Fecha"
            type="date"
            value={values.date}
            onChange={(date) => onChange({ date })}
            error={errors.date}
            required
          />

          <Input
            label="Hora"
            type="time"
            value={values.time}
            onChange={(time) => onChange({ time })}
            error={errors.time}
            required
          />
        </div>

        <Input
          label="Notas para el proveedor (opcional)"
          placeholder={notesPlaceholder}
          value={values.notes}
          onChange={(notes) => onChange({ notes })}
          error={errors.notes}
          hint={
            <span aria-live="polite">
              {values.notes.length} / {MAX_REQUEST_NOTES} caracteres
            </span>
          }
          maxLength={MAX_REQUEST_NOTES}
          textarea
        />

        <p className="flex items-start gap-2 border-t border-border pt-4 text-note text-secondary">
          <ShieldCheck
            aria-hidden="true"
            className="mt-0.5 size-4 shrink-0 text-primary-600"
          />
          Tus datos solo se compartirán con el proveedor del servicio.
        </p>
      </div>
    </section>
  );
}
