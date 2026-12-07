"use client";

import { useEffect, useMemo, useRef, useState, type FormEvent } from "react";
import { useSearchParams } from "next/navigation";
import RequestServiceEmpty from "@/components/request-service/RequestServiceEmpty/RequestServiceEmpty";
import ServiceRequestForm from "@/components/request-service/ServiceRequestForm/ServiceRequestForm";
import ServiceRequestSummary from "@/components/request-service/ServiceRequestSummary/ServiceRequestSummary";
import RequestNextSteps from "@/components/request-service/RequestNextSteps/RequestNextSteps";
import {
  MAX_REQUEST_NOTES,
  formatRequestDateTime,
  formatRequestDate,
  formatRequestTime,
  toRequestISODate,
  toScheduledAtISO,
  type RequestFormStatus,
  type ServiceRequestErrors,
  type ServiceRequestValues,
} from "@/lib/request-service";
import {
  ServiceRequestsApiError,
  createServiceRequest,
  fetchProviders,
  fetchServices,
  isAbortError,
  type ProviderCatalogItem,
  type ServiceCatalogItem,
  type ServiceRequestDto,
} from "@/lib/service-requests-api";
import type { SelectOption } from "@/components/ui/Select";
import { usePets } from "@/lib/use-pets";

const OBJECT_ID_PATTERN = /^[0-9a-f]{24}$/i;

function toErrorMessage(cause: unknown): string {
  if (cause instanceof ServiceRequestsApiError) return cause.message;

  return "No pudimos completar la operación. Inténtalo de nuevo.";
}

/**
 * Estado y composición de Solicitar Servicio: formulario (izquierda) y resumen
 * + "¿Qué pasa después?" (derecha) dentro de un único `<form>`, para que el
 * botón del resumen sea el `submit` y el resumen se actualice con cada cambio.
 *
 * Fuentes de datos reales: mascotas de `GET /api/pets` (`usePets`), catálogo
 * de `GET /api/services`, proveedores de `GET /api/providers?serviceId=...` y
 * creación con `POST /api/service-requests`. El formulario solo maneja IDs de
 * MongoDB; los nombres se usan exclusivamente como etiquetas.
 *
 * Preselección por URL: `?serviceId=&providerId=` transporta las decisiones
 * previas del catálogo/detalle. Ambos parámetros son solo un estado inicial
 * de la UI: se aplican únicamente si son ObjectIds presentes en los catálogos
 * activos (lo que también verifica que el proveedor ofrece el servicio) y si
 * el usuario aún no eligió; el POST siempre envía los IDs del estado ya
 * validado y el backend revalida todo. Sin parámetros, la página funciona como
 * ruta de entrada directa con selección manual.
 */
