// Regression tests for the React 19 framework upgrade.
import { describe, expect, it } from "vitest";

import { validateLoginFields } from "./loginValidation";

describe("validateLoginFields", () => {
  it("accepts a valid email and a non-empty password", () => {
    expect(
      validateLoginFields({ email: "person@example.com", password: "short" })
    ).toEqual({});
  });

  it("reports missing email and password", () => {
    expect(validateLoginFields({ email: "  ", password: "" })).toEqual({
      email: "El correo electrónico es obligatorio.",
      password: "La contraseña es obligatoria.",
    });
  });

  it("rejects malformed email without imposing a password length rule", () => {
    expect(
      validateLoginFields({ email: "not-an-email", password: "short" })
    ).toEqual({ email: "Ingresa un correo electrónico válido." });
  });
});
