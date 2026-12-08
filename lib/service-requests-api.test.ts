import {
  AxiosError,
  AxiosHeaders,
  CanceledError,
  type AxiosResponse,
} from "axios";
import { afterEach, describe, expect, it, vi } from "vitest";

import { apiClient } from "@/lib/http-client";
import {
  fetchServices,
  isAbortError,
} from "@/lib/service-requests-api";

afterEach(() => {
  vi.restoreAllMocks();
});

function makeResponse(data: unknown, status = 200): AxiosResponse<unknown> {
  return {
    data,
    status,
    statusText: "OK",
    headers: new AxiosHeaders(),
    config: { headers: new AxiosHeaders() },
  };
}

describe("service request HTTP client", () => {
  it("uses Axios and forwards cache and cancellation options for API reads", async () => {
    const request = vi
      .spyOn(apiClient, "request")
      .mockResolvedValue(makeResponse({ services: [] }));
    const controller = new AbortController();

    await expect(fetchServices(controller.signal)).resolves.toEqual([]);
    expect(request).toHaveBeenCalledWith(
      expect.objectContaining({
        url: "/api/services",
        method: "GET",
        signal: controller.signal,
        headers: { "Cache-Control": "no-store" },
      })
    );
  });

  it("preserves HTTP status and API messages on rejected requests", async () => {
    const response = makeResponse(
      { error: "Una sesión es necesaria." },
      401
    );
    response.statusText = "Unauthorized";
    const error = new AxiosError(
      "Request failed",
      "ERR_BAD_REQUEST",
      { headers: new AxiosHeaders() },
      undefined,
      response
    );
    vi.spyOn(apiClient, "request").mockRejectedValue(error);

    await expect(fetchServices()).rejects.toMatchObject({
      name: "ServiceRequestsApiError",
      status: 401,
      message: "Tu sesión expiró. Inicia sesión de nuevo para solicitar un servicio.",
    });
  });

  it("recognizes Axios cancellations as aborted requests", () => {
    expect(isAbortError(new CanceledError("canceled"))).toBe(true);
  });
});
