import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  birthDateFromAgeYears,
  describePet,
  formatPetAge,
  formatRegisteredAt,
  PET_SPECIES,
  PET_SPECIES_LABELS,
  petAgeYears,
  type Pet,
} from "@/lib/pets";

const pet = (birthDate: string | null, breed: string | null = "Siamés"): Pet => ({
  id: "pet-1",
  name: "Milo",
  species: "cat",
  breed,
  birthDate,
  gender: null,
  weight: null,
  photoUrl: null,
  createdAt: "2024-01-01T00:00:00.000Z",
  updatedAt: "2024-01-01T00:00:00.000Z",
});

describe("pet domain helpers", () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 11, 9, 12));
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it("exports the supported species and their presentation labels", () => {
    expect(PET_SPECIES).toEqual(["dog", "cat", "other"]);
    expect(PET_SPECIES_LABELS).toEqual({
      dog: "Canino",
      cat: "Felino",
      other: "Otra",
    });
  });

  it("calculates completed years from date-only and ISO datetime strings", () => {
    expect(petAgeYears("2020-12-10")).toBe(5);
    expect(petAgeYears("2020-12-09T12:00:00.000Z")).toBe(6);
    expect(petAgeYears(null)).toBeNull();
    expect(petAgeYears(undefined)).toBeNull();
    expect(petAgeYears("not-a-date")).toBeNull();
    expect(petAgeYears("2026-13-01")).toBeNull();
    expect(petAgeYears("2026-00-01")).toBeNull();
    expect(petAgeYears("2026-12-00")).toBeNull();
    expect(petAgeYears("2026-12-32")).toBeNull();
  });

  it.each([
    ["2024-12-09", "2 años"],
    ["2025-12-09", "1 año"],
    ["2026-10-09", "2 meses"],
    ["2026-11-09", "1 mes"],
    ["2026-12-01", "Menos de 1 mes"],
    [null, "Edad no registrada"],
    ["2026-00-09", "Edad no registrada"],
  ] as const)("formats pet age for %s", (birthDate, label) => {
    expect(formatPetAge(pet(birthDate))).toBe(label);
  });

  it("builds a concise description, trimming an optional breed", () => {
    expect(describePet(pet("2024-12-09", "  Siamés  "))).toBe("Siamés · 2 años");
    expect(describePet(pet(null, "   "))).toBe("Edad no registrada");
    expect(describePet(pet(null, null))).toBe("Edad no registrada");
  });

  it.each([
    [2, "2024-12-09"],
    [1.6, "2024-12-09"],
    [0, "2026-12-09"],
    [-4, "2026-12-09"],
    [Number.NaN, "2026-12-09"],
    [Number.POSITIVE_INFINITY, "2026-12-09"],
  ])("converts age %s into a date-only birth date", (age, expected) => {
    expect(birthDateFromAgeYears(age)).toBe(expected);
  });

  it("formats valid registration dates and preserves malformed input", () => {
    expect(formatRegisteredAt("2024-02-09T12:30:00.000Z")).toBe("9 feb 2024");
    expect(formatRegisteredAt("2024-11-03")).toBe("3 nov 2024");
    expect(formatRegisteredAt("not-a-date")).toBe("not-a-date");
    expect(formatRegisteredAt("2024-00-03")).toBe("2024-00-03");
    expect(formatRegisteredAt("2024-13-03")).toBe("2024-13-03");
    expect(formatRegisteredAt("2024-02-00")).toBe("2024-02-00");
    expect(formatRegisteredAt("2024-02-32")).toBe("2024-02-32");
  });
});
