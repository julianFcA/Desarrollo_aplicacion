import {
  AxiosError,
  AxiosHeaders,
  CanceledError,
  type AxiosResponse,
} from "axios";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { apiClient } from "@/lib/http-client";
import {
  createServiceRequest,
  fetchProviders,
  fetchServiceOfferings,
  fetchServiceRequestById,
  fetchServiceRequests,
  fetchServices,
  isAbortError,
  ServiceRequestsApiError,
  updateServiceRequest,
  type ServiceRequestDto,
} from "@/lib/service-requests-api";

const service = {
  id: "service-1",
  name: "Consulta",
  description: "Consulta preventiva",
  category: "Veterinaria",
  imageUrl: "https://example.test/service.jpg",
  durationMinutes: 45,
  price: 60000,
};

const provider = {
  id: "provider-1",
  name: "Clínica Huellas",
  businessName: "Huellas SAS",
  description: "Atención veterinaria",
  phone: "3000000000",
  email: "hola@example.test",
  address: "Calle 1",
  city: "Bogotá",
  imageUrl: "https://example.test/provider.jpg",
  rating: 4.8,
  reviewCount: 20,
};

const requestDto: ServiceRequestDto = {
  id: "request-1",
  userId: "user-1",
  petId: "pet-1",
  serviceId: "service-1",
  providerId: "provider-1",
  status: "pending",
  scheduledAt: "2026-12-10T10:00:00.000Z",
  notes: "Revisión anual",
  createdAt: "2026-12-01T10:00:00.000Z",
  updatedAt: "2026-12-01T10:00:00.000Z",
};

function makeResponse(data: unknown, status = 200): AxiosResponse<unknown> {
  return {
    data,
    status,
    statusText: "OK",
    headers: new AxiosHeaders(),
    config: { headers: new AxiosHeaders() },
  };
}

function makeHttpError(
  status: number,
  data: unknown = undefined
): AxiosError {
  const response = makeResponse(data, status);
  response.statusText = "Request failed";

  return new AxiosError(
    "Request failed",
    "ERR_BAD_REQUEST",
    { headers: new AxiosHeaders() },
    undefined,
    response
  );
}

