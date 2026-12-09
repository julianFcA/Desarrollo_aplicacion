// @vitest-environment jsdom
import { act, cleanup, configure, renderHook, waitFor } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { AxiosError, AxiosHeaders } from "axios";
import type { PropsWithChildren } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

configure({ asyncUtilTimeout: 10000 });
vi.setConfig({ testTimeout: 30000 });

const { replace, refresh } = vi.hoisted(() => ({
  replace: vi.fn(),
  refresh: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace, refresh }),
}));

import {
  AuthSubmissionProvider,
  useAuthSubmission,
} from "@/components/auth/useAuthSubmission";
import { apiClient } from "@/lib/http-client";

function wrapper({ children }: PropsWithChildren) {
  return <AuthSubmissionProvider>{children}</AuthSubmissionProvider>;
}

describe("useAuthSubmission", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it("throws a clear error when used outside its provider", () => {
    expect(() => renderHook(() => useAuthSubmission())).toThrow(
      "useAuthSubmission debe usarse dentro de AuthSubmissionProvider."
    );
  });

  it("ignores a second submit while the first request is still in flight", async () => {
    let resolveRequest!: (value: { data: object }) => void;
    const post = vi.spyOn(apiClient, "post").mockReturnValue(
      new Promise((resolve) => {
        resolveRequest = resolve;
      }) as never
    );
    const { result } = renderHook(() => useAuthSubmission(), { wrapper });
    let firstSubmission!: Promise<void>;

    act(() => {
      firstSubmission = result.current.submit(
        "/api/auth/login",
        { email: "owner@example.test", password: "pass", remember: false },
        "Login failed"
      );
    });
    await waitFor(() => expect(result.current.loading).toBe(true));

    await act(async () => {
      await result.current.submit(
        "/api/auth/login",
        { email: "owner@example.test", password: "pass", remember: false },
        "Login failed"
      );
    });

    expect(post).toHaveBeenCalledOnce();
    resolveRequest({ data: {} });
    await act(async () => {
      await firstSubmission;
    });
    expect(result.current.loading).toBe(true);
    expect(replace).toHaveBeenCalledWith("/dashboard");
    expect(refresh).toHaveBeenCalledOnce();
  });

  it("uses the supplied fallback when the API error has no readable message", async () => {
    const config = { headers: new AxiosHeaders() };
    vi.spyOn(apiClient, "post").mockRejectedValue(
      new AxiosError(
        "Request failed",
        "ERR_BAD_RESPONSE",
        config,
        undefined,
        {
          data: { message: "Internal server error" },
          status: 500,
          statusText: "Internal Server Error",
          headers: new AxiosHeaders(),
          config,
        }
      )
    );
    const { result } = renderHook(() => useAuthSubmission(), { wrapper });

    await act(async () => {
      await result.current.submit(
        "/api/auth/login",
        { email: "owner@example.test", password: "pass", remember: false },
        "No se pudo iniciar sesión."
      );
    });

    expect(result.current.loading).toBe(false);
    expect(result.current.formError).toBe("No se pudo iniciar sesión.");
  });
});
