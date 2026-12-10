import { readFile, rm } from "node:fs/promises";
import path from "node:path";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  requireUser: vi.fn(),
}));

vi.mock("@/lib/auth/current-user", () => ({
  requireUser: mocks.requireUser,
}));

import { POST } from "./route";

const createdFiles: string[] = [];

describe("POST /api/uploads/local", () => {
  beforeEach(() => {
    vi.stubEnv("NODE_ENV", "development");
    mocks.requireUser.mockResolvedValue({
      user: {
        id: "local-user",
        name: "Prueba",
        email: "local@example.test",
        role: "owner",
      },
    });
  });

  afterEach(async () => {
    vi.restoreAllMocks();
    vi.unstubAllEnvs();
    await Promise.all(
      createdFiles.splice(0).map((filePath) => rm(filePath, { force: true }))
    );
  });

  it("stores an authenticated valid PNG and returns its local URL", async () => {
    const png = new Uint8Array([
      0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a,
    ]);
    const formData = new FormData();
    formData.append("file", new File([png], "pet.png", { type: "image/png" }));

    const response = await POST(
      new Request("http://localhost/api/uploads/local", {
        method: "POST",
        body: formData,
      })
    );
    const body = (await response.json()) as { url: string };
    const filePath = path.join(process.cwd(), "public", body.url.slice(1));
    createdFiles.push(filePath);

    expect(response.status).toBe(201);
    expect(body.url).toMatch(
      /^\/uploads\/pets\/[0-9a-f-]{36}\.png$/
    );
    await expect(readFile(filePath)).resolves.toEqual(Buffer.from(png));
  });

  it("rejects content that does not match an allowed image type", async () => {
    const formData = new FormData();
    formData.append(
      "file",
      new File(["not an image"], "pet.png", { type: "image/png" })
    );

    const response = await POST(
      new Request("http://localhost/api/uploads/local", {
        method: "POST",
        body: formData,
      })
    );

    expect(response.status).toBe(400);
  });

  it("is unavailable outside development", async () => {
    vi.stubEnv("NODE_ENV", "production");
    mocks.requireUser.mockClear();

    const response = await POST(
      new Request("http://localhost/api/uploads/local", {
        method: "POST",
      })
    );

    expect(response.status).toBe(404);
    expect(mocks.requireUser).not.toHaveBeenCalled();
  });
});
