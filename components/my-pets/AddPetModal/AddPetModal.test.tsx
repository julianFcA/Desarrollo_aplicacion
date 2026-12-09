// @vitest-environment jsdom
import { cleanup, configure, fireEvent, render, screen, waitFor } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

configure({ asyncUtilTimeout: 10000 });
vi.setConfig({ testTimeout: 30000 });

const mocks = vi.hoisted(() => ({
  createPet: vi.fn(),
  updatePet: vi.fn(),
  uploadPetImage: vi.fn(),
  validatePetImageFile: vi.fn(),
}));
let originalCreateObjectURL: PropertyDescriptor | undefined;

vi.mock("@/lib/pets-api", () => {
  class PetsApiError extends Error {
    status: number;
    constructor(message: string, status = 500) {
      super(message);
      this.status = status;
    }
  }
  return {
    createPet: mocks.createPet,
    updatePet: mocks.updatePet,
    PetsApiError,
  };
});

vi.mock("@/lib/pet-image-upload", () => {
  class PetImageUploadError extends Error {}
  return {
    PET_IMAGE_ACCEPT: "image/jpeg,image/png,image/webp",
    PET_IMAGE_MAX_LABEL: "5 MB",
    PetImageUploadError,
    uploadPetImage: mocks.uploadPetImage,
    validatePetImageFile: mocks.validatePetImageFile,
  };
});

vi.mock("@/components/ui/Input", () => ({
  default: ({
    label,
    value,
    onChange,
    error,
    textarea,
    disabled,
  }: {
    label: string;
    value?: string;
    onChange?: (value: string) => void;
    error?: string;
    textarea?: boolean;
    disabled?: boolean;
  }) => (
    <label>
      {label}
      {textarea ? (
        <textarea
          value={value}
          disabled={disabled}
          onChange={(event) => onChange?.(event.target.value)}
        />
      ) : (
        <input
          value={value}
          disabled={disabled}
          onChange={(event) => onChange?.(event.target.value)}
        />
      )}
      {error ? <span role="alert">{error}</span> : null}
    </label>
  ),
}));

vi.mock("@/components/ui/Select", () => ({
  default: ({
    label,
    options,
    value,
    onChange,
    disabled,
  }: {
    label: string;
    options: readonly string[];
    value: string;
    onChange: (value: string) => void;
    disabled?: boolean;
  }) => (
    <label>
      {label}
      <select
        aria-label={label}
        value={value}
        disabled={disabled}
        onChange={(event) => onChange(event.target.value)}
      >
        {options.map((option) => (
          <option key={option} value={option}>
            {option}
          </option>
        ))}
      </select>
    </label>
  ),
}));

vi.mock("@/components/ui/Button", () => ({
  default: ({
    label,
    submit,
    state,
    onClick,
  }: {
    label: string;
    submit?: boolean;
    state?: string;
    onClick?: () => void;
  }) => (
    <button
      type={submit ? "submit" : "button"}
      disabled={state === "loading" || state === "disabled"}
      onClick={onClick}
    >
      {state === "loading" ? `${label} (cargando)` : label}
    </button>
  ),
}));

vi.mock("@/components/ui/Modal/Modal", () => ({
  default: ({
    children,
    labelledBy,
  }: {
    children: React.ReactNode;
    labelledBy?: string;
  }) => (
    <div role="dialog" aria-labelledby={labelledBy}>
      {children}
    </div>
  ),
}));

vi.mock("@/components/icons/camera", () => ({ default: () => null }));
vi.mock("@/components/icons/x", () => ({ default: () => null }));

import AddPetModal from "@/components/my-pets/AddPetModal/AddPetModal";
import { PetImageUploadError } from "@/lib/pet-image-upload";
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
  photoUrl: "https://images.example.test/current-pet.jpg",
  createdAt: "2024-01-01T00:00:00.000Z",
  updatedAt: "2024-01-01T00:00:00.000Z",
};

function renderModal(props: Partial<React.ComponentProps<typeof AddPetModal>> = {}) {
  const onClose = vi.fn();
  const onSaved = vi.fn().mockResolvedValue(undefined);
  const view = render(
    <AddPetModal open onClose={onClose} onSaved={onSaved} {...props} />
  );
  return { ...view, onClose, onSaved };
}

async function fillValidForm(user: ReturnType<typeof userEvent.setup>) {
  await user.type(screen.getByLabelText("Nombre"), "Luna");
  await user.type(screen.getByLabelText("Edad"), "3");
  await user.type(screen.getByLabelText("Peso"), "7.5");
}