describe("service-requests-api", () => {
  let request: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    request = vi.spyOn(apiClient, "request");
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  describe("fetchServices", () => {
    it("normalizes valid services, removes invalid records, and forwards the signal", async () => {
      const controller = new AbortController();
      request.mockResolvedValue(
        makeResponse({
          services: [
            service,
            {
              id: "minimal",
              name: "Paseo",
              description: "Al aire libre",
              category: "Paseo",
              imageUrl: "",
              durationMinutes: Number.POSITIVE_INFINITY,
              price: "100",
            },
            null,
            [],
            { ...service, id: 8 },
          ],
        })
      );

      await expect(fetchServices(controller.signal)).resolves.toEqual([
        service,
        {
          id: "minimal",
          name: "Paseo",
          description: "Al aire libre",
          category: "Paseo",
          imageUrl: undefined,
          durationMinutes: undefined,
          price: undefined,
        },
      ]);
      expect(request).toHaveBeenCalledWith(
        expect.objectContaining({
          url: "/api/services",
          method: "GET",
          signal: controller.signal,
          headers: { "Cache-Control": "no-store" },
        })
      );
    });

    it("returns an empty array for an empty catalog", async () => {
      request.mockResolvedValue(makeResponse({ services: [] }));

      await expect(fetchServices()).resolves.toEqual([]);
    });

    it.each([null, [], { services: null }])(
      "rejects an invalid catalog envelope: %j",
      async (data) => {
        request.mockResolvedValue(makeResponse(data));

        await expect(fetchServices()).rejects.toMatchObject({
          name: "ServiceRequestsApiError",
          status: 500,
          message: "Respuesta inesperada del servidor.",
        });
      }
    );
  });

  describe("fetchProviders", () => {
    it("encodes the service id, normalizes provider details, and filters invalid values", async () => {
      request.mockResolvedValue(
        makeResponse({
          providers: [
            provider,
            {
              id: "minimal",
              name: "Paseos",
              description: "Paseos diarios",
              businessName: "",
              phone: 123,
              rating: Number.NaN,
              reviewCount: Number.POSITIVE_INFINITY,
            },
            null,
            { ...provider, name: null },
          ],
        })
      );

      await expect(fetchProviders("servicio / uno")).resolves.toEqual([
        provider,
        {
          id: "minimal",
          name: "Paseos",
          description: "Paseos diarios",
          businessName: undefined,
          phone: undefined,
          email: undefined,
          address: undefined,
          city: undefined,
          imageUrl: undefined,
          rating: undefined,
          reviewCount: undefined,
        },
      ]);
      expect(request).toHaveBeenCalledWith(
        expect.objectContaining({
          url: "/api/providers?serviceId=servicio%20%2F%20uno",
          method: "GET",
        })
      );
    });

    it("returns no providers when the list is empty", async () => {
      request.mockResolvedValue(makeResponse({ providers: [] }));

      await expect(fetchProviders("service-1")).resolves.toEqual([]);
    });

    it.each([null, { providers: null }])(
      "rejects an invalid provider envelope: %j",
      async (data) => {
        request.mockResolvedValue(makeResponse(data));

        await expect(fetchProviders("service-1")).rejects.toMatchObject({
          status: 500,
          message: "Respuesta inesperada del servidor.",
        });
      }
    );
  });

  describe("fetchServiceOfferings", () => {
    it("normalizes nested service/provider offerings and filters malformed records", async () => {
      request.mockResolvedValue(
        makeResponse({
          offerings: [
            {
              id: "offering-1",
              service,
              provider: {
                id: provider.id,
                name: provider.name,
                businessName: provider.businessName,
                city: provider.city,
                address: provider.address,
                imageUrl: provider.imageUrl,
                rating: provider.rating,
                reviewCount: provider.reviewCount,
              },
            },
            { id: "bad-service", service: {}, provider },
            { id: "bad-provider", service, provider: [] },
            { id: "bad-provider-shape", service, provider: { id: 42, name: "Invalid" } },
            { service, provider },
            null,
          ],
        })
      );

      await expect(fetchServiceOfferings()).resolves.toEqual([
        {
          id: "offering-1",
          service,
          provider: {
            id: provider.id,
            name: provider.name,
            businessName: provider.businessName,
            address: provider.address,
            city: provider.city,
            imageUrl: provider.imageUrl,
            rating: provider.rating,
            reviewCount: provider.reviewCount,
          },
        },
      ]);
      expect(request).toHaveBeenCalledWith(
        expect.objectContaining({ url: "/api/service-offerings", method: "GET" })
      );
    });

    it("returns an empty array when there are no active offerings", async () => {
      request.mockResolvedValue(makeResponse({ offerings: [] }));

      await expect(fetchServiceOfferings()).resolves.toEqual([]);
    });

    it.each([null, { offerings: null }])(
      "rejects an invalid offering envelope: %j",
      async (data) => {
        request.mockResolvedValue(makeResponse(data));

        await expect(fetchServiceOfferings()).rejects.toMatchObject({
          status: 500,
          message: "Respuesta inesperada del servidor.",
        });
      }
    );
  });

  describe("service requests", () => {
    it("normalizes a list, accepts all allowed states and the server's _id shape", async () => {
      request.mockResolvedValue(
        makeResponse([
          requestDto,
          { ...requestDto, id: undefined, _id: "request-2", status: "confirmed" },
          { ...requestDto, id: "request-3", status: "completed" },
          { ...requestDto, id: "request-4", status: "cancelled" },
          { ...requestDto, status: "expired" },
          { ...requestDto, userId: null },
          null,
        ])
      );

      await expect(fetchServiceRequests()).resolves.toEqual([
        requestDto,
        { ...requestDto, id: "request-2", status: "confirmed" },
        { ...requestDto, id: "request-3", status: "completed" },
        { ...requestDto, id: "request-4", status: "cancelled" },
      ]);
      expect(request).toHaveBeenCalledWith(
        expect.objectContaining({
          url: "/api/service-requests",
          method: "GET",
        })
      );
    });

    it("returns an empty array for an empty response", async () => {
      request.mockResolvedValue(makeResponse([]));

      await expect(fetchServiceRequests()).resolves.toEqual([]);
    });

    it.each([null, {}, { id: "not-an-array" }])(
      "rejects a response that is not an array: %j",
      async (data) => {
        request.mockResolvedValue(makeResponse(data));

        await expect(fetchServiceRequests()).rejects.toMatchObject({
          status: 500,
          message: "Respuesta inesperada del servidor.",
        });
      }
    );

    it("fetches one encoded request and rejects an invalid returned DTO", async () => {
      request.mockResolvedValueOnce(makeResponse(requestDto));

      await expect(fetchServiceRequestById("id with spaces")).resolves.toEqual(
        requestDto
      );
      expect(request).toHaveBeenLastCalledWith(
        expect.objectContaining({
          url: "/api/service-requests/id%20with%20spaces",
          method: "GET",
        })
      );

      request.mockResolvedValueOnce(makeResponse({ ...requestDto, status: "bad" }));
      await expect(fetchServiceRequestById("request-1")).rejects.toMatchObject({
        status: 500,
        message: "Respuesta inesperada del servidor.",
      });
    });

    it("creates a request and sends only the supplied input", async () => {
      const input = {
        petId: "pet-1",
        serviceId: "service-1",
        providerId: "provider-1",
        scheduledAt: requestDto.scheduledAt,
        notes: requestDto.notes,
      };
      request.mockResolvedValue(makeResponse({ ...requestDto, id: undefined, _id: "request-1" }, 201));

      await expect(createServiceRequest(input)).resolves.toEqual(requestDto);
      expect(request).toHaveBeenCalledWith(
        expect.objectContaining({
          url: "/api/service-requests",
          method: "POST",
          data: input,
        })
      );

      request.mockResolvedValue(makeResponse({ invalid: true }));
      await expect(createServiceRequest(input)).rejects.toMatchObject({
        status: 500,
        message: "Respuesta inesperada del servidor.",
      });
    });

    it("patches only the requested mutable fields and rejects an invalid DTO", async () => {
      const updates = { status: "confirmed" as const, notes: null };
      request.mockResolvedValue(makeResponse(requestDto));

      await expect(
        updateServiceRequest("request / 1", updates)
      ).resolves.toEqual(requestDto);
      expect(request).toHaveBeenCalledWith(
        expect.objectContaining({
          url: "/api/service-requests/request%20%2F%201",
          method: "PATCH",
          data: updates,
        })
      );

      request.mockResolvedValue(makeResponse(null));
      await expect(updateServiceRequest("request-1", {})).rejects.toMatchObject({
        status: 500,
        message: "Respuesta inesperada del servidor.",
      });
    });
  });

  describe("API and transport errors", () => {
    it.each([
      [400, { error: "Entrada inválida" }, "Entrada inválida"],
      [400, {}, "Los datos de la solicitud no son válidos."],
      [
        401,
        { error: "backend text" },
        "Tu sesión expiró. Inicia sesión de nuevo para solicitar un servicio.",
      ],
      [
        404,
        {},
        "La mascota, el servicio o el proveedor ya no está disponible.",
      ],
      [404, { error: "No existe" }, "No existe"],
      [
        409,
        {},
        "El proveedor ya no ofrece el servicio seleccionado.",
      ],
      [409, { error: "Conflicto" }, "Conflicto"],
      [
        503,
        { error: "backend text" },
        "El servicio no está disponible en este momento. Inténtalo de nuevo.",
      ],
      [429, { error: "Demasiadas solicitudes" }, "Demasiadas solicitudes"],
      [418, { error: 45 }, "No pudimos completar la operación. Inténtalo de nuevo."],
    ])(
      "maps HTTP status %i to the expected safe message",
      async (status, data, message) => {
        request.mockRejectedValue(makeHttpError(status, data));

        await expect(fetchServices()).rejects.toEqual(
          expect.objectContaining({
            name: "ServiceRequestsApiError",
            status,
            message,
          })
        );
      }
    );

    it("converts transport failures to status 0 and provides useful error class metadata", async () => {
      request.mockRejectedValue(new Error("network down"));

      const error = await fetchServices().catch((cause: unknown) => cause);
      expect(error).toBeInstanceOf(ServiceRequestsApiError);
      expect(error).toMatchObject({
        name: "ServiceRequestsApiError",
        status: 0,
        message:
          "No pudimos conectar con el servidor. Revisa tu conexión e inténtalo de nuevo.",
      });
      expect(new ServiceRequestsApiError("failure", 503).name).toBe(
        "ServiceRequestsApiError"
      );
    });

    it("rethrows Axios cancellations unchanged", async () => {
      const cancelled = new CanceledError("canceled");
      request.mockRejectedValue(cancelled);

      await expect(fetchServices()).rejects.toBe(cancelled);
    });
  });

  describe("isAbortError", () => {
    it("recognizes Axios cancellations and native AbortError DOMExceptions only", () => {
      expect(isAbortError(new CanceledError("canceled"))).toBe(true);
      expect(isAbortError(new DOMException("Aborted", "AbortError"))).toBe(true);
      expect(isAbortError(new DOMException("Denied", "NotAllowedError"))).toBe(
        false
      );
      expect(isAbortError(new Error("other error"))).toBe(false);
      expect(isAbortError(null)).toBe(false);
    });
  });
});
