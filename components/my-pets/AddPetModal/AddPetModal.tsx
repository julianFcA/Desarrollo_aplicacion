"use client";

import {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ChangeEvent,
  type FormEvent,
} from "react";

import Camera from "@/components/icons/camera";
import X from "@/components/icons/x";
import Button from "@/components/ui/Button";
import Input from "@/components/ui/Input";
import Modal from "@/components/ui/Modal/Modal";
import Select from "@/components/ui/Select";
import {
  PET_IMAGE_ACCEPT,
  PET_IMAGE_MAX_LABEL,
  PetImageUploadError,
  uploadPetImage,
  validatePetImageFile,
} from "@/lib/pet-image-upload";
import {
  PET_SPECIES,
  PET_SPECIES_LABELS,
  birthDateFromAgeYears,
  petAgeYears,
  type Pet,
  type PetPayload,
  type PetSpecies,
} from "@/lib/pets";
import {
  createPet as createPetRequest,
  PetsApiError,
  updatePet as updatePetRequest,
} from "@/lib/pets-api";

const SPECIES = PET_SPECIES;
const SPECIES_LABELS = SPECIES.map((species) => PET_SPECIES_LABELS[species]);

/** Razas de ejemplo por especie; la API acepta `breed` como texto libre. */
const BREEDS: Record<PetSpecies, readonly string[]> = {
  dog: ["Mestizo", "Golden Retriever", "Labrador", "Beagle", "Dachshund"],
  cat: ["Europeo común", "Siamés", "Persa", "Mestizo"],
  other: ["Ave", "Roedor", "Conejo", "Otro"],
};

const INITIAL_SPECIES: PetSpecies = "cat";

interface AddPetForm {
  name: string;
  species: PetSpecies;
  breed: string;
  age: string;
  weight: string;
}

const INITIAL_FORM: AddPetForm = {
  name: "",
  species: INITIAL_SPECIES,
  breed: BREEDS[INITIAL_SPECIES][0],
  age: "",
  weight: "",
};

function formFromPet(pet: Pet): AddPetForm {
  const age = petAgeYears(pet.birthDate);

  return {
    name: pet.name,
    species: pet.species,
    breed: pet.breed ?? BREEDS[pet.species][0],
    age: age === null ? "" : String(age),
    weight: pet.weight === null ? "" : String(pet.weight),
  };
}

interface FormErrors {
  name?: string;
  age?: string;
  weight?: string;
}

/** Etapa del envío: subir la imagen y guardar la mascota son pasos distintos. */
type SubmitStage = "idle" | "uploading" | "saving";

/* El Input y el Select del kit fijan fondo blanco en el control; el formulario
   del Modal usa el fondo #f1f3f5 definido para esta pieza. Se aplica desde el
   wrapper para no alterar los componentes compartidos. */
const INPUT_CLASSES = "[&_input]:bg-form-input [&_input]:border-form-border";
const SELECT_CLASSES = "[&>button]:bg-form-input";

export interface AddPetModalProps {
  /** Estado de apertura controlado por `MyPetsView`. */
  open: boolean;
  /** Cierra el modal (X, Cancelar o Escape). */
  onClose: () => void;
  /** Mascota a editar; sin valor, el modal registra una nueva. */
  pet?: Pet | null;
  /**
   * Notifica el guardado correcto para que la vista vuelva a consultar
   * `GET /api/pets` y muestre la lista actualizada.
   */
  onSaved: () => Promise<void>;
}

