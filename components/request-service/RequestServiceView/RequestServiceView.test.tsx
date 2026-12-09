// @vitest-environment jsdom
import { cleanup, configure, fireEvent, render, screen, waitFor } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import userEvent from "@testing-library/user-event";
import { createElement } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

configure({ asyncUtilTimeout: 10000 });
vi.setConfig({ testTimeout: 30000 });

const mocks = vi.hoisted(() => ({
  usePets: vi.fn(),
  fetchServices: vi.fn(),
  fetchProviders: vi.fn(),
  createServiceRequest: vi.fn(),
  search: "",
}));

vi.mock("next/navigation", () => ({
  useSearchParams: () => new URLSearchParams(mocks.search),
}));
vi.mock("@/lib/use-pets", () => ({ usePets: mocks.usePets }));
vi.mock("@/lib/service-requests-api", () => {
  class ServiceRequestsApiError extends Error {
    status: number;
    constructor(message: string, status = 500) {
      super(message);
      this.status = status;
    }
  }
  return {
    ServiceRequestsApiError,
    fetchServices: mocks.fetchServices,
    fetchProviders: mocks.fetchProviders,
    createServiceRequest: mocks.createServiceRequest,
    isAbortError: (cause: unknown) =>
      cause instanceof DOMException && cause.name === "AbortError",
  };
});

vi.mock("@/components/request-service/RequestServiceEmpty/RequestServiceEmpty", () => ({
  default: () => <div>No tienes mascotas registradas.</div>,
}));

vi.mock(
  "@/components/request-service/ServiceRequestForm/ServiceRequestForm",
  () => ({
    default: ({
      status,
      values,
      errors,
      petOptions,
      serviceOptions,
      providerOptions,
      servicesLoading,
      servicesError,
      providersLoading,
      providersError,
      petsError,
      submitError,
      onRetryServices,
      onRetryProviders,
      onRetryPets,
      onChange,
    }: {
      status: string;
      values: Record<string, string>;
      errors: Record<string, string | undefined>;
      petOptions: Array<{ value: string; label: string }>;
      serviceOptions: Array<{ value: string; label: string }>;
      providerOptions: Array<{ value: string; label: string }>;
      servicesLoading: boolean;
      servicesError: string | null;
      providersLoading: boolean;
      providersError: string | null;
      petsError: string | null;
      submitError: string | null;
      onRetryServices: () => void;
      onRetryProviders: () => void;
      onRetryPets: () => void;
      onChange: (patch: Record<string, string>) => void;
    }) => (
      <section>
        <p>Form status: {status}</p>
        {servicesLoading ? <p role="status">Loading services</p> : null}
        {providersLoading ? <p role="status">Loading providers</p> : null}
        {servicesError ? <p role="alert">{servicesError}</p> : null}
        {providersError ? <p role="alert">{providersError}</p> : null}
        {petsError ? <p role="alert">{petsError}</p> : null}
        {submitError ? <p role="alert">{submitError}</p> : null}
        {Object.values(errors).filter(Boolean).map((error) => (
          <p role="alert" key={error}>{error}</p>
        ))}
        <label>
          Pet
          <select
            aria-label="Pet"
            value={values.petId}
            onChange={(event) => onChange({ petId: event.target.value })}
          >
            <option value="">Select pet</option>
            {petOptions.map((option) => (
              <option key={option.value} value={option.value}>{option.label}</option>
            ))}
          </select>
        </label>
        <label>
          Service
          <select
            aria-label="Service"
            value={values.serviceId}
            disabled={servicesLoading || Boolean(servicesError)}
            onChange={(event) => onChange({ serviceId: event.target.value })}
          >
            <option value="">Select service</option>
            {serviceOptions.map((option) => (
              <option key={option.value} value={option.value}>{option.label}</option>
            ))}
          </select>
        </label>
        <label>
          Provider
          <select
            aria-label="Provider"
            value={values.providerId}
            disabled={providersLoading || providerOptions.length === 0}
            onChange={(event) => onChange({ providerId: event.target.value })}
          >
            <option value="">Select provider</option>
            {providerOptions.map((option) => (
              <option key={option.value} value={option.value}>{option.label}</option>
            ))}
          </select>
        </label>
        <label>
          Date
          <input
            aria-label="Date"
            type="date"
            value={values.date}
            onChange={(event) => onChange({ date: event.target.value })}
          />
        </label>
        <label>
          Time
          <input
            aria-label="Time"
            type="time"
            value={values.time}
            onChange={(event) => onChange({ time: event.target.value })}
          />
        </label>
        <label>
          Notes
          <textarea
            aria-label="Notes"
            value={values.notes}
            onChange={(event) => onChange({ notes: event.target.value })}
          />
        </label>
        <button type="button" onClick={onRetryServices}>Retry services</button>
        <button type="button" onClick={onRetryProviders}>Retry providers</button>
        <button type="button" onClick={onRetryPets}>Retry pets</button>
      </section>
    ),
  })
);

