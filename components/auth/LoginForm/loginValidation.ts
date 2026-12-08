/**
 * Validación local de los campos del Login.
 *
 * Vive fuera del formulario para que `LoginForm` se limite a la interacción.
 * No autentica nada: la credencial real la valida `POST /api/auth/login`.
 */

export interface LoginFieldErrors {
  email?: string;
  password?: string;
}

const EMAIL_MAX_LENGTH = 254;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

/**
 * Validación local de los campos del login. Devuelve un objeto vacío cuando
 * ambos campos son válidos.
 */
export function validateLoginFields({
  email,
  password,
}: {
  email: string;
  password: string;
}): LoginFieldErrors {
  const errors: LoginFieldErrors = {};
  const trimmedEmail = email.trim();

  if (!trimmedEmail) {
    errors.email = "El correo electrónico es obligatorio.";
  } else if (trimmedEmail.length > EMAIL_MAX_LENGTH) {
    errors.email =
      "El correo electrónico no puede superar los 254 caracteres.";
  } else if (!EMAIL_PATTERN.test(trimmedEmail)) {
    errors.email = "Ingresa un correo electrónico válido.";
  }

  if (!password) {
    errors.password = "La contraseña es obligatoria.";
  }

  return errors;
}