/**
 * Modal "Registrar Nueva Mascota" / "Editar Mascota" (`/my-pets`).
 *
 * Reutiliza el `Modal` (overlay + blur), `Input`, `Select` y `Button` del UI
 * Kit. Mantiene estado local del formulario, validación en cliente y la
 * dependencia Especie → Raza. Al guardar llama a `POST /api/pets` o
 * `PATCH /api/pets/[id]` con los campos propios de la mascota: el propietario
 * y los campos de ciclo de vida los administra el servidor a partir de la
 * sesión HTTP-only.
 *
 * La edad del formulario se convierte en `birthDate` (el campo del modelo); la
 * tarjeta vuelve a derivar la edad para mostrarla.
 *
 * Fotografía: el archivo elegido se muestra con una URL temporal del navegador
 * (`URL.createObjectURL`, revocada al reemplazarlo, al limpiar el formulario o
 * al desmontar). Al guardar se pide la firma a `POST /api/uploads/signature`,
 * se sube la imagen directo a Cloudinary y se envía su `secure_url` como
 * `photoUrl`; el binario nunca pasa por MongoDB ni por `localStorage`. Al
 * editar sin elegir una imagen nueva no se envía `photoUrl`, así se conserva la
 * actual.
 *
 * Escape cierra el modal (y limpia el formulario). Si el dropdown de un
 * `Select` está abierto, su propio `preventDefault` evita que Escape cierre
 * también el modal.
 */