vi.mock(
  "@/components/request-service/ServiceRequestSummary/ServiceRequestSummary",
  () => ({
    default: ({
      status,
      submitDisabled,
      createdRequestId,
    }: {
      status: string;
      submitDisabled: boolean;
      createdRequestId?: string;
    }) => (
      <aside>
        <p>Summary status: {status}</p>
        <button
          type="submit"
          disabled={submitDisabled || status === "submitting" || status === "submitted"}
        >
          Submit request
        </button>
        {createdRequestId
          ? createElement("a", { href: "/requests" }, "View requests")
          : null}
      </aside>
    ),
  })
);
vi.mock("@/components/request-service/RequestNextSteps/RequestNextSteps", () => ({
  default: () => <div>Next steps</div>,
}));

import RequestServiceView from "@/components/request-service/RequestServiceView/RequestServiceView";
import { ServiceRequestsApiError } from "@/lib/service-requests-api";
import type { Pet } from "@/lib/pets";
import * as requestServiceUtils from "@/lib/request-service";

const pet: Pet = {
  id: "pet-1",
  name: "Milo",
  species: "cat",
  breed: "Siamés",
  birthDate: "2020-01-01",
  gender: null,
  weight: 4.2,
  photoUrl: null,
  createdAt: "2024-01-01T00:00:00.000Z",
  updatedAt: "2024-01-01T00:00:00.000Z",
};
const service = {
  id: "service-1",
  name: "Consulta",
  description: "Consulta preventiva",
  category: "Veterinaria",
  durationMinutes: 45,
  price: 60000,
};
const provider = {
  id: "provider-1",
  name: "Clínica Huellas",
  businessName: "Huellas",
  description: "Atención veterinaria",
};
const created = {
  id: "request-1",
  userId: "user-1",
  petId: "pet-1",
  serviceId: "service-1",
  providerId: "provider-1",
  status: "pending" as const,
  createdAt: "2026-12-01T00:00:00.000Z",
  updatedAt: "2026-12-01T00:00:00.000Z",
};

function setPets({
  pets = [pet],
  loading = false,
  error = null,
  reload = vi.fn().mockResolvedValue(undefined),
}: {
  pets?: Pet[];
  loading?: boolean;
  error?: string | null;
  reload?: () => Promise<void>;
} = {}) {
  mocks.usePets.mockReturnValue({ pets, loading, error, reload });
  return reload;
}

function selectedValue(label: string) {
  return screen.getByLabelText<HTMLSelectElement>(label).value;
}

