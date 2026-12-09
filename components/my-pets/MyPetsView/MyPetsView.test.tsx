// @vitest-environment jsdom
import { cleanup, configure, render, screen, waitFor } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

configure({ asyncUtilTimeout: 10000 });
vi.setConfig({ testTimeout: 30000 });

const { usePets, deletePet } = vi.hoisted(() => ({
  usePets: vi.fn(),
  deletePet: vi.fn(),
}));

vi.mock("@/lib/use-pets", () => ({ usePets }));
vi.mock("@/lib/pets-api", () => {
  class PetsApiError extends Error {
    status: number;
    constructor(message: string, status: number) {
      super(message);
      this.status = status;
    }
  }
  return { deletePet, PetsApiError };
});
vi.mock("@/components/my-pets/MyPetsHeader/MyPetsHeader", () => ({
  default: ({ onAddPet }: { onAddPet: () => void }) => (
    <button onClick={onAddPet}>Add from header</button>
  ),
}));
vi.mock("@/components/my-pets/MyPetsStats/MyPetsStats", () => ({
  default: ({ petCount }: { petCount: number }) => (
    <p>{petCount} mascotas</p>
  ),
}));
vi.mock("@/components/my-pets/PetList/PetList", () => ({
  default: ({
    pets,
    onAddPet,
    onEditPet,
    onDeletePet,
    deletingId,
  }: {
    pets: Pet[];
    onAddPet: () => void;
    onEditPet: (pet: Pet) => void;
    onDeletePet: (pet: Pet) => void;
    deletingId: string | null;
  }) => (
    <section>
      <button onClick={onAddPet}>Add from list</button>
      {pets.map((pet) => (
        <div key={pet.id}>
          <span>{pet.name}</span>
          <button onClick={() => onEditPet(pet)}>Edit {pet.name}</button>
          <button
            disabled={deletingId === pet.id}
            onClick={() => onDeletePet(pet)}
          >
            Delete {pet.name}
          </button>
        </div>
      ))}
    </section>
  ),
}));
vi.mock("@/components/my-pets/AddPetModal/AddPetModal", () => ({
  default: ({
    open,
    pet,
    onClose,
    onSaved,
  }: {
    open: boolean;
    pet: Pet | null;
    onClose: () => void;
    onSaved: () => Promise<void>;
  }) =>
    open ? (
      <div role="dialog">
        <p>{pet ? `Editing ${pet.name}` : "Creating pet"}</p>
        <button onClick={onClose}>Close modal</button>
        <button onClick={() => void onSaved()}>Saved pet</button>
      </div>
    ) : null,
}));
vi.mock("@/components/my-pets/UpcomingRequest/UpcomingRequest", () => ({
  default: () => <div>Upcoming requests</div>,
}));
vi.mock("@/components/my-pets/PetWellbeingCard/PetWellbeingCard", () => ({
  default: () => <div>Wellbeing</div>,
}));
vi.mock("@/components/ui/Button", () => ({
  default: ({
    label,
    onClick,
  }: {
    label: string;
    onClick?: () => void;
  }) => <button onClick={onClick}>{label}</button>,
}));

import MyPetsView from "@/components/my-pets/MyPetsView/MyPetsView";
import { PetsApiError } from "@/lib/pets-api";
import type { Pet } from "@/lib/pets";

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

function setPetsResult(
  result: Partial<{
    pets: Pet[];
    loading: boolean;
    error: string | null;
    reload: () => Promise<void>;
  }> = {}
) {
  usePets.mockReturnValue({
    pets: [],
    loading: false,
    error: null,
    reload: vi.fn().mockResolvedValue(undefined),
    ...result,
  });
}

describe("MyPetsView", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    deletePet.mockResolvedValue(undefined);
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it("shows loading state before the list is ready", () => {
    setPetsResult({ loading: true });

    render(<MyPetsView />);

    expect(screen.getByRole("status").textContent).toContain(
      "Cargando tus mascotas"
    );
  });

  it("shows the initial error and retries the failed load", async () => {
    const user = userEvent.setup();
    const reload = vi.fn().mockResolvedValue(undefined);
    setPetsResult({ loading: false, error: "No hay conexión", reload });

    render(<MyPetsView />);

    expect(screen.getByRole("alert").textContent).toContain("No hay conexión");
    await user.click(screen.getByRole("button", { name: "Reintentar" }));
    expect(reload).toHaveBeenCalledOnce();
  });

  it("renders the empty state and opens/closes the create modal", async () => {
    const user = userEvent.setup();
    setPetsResult();

    render(<MyPetsView />);

    expect(screen.queryByText("Upcoming requests")).toBeNull();
    await user.click(screen.getByRole("button", { name: "Add from header" }));
    expect(screen.getByRole("dialog").textContent).toContain("Creating pet");
    await user.click(screen.getByRole("button", { name: "Close modal" }));
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("opens edit mode, reloads after save, and deletes a pet", async () => {
    const user = userEvent.setup();
    const reload = vi.fn().mockResolvedValue(undefined);
    setPetsResult({ pets: [pet], reload });

    render(<MyPetsView />);

    expect(screen.getByText("1 mascotas")).toBeTruthy();
    expect(screen.getByText("Upcoming requests")).toBeTruthy();
    expect(screen.getByText("Wellbeing")).toBeTruthy();
    await user.click(screen.getByRole("button", { name: "Edit Milo" }));
    expect(screen.getByRole("dialog").textContent).toContain("Editing Milo");
    await user.click(screen.getByRole("button", { name: "Saved pet" }));
    await waitFor(() => expect(reload).toHaveBeenCalledOnce());

    await user.click(screen.getByRole("button", { name: "Delete Milo" }));
    await waitFor(() => expect(deletePet).toHaveBeenCalledWith("pet-1"));
    expect(reload).toHaveBeenCalledTimes(2);
  });

  it("refreshes on a missing pet and reports other deletion failures", async () => {
    const user = userEvent.setup();
    const reload = vi.fn().mockResolvedValue(undefined);
    setPetsResult({ pets: [pet], reload });
    const { rerender } = render(<MyPetsView />);

    deletePet.mockRejectedValueOnce(new PetsApiError("Gone", 404));
    await user.click(screen.getByRole("button", { name: "Delete Milo" }));
    await waitFor(() => expect(reload).toHaveBeenCalledOnce());
    expect(screen.queryByRole("alert")).toBeNull();

    deletePet.mockRejectedValueOnce(new Error("No se pudo borrar"));
    rerender(<MyPetsView />);
    await user.click(screen.getByRole("button", { name: "Delete Milo" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "No se pudo borrar"
    );
  });

  it("uses a safe fallback message when deletion rejects a non-Error value", async () => {
    const user = userEvent.setup();
    setPetsResult({ pets: [pet] });
    deletePet.mockRejectedValue("unknown failure");

    render(<MyPetsView />);

    await user.click(screen.getByRole("button", { name: "Delete Milo" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "No pudimos eliminar la mascota. Inténtalo de nuevo."
    );
  });
});