export default function RequestServiceView() {
  const searchParams = useSearchParams();
  const requestedServiceId = searchParams.get("serviceId");
  const requestedProviderId = searchParams.get("providerId");
  const {
    pets,
    loading: petsLoading,
    error: petsError,
    reload: reloadPets,
  } = usePets();

  const [services, setServices] = useState<ServiceCatalogItem[]>([]);
  const [servicesLoading, setServicesLoading] = useState(true);
  const [servicesError, setServicesError] = useState<string | null>(null);
  const [servicesAttempt, setServicesAttempt] = useState(0);

  const [providers, setProviders] = useState<ProviderCatalogItem[]>([]);
  const [providersLoading, setProvidersLoading] = useState(false);
  const [providersError, setProvidersError] = useState<string | null>(null);
  const [providersAttempt, setProvidersAttempt] = useState(0);

  const [values, setValues] = useState<ServiceRequestValues>({
    petId: "",
    serviceId: "",
    providerId: "",
    date: "",
    time: "",
    notes: "",
  });
  const [errors, setErrors] = useState<ServiceRequestErrors>({});
  const [status, setStatus] = useState<RequestFormStatus>("draft");
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [createdRequest, setCreatedRequest] =
    useState<ServiceRequestDto | null>(null);

  const submittingRef = useRef(false);
  const valuesRef = useRef(values);

  useEffect(() => {
    valuesRef.current = values;
  }, [values]);

  /* Catálogo de servicios: carga inicial y reintento explícito. Los estados de
     carga se activan en el manejador del reintento, no en el cuerpo del
     efecto. `?serviceId=` solo se aplica si es un ObjectId presente en el
     catálogo y el usuario aún no eligió un servicio. */
  useEffect(() => {
    const controller = new AbortController();

    fetchServices(controller.signal)
      .then((list) => {
        if (controller.signal.aborted) return;

        setServices(list);

        if (
          requestedServiceId &&
          OBJECT_ID_PATTERN.test(requestedServiceId) &&
          list.some((service) => service.id === requestedServiceId) &&
          valuesRef.current.serviceId === ""
        ) {
          setValues((current) =>
            current.serviceId === ""
              ? { ...current, serviceId: requestedServiceId }
              : current
          );
          setProviders([]);
          setProvidersLoading(true);
          setProvidersError(null);
        }
      })
      .catch((cause) => {
        if (!controller.signal.aborted && !isAbortError(cause)) {
          setServicesError(toErrorMessage(cause));
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setServicesLoading(false);
      });

    return () => controller.abort();
  }, [servicesAttempt, requestedServiceId]);

  /* Proveedores del servicio seleccionado; una nueva selección cancela la
     petición anterior. Los estados de carga y el proveedor anterior se
     limpian en `handleChange`/`retryProviders`.
     Preselección: `?providerId=` solo se aplica mientras el servicio siga
     siendo el de la URL y el proveedor pertenezca a la lista (un proveedor
     inactivo, con relación desactivada o de otro servicio se ignora). Si no
     aplica, se conserva la auto-selección cuando hay un único proveedor. */
  useEffect(() => {
    const serviceId = values.serviceId;

    if (!serviceId) return;

    const controller = new AbortController();

    fetchProviders(serviceId, controller.signal)
      .then((list) => {
        if (controller.signal.aborted) return;

        setProviders(list);

        const urlProviderId =
          requestedProviderId !== null && serviceId === requestedServiceId
            ? requestedProviderId
            : null;

        const preselectedProviderId =
          urlProviderId !== null &&
          list.some((provider) => provider.id === urlProviderId)
            ? urlProviderId
            : list.length === 1
              ? list[0].id
              : null;

        if (preselectedProviderId !== null) {
          setValues((current) =>
            current.serviceId === serviceId && current.providerId === ""
              ? { ...current, providerId: preselectedProviderId }
              : current
          );
        }
      })
      .catch((cause) => {
        if (!controller.signal.aborted && !isAbortError(cause)) {
          setProvidersError(toErrorMessage(cause));
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) setProvidersLoading(false);
      });

    return () => controller.abort();
  }, [values.serviceId, providersAttempt, requestedServiceId, requestedProviderId]);

  const retryServices = () => {
    setServices([]);
    setServicesLoading(true);
    setServicesError(null);
    setServicesAttempt((attempt) => attempt + 1);
  };

  const retryProviders = () => {
    if (!values.serviceId) return;

    setProviders([]);
    setProvidersLoading(true);
    setProvidersError(null);
    setProvidersAttempt((attempt) => attempt + 1);
  };

  /* La primera mascota se propone por defecto, pero la selección siempre se
     identifica por `id`; si la mascota ya no existe se cae a la primera. */
  const effectivePetId = pets.some((pet) => pet.id === values.petId)
    ? values.petId
    : (pets[0]?.id ?? "");

  const formValues: ServiceRequestValues = {
    ...values,
    petId: effectivePetId,
  };

  const selectedPet = pets.find((pet) => pet.id === effectivePetId);
  const selectedService = services.find(
    (service) => service.id === values.serviceId
  );
  const selectedProvider = providers.find(
    (provider) => provider.id === values.providerId
  );

  const petOptions = useMemo<SelectOption[]>(
    () =>
      pets.map((pet) => ({
        value: pet.id,
        label: pet.breed ? `${pet.name} · ${pet.breed}` : pet.name,
      })),
    [pets]
  );

  const serviceOptions = useMemo<SelectOption[]>(
    () => services.map((service) => ({ value: service.id, label: service.name })),
    [services]
  );

  const providerOptions = useMemo<SelectOption[]>(
    () =>
      providers.map((provider) => ({
        value: provider.id,
        label: provider.businessName ?? provider.name,
      })),
    [providers]
  );

  const today = toRequestISODate(new Date());
  const dateTimeLabel = formatRequestDateTime(values.date, values.time);

  const catalogBlocked =
    servicesLoading ||
    Boolean(servicesError) ||
    petsLoading ||
    Boolean(petsError);
  const providersBlocked =
    providersLoading ||
    Boolean(providersError) ||
    (values.serviceId !== "" && providers.length === 0);
  const submitDisabled = catalogBlocked || providersBlocked;

  const handleChange = (patch: Partial<ServiceRequestValues>) => {
    const serviceChanged =
      patch.serviceId !== undefined && patch.serviceId !== values.serviceId;

    setValues((current) => {
      const next = { ...current, ...patch };

      if (
        patch.serviceId !== undefined &&
        patch.serviceId !== current.serviceId
      ) {
        next.providerId = "";
      }

      return next;
    });

    if (serviceChanged) {
      setProviders([]);
      setProvidersLoading(patch.serviceId !== "");
      setProvidersError(null);
    }

    setErrors((current) => {
      if (Object.keys(current).length === 0) return current;

      const next = { ...current };
      if (patch.petId !== undefined) next.pet = undefined;
      if (patch.serviceId !== undefined) {
        next.service = undefined;
        next.provider = undefined;
      }
      if (patch.providerId !== undefined) next.provider = undefined;
      if (patch.date !== undefined) next.date = undefined;
      if (patch.time !== undefined) next.time = undefined;
      if (patch.notes !== undefined) next.notes = undefined;
      return next;
    });

    if (status !== "submitting" && status !== "draft") {
      setStatus("draft");
      setSubmitError(null);
      setCreatedRequest(null);
    }
  };

  const validate = (): ServiceRequestErrors => {
    const next: ServiceRequestErrors = {};

    if (!selectedPet) {
      next.pet = "Selecciona una mascota.";
    }
    if (!selectedService) {
      next.service = "Selecciona un servicio.";
    }
    if (providersLoading) {
      next.provider = "Espera a que terminen de cargar los proveedores.";
    } else if (!selectedProvider) {
      next.provider =
        values.serviceId !== "" && providers.length === 0
          ? "Este servicio no tiene proveedores disponibles."
          : "Selecciona un proveedor.";
    }
    if (!formatRequestDate(values.date)) {
      next.date = "Selecciona una fecha válida.";
    } else if (values.date < today) {
      next.date = "La fecha no puede ser anterior a hoy.";
    }
    if (!formatRequestTime(values.time)) {
      next.time = "Selecciona una hora válida.";
    }
    if (values.notes.trim().length > MAX_REQUEST_NOTES) {
      next.notes = `Las notas no pueden superar ${MAX_REQUEST_NOTES} caracteres.`;
    }

    return next;
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (submittingRef.current || status === "submitting" || status === "submitted") {
      return;
    }

    if (catalogBlocked) {
      setStatus("error");
      setSubmitError(
        servicesError
          ? "No se pudo cargar el catálogo de servicios. Inténtalo de nuevo."
          : "No se pudieron cargar tus mascotas. Inténtalo de nuevo."
      );
      return;
    }

    const nextErrors = validate();
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    if (!selectedPet || !selectedService || !selectedProvider) return;

    const scheduledAt = toScheduledAtISO(values.date, values.time);
    if (!scheduledAt) {
      setErrors((current) => ({
        ...current,
        date: "Selecciona una fecha válida.",
        time: "Selecciona una hora válida.",
      }));
      return;
    }

    const trimmedNotes = values.notes.trim();
    const input = {
      petId: selectedPet.id,
      serviceId: selectedService.id,
      providerId: selectedProvider.id,
      scheduledAt,
      ...(trimmedNotes !== "" ? { notes: trimmedNotes } : {}),
    };

    submittingRef.current = true;
    setStatus("submitting");
    setSubmitError(null);

    try {
      const created = await createServiceRequest(input);

      setCreatedRequest(created);
      setStatus("submitted");
    } catch (cause) {
      setStatus("error");
      setSubmitError(toErrorMessage(cause));
    } finally {
      submittingRef.current = false;
    }
  };

  if (!petsLoading && !petsError && pets.length === 0) {
    return <RequestServiceEmpty />;
  }

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      aria-label="Solicitud de servicio"
      className="grid min-w-0 grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_400px] xl:items-start"
    >
      <ServiceRequestForm
        status={status}
        values={formValues}
        errors={errors}
        petOptions={petOptions}
        serviceOptions={serviceOptions}
        providerOptions={providerOptions}
        selectedPet={selectedPet}
        selectedService={selectedService}
        servicesLoading={servicesLoading}
        servicesError={servicesError}
        providersLoading={providersLoading}
        providersError={providersError}
        petsLoading={petsLoading}
        petsError={petsError}
        submitError={submitError}
        createdRequestId={createdRequest?.id}
        onRetryServices={retryServices}
        onRetryProviders={retryProviders}
        onRetryPets={() => void reloadPets()}
        onChange={handleChange}
      />

      <div className="flex min-w-0 flex-col gap-6">
        <ServiceRequestSummary
          status={status}
          pet={selectedPet}
          service={selectedService}
          provider={selectedProvider}
          dateTimeLabel={dateTimeLabel}
          submitDisabled={submitDisabled}
          createdRequestId={createdRequest?.id}
        />
        <RequestNextSteps />
      </div>
    </form>
  );
}