describe("RequestServiceView", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.search = "";
    setPets();
    mocks.fetchServices.mockResolvedValue([service]);
    mocks.fetchProviders.mockResolvedValue([provider]);
    mocks.createServiceRequest.mockResolvedValue(created);
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it("shows the no-pets state when the account has no pets", () => {
    setPets({ pets: [] });

    render(<RequestServiceView />);

    expect(screen.getByText("No tienes mascotas registradas.")).toBeTruthy();
  });

  it("loads catalog data, validates missing fields, and submits valid selections", async () => {
    const user = userEvent.setup();
    render(<RequestServiceView />);

    await waitFor(() =>
      expect(screen.getByRole("option", { name: "Consulta" })).toBeTruthy()
    );
    expect(selectedValue("Pet")).toBe("pet-1");

    await user.click(screen.getByRole("button", { name: "Submit request" }));
    expect(screen.getByText("Selecciona un servicio.")).toBeTruthy();
    expect(screen.getByText("Selecciona una fecha válida.")).toBeTruthy();
    expect(screen.getByText("Selecciona una hora válida.")).toBeTruthy();
    expect(mocks.createServiceRequest).not.toHaveBeenCalled();

    await user.selectOptions(screen.getByLabelText("Service"), "service-1");
    await waitFor(() =>
      expect(mocks.fetchProviders).toHaveBeenCalledWith(
        "service-1",
        expect.any(AbortSignal)
      )
    );
    await waitFor(() =>
      expect(selectedValue("Provider")).toBe("provider-1")
    );
    const future = new Date();
    future.setDate(future.getDate() + 2);
    const date = [
      future.getFullYear(),
      `${future.getMonth() + 1}`.padStart(2, "0"),
      `${future.getDate()}`.padStart(2, "0"),
    ].join("-");
    await user.type(screen.getByLabelText("Date"), date);
    await user.type(screen.getByLabelText("Time"), "10:30");
    await user.type(screen.getByLabelText("Notes"), "  Revisar vacuna  ");
    await user.click(screen.getByRole("button", { name: "Submit request" }));

    await waitFor(() => expect(mocks.createServiceRequest).toHaveBeenCalledOnce());
    expect(mocks.createServiceRequest).toHaveBeenCalledWith(
      expect.objectContaining({
        petId: "pet-1",
        serviceId: "service-1",
        providerId: "provider-1",
        notes: "Revisar vacuna",
      })
    );
    expect(screen.getByText("Form status: submitted")).toBeTruthy();
    expect(screen.getByRole("link", { name: "View requests" }).getAttribute("href")).toBe(
      "/requests"
    );
    fireEvent.submit(screen.getByRole("form", { name: "Solicitud de servicio" }));
    expect(mocks.createServiceRequest).toHaveBeenCalledOnce();
  });

  it("reports catalog and provider errors and retries their requests", async () => {
    const user = userEvent.setup();
    mocks.fetchServices
      .mockRejectedValueOnce(new ServiceRequestsApiError("Catálogo fuera de línea", 503))
      .mockResolvedValueOnce([service]);
    mocks.fetchProviders
      .mockRejectedValueOnce(new ServiceRequestsApiError("Sin proveedores", 503))
      .mockResolvedValueOnce([provider]);
    render(<RequestServiceView />);

    expect(await screen.findByText("Catálogo fuera de línea")).toBeTruthy();
    fireEvent.submit(screen.getByRole("form", { name: "Solicitud de servicio" }));
    expect(
      await screen.findByText(
        "No se pudo cargar el catálogo de servicios. Inténtalo de nuevo."
      )
    ).toBeTruthy();
    await user.click(screen.getByRole("button", { name: "Retry services" }));
    await waitFor(() => expect(screen.getByRole("option", { name: "Consulta" })).toBeTruthy());

    await user.selectOptions(screen.getByLabelText("Service"), "service-1");
    expect(await screen.findByText("Sin proveedores")).toBeTruthy();
    await user.click(screen.getByRole("button", { name: "Retry providers" }));
    await waitFor(() =>
      expect(selectedValue("Provider")).toBe("provider-1")
    );
  });

  it("uses the safe fallback for non-API errors and retries failed pet loading", async () => {
    const user = userEvent.setup();
    mocks.fetchServices.mockRejectedValueOnce(new Error("network down"));
    render(<RequestServiceView />);

    expect(
      await screen.findByText("No pudimos completar la operación. Inténtalo de nuevo.")
    ).toBeTruthy();
    await user.click(screen.getByRole("button", { name: "Retry services" }));
    await waitFor(() =>
      expect(screen.getByRole("option", { name: "Consulta" })).toBeTruthy()
    );

    const reload = vi.fn().mockResolvedValue(undefined);
    setPets({ pets: [pet], error: "No se cargaron las mascotas", reload });
    cleanup();
    render(<RequestServiceView />);
    await waitFor(() =>
      expect(screen.getByRole("option", { name: "Consulta" })).toBeTruthy()
    );
    fireEvent.submit(screen.getByRole("form", { name: "Solicitud de servicio" }));
    expect(
      await screen.findByText("No se pudieron cargar tus mascotas. Inténtalo de nuevo.")
    ).toBeTruthy();
    await user.click(screen.getByRole("button", { name: "Retry pets" }));
    expect(reload).toHaveBeenCalledOnce();
  });

  it("reports provider-loading, unavailable-provider, past-date, and note-length validation", async () => {
    const user = userEvent.setup();
    let resolveProviders!: (providers: typeof provider[]) => void;
    mocks.fetchProviders.mockReturnValue(
      new Promise<typeof provider[]>((resolve) => {
        resolveProviders = resolve;
      })
    );
    render(<RequestServiceView />);
    await waitFor(() =>
      expect(screen.getByRole("option", { name: "Consulta" })).toBeTruthy()
    );
    await user.selectOptions(screen.getByLabelText("Service"), "service-1");

    fireEvent.submit(screen.getByRole("form", { name: "Solicitud de servicio" }));
    expect(
      await screen.findByText("Espera a que terminen de cargar los proveedores.")
    ).toBeTruthy();
    resolveProviders([]);
    await waitFor(() => expect(mocks.fetchProviders).toHaveBeenCalledOnce());

    fireEvent.submit(screen.getByRole("form", { name: "Solicitud de servicio" }));
    expect(
      await screen.findByText("Este servicio no tiene proveedores disponibles.")
    ).toBeTruthy();

    await user.selectOptions(screen.getByLabelText("Service"), "");
    await user.clear(screen.getByLabelText("Date"));
    fireEvent.change(screen.getByLabelText("Date"), {
      target: { value: "2020-01-01" },
    });
    fireEvent.change(screen.getByLabelText("Notes"), {
      target: { value: "x".repeat(501) },
    });
    fireEvent.submit(screen.getByRole("form", { name: "Solicitud de servicio" }));
    expect(screen.getByText("La fecha no puede ser anterior a hoy.")).toBeTruthy();
    expect(
      screen.getByText("Las notas no pueden superar 500 caracteres.")
    ).toBeTruthy();
  });

  it("applies only valid URL preselection and ignores an unknown provider", async () => {
    const user = userEvent.setup();
    mocks.search =
      "?serviceId=aaaaaaaaaaaaaaaaaaaaaaaa&providerId=bbbbbbbbbbbbbbbbbbbbbbbb";
    mocks.fetchServices.mockResolvedValue([
      { ...service, id: "aaaaaaaaaaaaaaaaaaaaaaaa" },
    ]);
    mocks.fetchProviders.mockResolvedValue([
      { ...provider, id: "provider-1" },
      {
        ...provider,
        id: "provider-2",
        name: "Otra clínica",
        businessName: undefined,
      },
    ]);
    render(<RequestServiceView />);

    await waitFor(() =>
      expect(selectedValue("Service")).toBe(
        "aaaaaaaaaaaaaaaaaaaaaaaa"
      )
    );
    await waitFor(() =>
      expect(screen.getByRole("option", { name: "Otra clínica" })).toBeTruthy()
    );
    expect(selectedValue("Provider")).toBe("");
    await user.selectOptions(screen.getByLabelText("Provider"), "provider-2");
    expect(selectedValue("Provider")).toBe("provider-2");
  });

  it("preselects an active provider when both URL ids match active catalog data", async () => {
    mocks.search =
      "?serviceId=aaaaaaaaaaaaaaaaaaaaaaaa&providerId=bbbbbbbbbbbbbbbbbbbbbbbb";
    mocks.fetchServices.mockResolvedValue([
      { ...service, id: "aaaaaaaaaaaaaaaaaaaaaaaa" },
    ]);
    mocks.fetchProviders.mockResolvedValue([
      {
        ...provider,
        id: "bbbbbbbbbbbbbbbbbbbbbbbb",
      },
    ]);
    render(<RequestServiceView />);

    await waitFor(() =>
      expect(selectedValue("Service")).toBe(
        "aaaaaaaaaaaaaaaaaaaaaaaa"
      )
    );
    await waitFor(() =>
      expect(selectedValue("Provider")).toBe(
        "bbbbbbbbbbbbbbbbbbbbbbbb"
      )
    );
  });

  it("ignores malformed URL IDs and reports a null schedule conversion result", async () => {
    mocks.search = "?serviceId=bad&providerId=also-bad";
    render(<RequestServiceView />);
    await waitFor(() =>
      expect(screen.getByRole("option", { name: "Consulta" })).toBeTruthy()
    );
    expect(selectedValue("Service")).toBe("");

    const user = userEvent.setup();
    await user.selectOptions(screen.getByLabelText("Service"), "service-1");
    await waitFor(() =>
      expect(selectedValue("Provider")).toBe("provider-1")
    );
    const future = new Date();
    future.setDate(future.getDate() + 1);
    const date = [
      future.getFullYear(),
      `${future.getMonth() + 1}`.padStart(2, "0"),
      `${future.getDate()}`.padStart(2, "0"),
    ].join("-");
    fireEvent.change(screen.getByLabelText("Date"), { target: { value: date } });
    fireEvent.change(screen.getByLabelText("Time"), { target: { value: "10:00" } });
    vi.spyOn(requestServiceUtils, "toScheduledAtISO").mockReturnValueOnce(null);
    fireEvent.submit(screen.getByRole("form", { name: "Solicitud de servicio" }));

    expect(screen.getByText("Selecciona una fecha válida.")).toBeTruthy();
    expect(screen.getByText("Selecciona una hora válida.")).toBeTruthy();
    expect(mocks.createServiceRequest).not.toHaveBeenCalled();
  });

  it("shows server submission errors and allows editing the form for another attempt", async () => {
    const user = userEvent.setup();
    mocks.fetchServices.mockResolvedValue([service]);
    mocks.fetchProviders.mockResolvedValue([provider]);
    mocks.createServiceRequest.mockRejectedValue(
      new ServiceRequestsApiError("La fecha ya no está disponible.", 409)
    );
    render(<RequestServiceView />);
    await waitFor(() => expect(screen.getByRole("option", { name: "Consulta" })).toBeTruthy());
    await user.selectOptions(screen.getByLabelText("Service"), "service-1");
    await waitFor(() => expect(selectedValue("Provider")).toBe("provider-1"));

    const future = new Date();
    future.setDate(future.getDate() + 1);
    const date = [
      future.getFullYear(),
      `${future.getMonth() + 1}`.padStart(2, "0"),
      `${future.getDate()}`.padStart(2, "0"),
    ].join("-");
    fireEvent.change(screen.getByLabelText("Date"), { target: { value: date } });
    fireEvent.change(screen.getByLabelText("Time"), { target: { value: "11:00" } });
    await user.click(screen.getByRole("button", { name: "Submit request" }));

    expect(await screen.findByText("La fecha ya no está disponible.")).toBeTruthy();
    expect(screen.getByText("Form status: error")).toBeTruthy();

    await user.type(screen.getByLabelText("Notes"), "Otra fecha");
    expect(screen.getByText("Form status: draft")).toBeTruthy();
  });
});