describe("AddPetModal", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.createPet.mockResolvedValue(pet);
    mocks.updatePet.mockResolvedValue(pet);
    mocks.uploadPetImage.mockResolvedValue("https://images.example.test/pet.jpg");
    mocks.validatePetImageFile.mockReturnValue(null);
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    if (originalCreateObjectURL) {
      Object.defineProperty(URL, "createObjectURL", originalCreateObjectURL);
      originalCreateObjectURL = undefined;
    } else {
      Reflect.deleteProperty(URL, "createObjectURL");
    }
  });

  it("does not render while closed and validates required values", async () => {
    const user = userEvent.setup();
    const { rerender } = renderModal({ open: false });

    expect(screen.queryByRole("dialog")).toBeNull();
    rerender(
      <AddPetModal open onClose={vi.fn()} onSaved={vi.fn().mockResolvedValue(undefined)} />
    );
    expect(screen.getByRole("heading", { name: "Registrar Nueva Mascota" })).toBeTruthy();

    await user.click(screen.getByRole("button", { name: "Guardar" }));
    expect(screen.getByText("El nombre es obligatorio.")).toBeTruthy();
    expect(screen.getByText("La edad es obligatoria.")).toBeTruthy();
    expect(screen.getByText("El peso es obligatorio.")).toBeTruthy();
    expect(mocks.createPet).not.toHaveBeenCalled();
  });

  it("validates short and unsupported names plus zero age and weight", async () => {
    const user = userEvent.setup();
    renderModal();

    await user.type(screen.getByLabelText("Nombre"), "A");
    await user.type(screen.getByLabelText("Edad"), "0");
    await user.type(screen.getByLabelText("Peso"), "0");
    await user.click(screen.getByRole("button", { name: "Guardar" }));
    expect(screen.getByText("El nombre debe tener al menos 2 caracteres.")).toBeTruthy();
    expect(screen.getByText("Introduce una edad válida.")).toBeTruthy();
    expect(screen.getByText("Introduce un peso válido.")).toBeTruthy();

    const nameInput = screen.getByDisplayValue("A");
    await user.clear(nameInput);
    await user.type(nameInput, "Milo 2");
    const [ageInput, weightInput] = screen.getAllByDisplayValue("0");
    await user.clear(ageInput);
    await user.type(ageInput, "2");
    await user.clear(weightInput);
    await user.type(weightInput, "4");
    await user.click(screen.getByRole("button", { name: "Guardar" }));
    expect(screen.getByText("El nombre solo puede contener letras.")).toBeTruthy();
    expect(mocks.createPet).not.toHaveBeenCalled();
  });

  it("supports Escape dismissal and ignores prevented or unrelated key events", () => {
    const { onClose } = renderModal();

    fireEvent.keyDown(document, { key: "Enter" });
    expect(onClose).not.toHaveBeenCalled();

    const preventedEscape = new KeyboardEvent("keydown", {
      key: "Escape",
      cancelable: true,
    });
    preventedEscape.preventDefault();
    document.dispatchEvent(preventedEscape);
    expect(onClose).not.toHaveBeenCalled();

    fireEvent.keyDown(document, { key: "Escape" });
    expect(onClose).toHaveBeenCalledOnce();
  });

  it("keeps an existing custom breed available while editing", () => {
    renderModal({ pet: { ...pet, breed: "Raza personalizada" } });

    expect(
      screen.getByRole("option", { name: "Raza personalizada" })
    ).toBeTruthy();
    expect(
      screen.getByText("Si no eliges otra imagen, conservamos la actual.")
    ).toBeTruthy();
  });

  it("updates species and breed choices and creates a pet on valid submission", async () => {
    const user = userEvent.setup({ applyAccept: false });
    const { onClose, onSaved } = renderModal();

    await user.type(screen.getByLabelText("Nombre"), "Luna");
    await user.selectOptions(screen.getByLabelText("Especie"), "Canino");
    expect(screen.getByRole("option", { name: "Golden Retriever" })).toBeTruthy();
    await user.selectOptions(screen.getByLabelText("Raza"), "Golden Retriever");
    await user.type(screen.getByLabelText("Edad"), "3");
    await user.type(screen.getByLabelText("Peso"), "7.5");
    await user.click(screen.getByRole("button", { name: "Guardar" }));

    await waitFor(() => expect(mocks.createPet).toHaveBeenCalledOnce());
    expect(mocks.createPet).toHaveBeenCalledWith(
      expect.objectContaining({
        name: "Luna",
        species: "dog",
        breed: "Golden Retriever",
        weight: 7.5,
      })
    );
    expect(onSaved).toHaveBeenCalledOnce();
    expect(onClose).toHaveBeenCalledOnce();
  });

  it("shows a saving state while the create request is pending", async () => {
    const user = userEvent.setup();
    let resolveCreate!: (pet: Pet) => void;
    mocks.createPet.mockReturnValue(
      new Promise<Pet>((resolve) => {
        resolveCreate = resolve;
      })
    );
    const { onClose } = renderModal();

    await fillValidForm(user);
    await user.click(screen.getByRole("button", { name: "Guardar" }));

    expect(screen.getByRole("button", { name: "Guardando… (cargando)" })).toBeDisabled();
    await user.click(screen.getByRole("button", { name: "Cerrar" }));
    expect(onClose).not.toHaveBeenCalled();

    resolveCreate(pet);
    await waitFor(() => expect(onClose).toHaveBeenCalledOnce());
  });

  it("reports API and unexpected save failures and permits a retry", async () => {
    const user = userEvent.setup();
    mocks.createPet.mockRejectedValueOnce(new PetsApiError("API no disponible", 503));
    renderModal();

    await fillValidForm(user);
    await user.click(screen.getByRole("button", { name: "Guardar" }));
    expect(await screen.findByRole("alert")).toHaveTextContent("API no disponible");
    expect(screen.getByRole("button", { name: "Guardar" })).toBeEnabled();

    mocks.createPet.mockRejectedValueOnce(new Error("unhandled"));
    await user.click(screen.getByRole("button", { name: "Guardar" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "No pudimos guardar la mascota. Inténtalo de nuevo."
    );
  });

  it("updates an existing pet and preserves existing photo when no replacement is selected", async () => {
    const user = userEvent.setup();
    const { onClose } = renderModal({ pet });

    expect(screen.getByRole("heading", { name: "Editar Mascota" })).toBeTruthy();
    await user.clear(screen.getByLabelText("Nombre"));
    await user.type(screen.getByLabelText("Nombre"), "Milo renovado");
    await user.click(screen.getByRole("button", { name: "Guardar cambios" }));

    await waitFor(() => expect(mocks.updatePet).toHaveBeenCalledOnce());
    expect(mocks.updatePet).toHaveBeenCalledWith(
      "pet-1",
      expect.objectContaining({ name: "Milo renovado" })
    );
    expect(mocks.updatePet.mock.calls[0][1]).not.toHaveProperty("photoUrl");
    expect(onClose).toHaveBeenCalledOnce();
  });

  it("uploads a selected image before creating the pet and shows upload progress", async () => {
    const user = userEvent.setup({ applyAccept: false });
    let resolveUpload!: (url: string) => void;
    mocks.uploadPetImage.mockReturnValue(
      new Promise<string>((resolve) => {
        resolveUpload = resolve;
      })
    );
    Object.defineProperty(URL, "createObjectURL", {
      configurable: true,
      value: vi.fn(() => "blob:valid-preview"),
    });
    const inputObjectUrl = Object.getOwnPropertyDescriptor(URL, "createObjectURL");
    const { onClose } = renderModal();
    const fileInput = document.querySelector<HTMLInputElement>('input[type="file"]');
    const clickFileInput = vi.spyOn(fileInput!, "click");

    await user.click(screen.getByRole("button", { name: "Seleccionar imagen" }));
    expect(clickFileInput).toHaveBeenCalledOnce();

    await user.upload(
      fileInput!,
      new File(["image"], "pet.png", { type: "image/png" })
    );
    expect(screen.getByText("Imagen lista para subir. Puedes cambiarla antes de guardar.")).toBeTruthy();
    await fillValidForm(user);
    await user.click(screen.getByRole("button", { name: "Guardar" }));
    expect(screen.getByRole("status").textContent).toContain("Subiendo imagen");
    expect(screen.getByRole("button", { name: "Subiendo imagen… (cargando)" })).toBeDisabled();
    expect(mocks.createPet).not.toHaveBeenCalled();

    resolveUpload("https://images.example.test/uploaded.jpg");
    await waitFor(() => expect(mocks.createPet).toHaveBeenCalledOnce());
    expect(mocks.createPet).toHaveBeenCalledWith(
      expect.objectContaining({
        photoUrl: "https://images.example.test/uploaded.jpg",
      })
    );
    await waitFor(() => expect(onClose).toHaveBeenCalledOnce());
    if (inputObjectUrl) {
      Object.defineProperty(URL, "createObjectURL", inputObjectUrl);
    } else {
      Reflect.deleteProperty(URL, "createObjectURL");
    }
  });

  it("shows invalid image feedback and handles upload failure without creating a pet", async () => {
    const user = userEvent.setup({ applyAccept: false });
    mocks.validatePetImageFile.mockReturnValueOnce("Tipo de imagen no permitido.");
    renderModal();
    const input = document.querySelector<HTMLInputElement>('input[type="file"]');
    expect(input).not.toBeNull();

    await user.upload(input!, new File(["bad"], "bad.txt", { type: "text/plain" }));
    expect(screen.getByRole("alert").textContent).toContain(
      "Tipo de imagen no permitido."
    );
    expect(mocks.uploadPetImage).not.toHaveBeenCalled();

    originalCreateObjectURL = Object.getOwnPropertyDescriptor(URL, "createObjectURL");
    Object.defineProperty(URL, "createObjectURL", {
      configurable: true,
      value: vi.fn(() => "blob:pet-preview"),
    });
    await user.upload(
      input!,
      new File(["image"], "pet.png", { type: "image/png" })
    );
    mocks.uploadPetImage.mockRejectedValueOnce(
      new PetImageUploadError("No se pudo subir la foto.")
    );
    await fillValidForm(user);
    await user.click(screen.getByRole("button", { name: "Guardar" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "No se pudo subir la foto."
    );
    expect(mocks.createPet).not.toHaveBeenCalled();
  });
});
