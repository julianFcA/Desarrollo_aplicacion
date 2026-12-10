import axios, {
  AxiosError,
  AxiosHeaders,
  type AxiosResponse,
} from "axios";
import { afterEach, describe, expect, it, vi } from "vitest";

import { apiClient } from "@/lib/http-client";
import { PetImageUploadError, uploadPetImage } from "@/lib/pet-image-upload";

function makeError(status: number, data: unknown): AxiosError {
  const response: AxiosResponse<unknown> = {
    data,
    status,
    statusText: "Request failed",
    headers: new AxiosHeaders(),
    config: { headers: new AxiosHeaders() },
  };

  return new AxiosError(
    "Request failed",
    "ERR_BAD_REQUEST",
    { headers: new AxiosHeaders() },
    undefined,
    response
  );
}

function makeImage(type = "image/png"): File {
  return new File(["test image"], "pet.png", { type });
}

const validSignature = {
  cloudName: "pet care",
  apiKey: "public-api-key",
  timestamp: 1_800_000_000,
  signature: "signed-value",
  folder: "petcare/pets",
};

describe("uploadPetImage", () => {
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
  });

  it("uses the local endpoint in development when Cloudinary is not configured", async () => {
    vi.stubEnv("NODE_ENV", "development");
    const request = vi.spyOn(apiClient, "post");
    const cloudinaryUpload = vi.spyOn(axios, "post");
    request
      .mockRejectedValueOnce(
        makeError(503, {
          code: "CLOUDINARY_NOT_CONFIGURED",
          error: "La carga de imágenes no está disponible.",
        })
      )
      .mockResolvedValueOnce({
        data: {
          url: "/uploads/pets/123e4567-e89b-12d3-a456-426614174000.png",
        },
      } as never);

    const image = new File([new Uint8Array([1])], "pet.png", {
      type: "image/png",
    });

    await expect(uploadPetImage(image)).resolves.toBe(
      "/uploads/pets/123e4567-e89b-12d3-a456-426614174000.png"
    );
    expect(request).toHaveBeenNthCalledWith(
      2,
      "/api/uploads/local",
      expect.any(FormData)
    );
    expect(cloudinaryUpload).not.toHaveBeenCalled();
  });

  it("does not use local storage for other signature failures", async () => {
    vi.stubEnv("NODE_ENV", "development");
    const request = vi
      .spyOn(apiClient, "post")
      .mockRejectedValueOnce(
        makeError(503, { error: "Servicio no disponible." })
      );
    const image = new File([new Uint8Array([1])], "pet.png", {
      type: "image/png",
    });

    await expect(uploadPetImage(image)).rejects.toBeInstanceOf(
      PetImageUploadError
    );
    expect(request).toHaveBeenCalledTimes(1);
  });

  it("keeps local storage disabled outside development", async () => {
    vi.stubEnv("NODE_ENV", "production");
    const request = vi
      .spyOn(apiClient, "post")
      .mockRejectedValueOnce(
        makeError(503, {
          code: "CLOUDINARY_NOT_CONFIGURED",
          error: "La carga de imágenes no está disponible.",
        })
      );
    const image = new File([new Uint8Array([1])], "pet.png", {
      type: "image/png",
    });

    await expect(uploadPetImage(image)).rejects.toBeInstanceOf(
      PetImageUploadError
    );
    expect(request).toHaveBeenCalledTimes(1);
  });

  it("rejects unsupported images before requesting an upload signature", async () => {
    const request = vi.spyOn(apiClient, "post");

    await expect(uploadPetImage(makeImage("image/gif"))).rejects.toMatchObject({
      name: "PetImageUploadError",
      message: "Formato no admitido. Usa una imagen JPG, PNG o WebP.",
    });
    expect(request).not.toHaveBeenCalled();
  });

  it.each([
    ["null response", null],
    ["array response", []],
    ["missing cloud name", { ...validSignature, cloudName: undefined }],
    ["invalid cloud name", { ...validSignature, cloudName: 1 }],
    ["invalid API key", { ...validSignature, apiKey: null }],
    ["invalid signature", { ...validSignature, signature: false }],
    ["invalid folder", { ...validSignature, folder: undefined }],
    ["invalid timestamp", { ...validSignature, timestamp: "1800000000" }],
  ])("rejects a signature with %s", async (_description, signature) => {
    vi.spyOn(apiClient, "post").mockResolvedValueOnce({
      data: signature,
    } as never);

    await expect(uploadPetImage(makeImage())).rejects.toMatchObject({
      name: "PetImageUploadError",
      message: "No pudimos preparar la subida de la imagen. Inténtalo de nuevo.",
    });
  });

  it("uploads to Cloudinary with the signed form data and returns its secure URL", async () => {
    vi.spyOn(apiClient, "post").mockResolvedValueOnce({
      data: validSignature,
    } as never);
    const cloudinaryUpload = vi
      .spyOn(axios, "post")
      .mockResolvedValueOnce({
        data: { secure_url: "https://images.example.test/pet.png" },
      } as never);

    await expect(uploadPetImage(makeImage())).resolves.toBe(
      "https://images.example.test/pet.png"
    );

    const uploadCall = cloudinaryUpload.mock.calls[0];
    expect(uploadCall?.[0]).toBe(
      "https://api.cloudinary.com/v1_1/pet%20care/image/upload"
    );
    const body = uploadCall?.[1];
    expect(body).toBeInstanceOf(FormData);
    if (!(body instanceof FormData)) {
      throw new Error("Cloudinary request did not contain form data.");
    }

    expect(body.get("file")).toBeInstanceOf(File);
    expect(body.get("api_key")).toBe("public-api-key");
    expect(body.get("timestamp")).toBe("1800000000");
    expect(body.get("signature")).toBe("signed-value");
    expect(body.get("folder")).toBe("petcare/pets");
  });

  it.each([
    ["null response", null],
    ["missing URL", {}],
    ["non-string URL", { secure_url: 1 }],
    ["insecure URL", { secure_url: "http://images.example.test/pet.png" }],
  ])("rejects a Cloudinary response with %s", async (_description, data) => {
    vi.spyOn(apiClient, "post").mockResolvedValueOnce({
      data: validSignature,
    } as never);
    vi.spyOn(axios, "post").mockResolvedValueOnce({ data } as never);

    await expect(uploadPetImage(makeImage())).rejects.toMatchObject({
      name: "PetImageUploadError",
      message: "No pudimos subir la imagen. Inténtalo de nuevo.",
    });
  });

  it.each([
    [
      "a returned API message",
      makeError(503, {
        code: "CLOUDINARY_NOT_CONFIGURED",
        error: "Cloudinary no está configurado.",
      }),
      "Cloudinary no está configurado.",
    ],
    [
      "an HTTP error without a message",
      makeError(503, { code: "OTHER_ERROR" }),
      "No pudimos preparar la subida de la imagen. Inténtalo de nuevo.",
    ],
    [
      "a connection error",
      new Error("Network unavailable"),
      "No pudimos preparar la subida de la imagen. Revisa tu conexión e inténtalo de nuevo.",
    ],
  ])("reports signature failure for %s", async (_description, error, message) => {
    vi.stubEnv("NODE_ENV", "production");
    vi.spyOn(apiClient, "post").mockRejectedValueOnce(error);

    await expect(uploadPetImage(makeImage())).rejects.toMatchObject({
      name: "PetImageUploadError",
      message,
    });
  });

  it.each([
    [
      "a returned API message",
      makeError(500, { error: "No se pudo guardar localmente." }),
      "No se pudo guardar localmente.",
    ],
    [
      "an HTTP error without a message",
      makeError(500, null),
      "No pudimos guardar la imagen localmente. Inténtalo de nuevo.",
    ],
    [
      "a connection error",
      new Error("Network unavailable"),
      "No pudimos guardar la imagen localmente. Inténtalo de nuevo.",
    ],
  ])("reports local upload failure for %s", async (_description, error, message) => {
    vi.stubEnv("NODE_ENV", "development");
    vi.spyOn(apiClient, "post")
      .mockRejectedValueOnce(
        makeError(503, {
          code: "CLOUDINARY_NOT_CONFIGURED",
          error: "La carga de imágenes no está disponible.",
        })
      )
      .mockRejectedValueOnce(error);

    await expect(uploadPetImage(makeImage())).rejects.toMatchObject({
      name: "PetImageUploadError",
      message,
    });
  });

  it.each([
    ["null response", null],
    ["missing URL", {}],
    ["non-string URL", { url: 1 }],
    ["external URL", { url: "https://images.example.test/pet.png" }],
    ["malformed local URL", { url: "/uploads/pets/pet.png" }],
  ])("rejects a local upload response with %s", async (_description, data) => {
    vi.stubEnv("NODE_ENV", "development");
    vi.spyOn(apiClient, "post")
      .mockRejectedValueOnce(
        makeError(503, {
          code: "CLOUDINARY_NOT_CONFIGURED",
          error: "La carga de imágenes no está disponible.",
        })
      )
      .mockResolvedValueOnce({ data } as never);

    await expect(uploadPetImage(makeImage())).rejects.toMatchObject({
      name: "PetImageUploadError",
      message: "No pudimos guardar la imagen localmente. Inténtalo de nuevo.",
    });
  });

  it.each([
    [
      "an HTTP error",
      makeError(500, { error: "Cloudinary rechazó la imagen." }),
      "No pudimos subir la imagen. Inténtalo de nuevo.",
    ],
    [
      "a connection error",
      new Error("Network unavailable"),
      "No pudimos subir la imagen. Revisa tu conexión e inténtalo de nuevo.",
    ],
  ])("reports Cloudinary upload failure for %s", async (_description, error, message) => {
    vi.spyOn(apiClient, "post").mockResolvedValueOnce({
      data: validSignature,
    } as never);
    vi.spyOn(axios, "post").mockRejectedValueOnce(error);

    await expect(uploadPetImage(makeImage())).rejects.toMatchObject({
      name: "PetImageUploadError",
      message,
    });
  });
});