export default function AddPetModal({
  open,
  onClose,
  pet = null,
  onSaved,
}: AddPetModalProps) {
  const isEditing = pet !== null;

  const [form, setForm] = useState<AddPetForm>(() =>
    pet ? formFromPet(pet) : { ...INITIAL_FORM },
  );
  const [errors, setErrors] = useState<FormErrors>({});
  const [saveError, setSaveError] = useState<string | null>(null);
  const [imageError, setImageError] = useState<string | null>(null);
  const [stage, setStage] = useState<SubmitStage>("idle");
  const [photoFile, setPhotoFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);

  const submitting = useRef(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const previewUrlRef = useRef<string | null>(null);

  const busy = stage !== "idle";
  const photoPreview = previewUrl ?? pet?.photoUrl ?? null;

  /**
   * Reemplazar la URL temporal del preview, revocando siempre la anterior para
   * no dejar object URLs vivas.
   */
  const applyPreview = useCallback((file: File | null) => {
    if (previewUrlRef.current) {
      URL.revokeObjectURL(previewUrlRef.current);
      previewUrlRef.current = null;
    }

    if (file) previewUrlRef.current = URL.createObjectURL(file);

    setPreviewUrl(previewUrlRef.current);
  }, []);

  const resetForm = useCallback(() => {
    submitting.current = false;
    applyPreview(null);
    setPhotoFile(null);
    setForm({ ...INITIAL_FORM });
    setErrors({});
    setSaveError(null);
    setImageError(null);
    setStage("idle");
  }, [applyPreview]);

  // Liberar la última object URL al desmontar el modal.
  useEffect(
    () => () => {
      if (previewUrlRef.current) {
        URL.revokeObjectURL(previewUrlRef.current);
        previewUrlRef.current = null;
      }
    },
    [],
  );

  const handleClose = useCallback(() => {
    if (submitting.current) return;

    resetForm();
    onClose();
  }, [onClose, resetForm]);

  // Escape → cerrar. Un `Select` abierto ya hace preventDefault en su Escape.
  useEffect(() => {
    if (!open) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !event.defaultPrevented) {
        handleClose();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [open, handleClose]);

  const breedOptions = useMemo(() => {
    const options = BREEDS[form.species];
    return form.breed && !options.includes(form.breed)
      ? [form.breed, ...options]
      : options;
  }, [form.breed, form.species]);

  const handleSpeciesChange = (label: string) => {
    const species =
      SPECIES.find((value) => PET_SPECIES_LABELS[value] === label) ??
      INITIAL_SPECIES;

    setForm((current) => ({
      ...current,
      species,
      breed: BREEDS[species][0],
    }));
  };

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0] ?? null;

    // Permite volver a elegir el mismo archivo más adelante.
    event.target.value = "";

    if (!file) return;

    const validationError = validatePetImageFile(file);

    if (validationError) {
      setImageError(validationError);
      return;
    }

    setPhotoFile(file);
    applyPreview(file);
    setImageError(null);
  };

  const validate = (): FormErrors => {
    const next: FormErrors = {};
    const name = form.name.trim();

    if (!name) {
      next.name = "El nombre es obligatorio.";
    } else if (name.length < 2) {
      next.name = "El nombre debe tener al menos 2 caracteres.";
    } else if (!/^[A-Za-zÁÉÍÓÚÜÑáéíóúüñ\s'-]+$/.test(name)) {
      next.name = "El nombre solo puede contener letras.";
    }

    const age = Number(form.age);
    if (!form.age) {
      next.age = "La edad es obligatoria.";
    } else if (!Number.isFinite(age) || age <= 0) {
      next.age = "Introduce una edad válida.";
    }

    const weight = Number(form.weight);
    if (!form.weight) {
      next.weight = "El peso es obligatorio.";
    } else if (!Number.isFinite(weight) || weight <= 0) {
      next.weight = "Introduce un peso válido.";
    }

    return next;
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting.current) return;

    const nextErrors = validate();
    setErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    submitting.current = true;
    setSaveError(null);
    setImageError(null);
    setStage(photoFile ? "uploading" : "saving");

    const payload: PetPayload = {
      name: form.name.trim(),
      species: form.species,
      breed: form.breed,
      birthDate: birthDateFromAgeYears(Number(form.age)),
      weight: Number(form.weight),
    };

    try {
      if (photoFile) {
        payload.photoUrl = await uploadPetImage(photoFile);
        setStage("saving");
      }

      if (pet) {
        await updatePetRequest(pet.id, payload);
      } else {
        await createPetRequest(payload);
      }

      await onSaved();
      resetForm();
      onClose();
    } catch (error) {
      // La subida falló: la mascota no se envía y el archivo queda listo para
      // reintentar. Un fallo posterior pertenece al guardado de la mascota.
      if (error instanceof PetImageUploadError) {
        setImageError(error.message);
      } else {
        setSaveError(
          error instanceof PetsApiError
            ? error.message
            : "No pudimos guardar la mascota. Inténtalo de nuevo.",
        );
      }

      setStage("idle");
      submitting.current = false;
    }
  };

  if (!open) return null;

  const submitLabel =
    stage === "uploading"
      ? "Subiendo imagen…"
      : stage === "saving"
        ? isEditing
          ? "Guardando cambios…"
          : "Guardando…"
        : isEditing
          ? "Guardar cambios"
          : "Guardar";

  return (
    <Modal labelledBy="add-pet-title">
      <div className="my-auto w-full max-w-2xl overflow-hidden rounded-card bg-surface shadow-float">
        <header className="flex items-start justify-between gap-4 border-b border-form-border p-6">
          <div className="flex min-w-0 flex-col gap-1">
            <h2
              id="add-pet-title"
              className="text-form-title font-bold text-primary-500"
            >
              {isEditing ? "Editar Mascota" : "Registrar Nueva Mascota"}
            </h2>
            <p className="text-control-sm text-secondary">
              {isEditing
                ? "Actualiza los datos de tu mascota."
                : "Qué bueno tenerte de vuelta. Tu mascota te espera."}
            </p>
          </div>

          <button
            type="button"
            onClick={handleClose}
            disabled={busy}
            aria-label="Cerrar"
            className="shrink-0 rounded-full p-1.5 text-primary-600 transition-colors hover:bg-surface-muted focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-primary-600 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <X className="size-5" />
          </button>
        </header>

        <form onSubmit={handleSubmit} noValidate>
          <div className="flex flex-col gap-4 p-6">
            <Input
              label="Nombre"
              placeholder="Milo"
              value={form.name}
              onChange={(value) => {
                setForm((current) => ({ ...current, name: value }));
                if (errors.name) {
                  setErrors((current) => ({ ...current, name: undefined }));
                }
              }}
              error={errors.name}
              required
              className={INPUT_CLASSES}
            />

            <Select
              label="Especie"
              options={SPECIES_LABELS}
              value={PET_SPECIES_LABELS[form.species]}
              onChange={handleSpeciesChange}
              required
              className={SELECT_CLASSES}
            />

            <Select
              label="Raza"
              options={breedOptions}
              value={form.breed}
              onChange={(value) =>
                setForm((current) => ({ ...current, breed: value }))
              }
              required
              className={SELECT_CLASSES}
            />

            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              <Input
                label="Edad"
                placeholder="9 años"
                value={form.age}
                onChange={(value) => {
                  setForm((current) => ({
                    ...current,
                    age: value.replace(/\D/g, ""),
                  }));
                  if (errors.age) {
                    setErrors((current) => ({ ...current, age: undefined }));
                  }
                }}
                error={errors.age}
                required
                className={INPUT_CLASSES}
              />

              <Input
                label="Peso"
                placeholder="10 Kg"
                value={form.weight}
                onChange={(value) => {
                  const normalized = value
                    .replace(/,/g, ".")
                    .replace(/[^\d.]/g, "");
                  const [integer, ...decimals] = normalized.split(".");
                  const clean = decimals.length
                    ? `${integer}.${decimals.join("")}`
                    : integer;

                  setForm((current) => ({ ...current, weight: clean }));
                  if (errors.weight) {
                    setErrors((current) => ({
                      ...current,
                      weight: undefined,
                    }));
                  }
                }}
                error={errors.weight}
                required
                className={INPUT_CLASSES}
              />
            </div>

            <p className="text-note text-secondary">
              * Campos obligatorios. Puedes editar estos datos más adelante.
            </p>

            <div className="flex flex-col items-center gap-4 rounded-card border-[1.5px] border-dashed border-form-border-dashed bg-form-surface p-6 text-center md:flex-row md:text-left">
              <span className="flex size-18 shrink-0 items-center justify-center overflow-hidden rounded-chip bg-chip text-primary-500">
                {photoPreview ? (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img
                    src={photoPreview}
                    alt=""
                    className="size-full object-cover"
                  />
                ) : (
                  <Camera className="size-7" aria-hidden="true" />
                )}
              </span>

              <div className="flex min-w-0 flex-1 flex-col items-center gap-2 md:items-start">
                <p className="text-control font-bold text-ink">
                  Fotografía de la mascota
                </p>
                <p
                  role={stage === "uploading" ? "status" : undefined}
                  className="text-support text-secondary"
                >
                  {stage === "uploading"
                    ? "Subiendo imagen…"
                    : photoFile
                      ? "Imagen lista para subir. Puedes cambiarla antes de guardar."
                      : pet?.photoUrl
                        ? "Si no eliges otra imagen, conservamos la actual."
                        : `JPG, PNG o WebP · máximo ${PET_IMAGE_MAX_LABEL}.`}
                </p>

                <input
                  ref={fileInputRef}
                  type="file"
                  accept={PET_IMAGE_ACCEPT}
                  onChange={handleFileChange}
                  disabled={busy}
                  className="hidden"
                  tabIndex={-1}
                />

                <Button
                  type="secondary"
                  label={photoPreview ? "Cambiar imagen" : "Seleccionar imagen"}
                  state={busy ? "disabled" : "default"}
                  onClick={() => fileInputRef.current?.click()}
                  className="mt-1"
                />

                {imageError ? (
                  <p role="alert" className="text-note text-accent">
                    {imageError}
                  </p>
                ) : null}
              </div>
            </div>

            {saveError ? (
              <p role="alert" className="text-note text-accent">
                {saveError}
              </p>
            ) : null}
          </div>

          <footer className="grid grid-cols-1 gap-4 border-t border-form-border p-6 md:grid-cols-2">
            <Button
              type="secondary"
              label="Cancelar"
              state={busy ? "disabled" : "default"}
              onClick={handleClose}
              className="w-full justify-center text-form-cancel"
            />
            <Button
              submit
              label={submitLabel}
              state={busy ? "loading" : "default"}
              className="w-full justify-center"
            />
          </footer>
        </form>
      </div>
    </Modal>
  );
}
