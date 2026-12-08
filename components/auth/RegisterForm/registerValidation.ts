export interface RegisterFieldErrors {
  fullName?: string;
  email?: string;
  password?: string;
  confirmPassword?: string;
}

const NAME_MIN_LENGTH = 2;
const NAME_MAX_LENGTH = 80;
const EMAIL_MAX_LENGTH = 254;
const PASSWORD_MIN_LENGTH = 8;
const PASSWORD_MAX_LENGTH = 72;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

export function validateRegisterFields({
  fullName,
  email,
  password,
  confirmPassword,
}: {
  fullName: string;
  email: string;
  password: string;
  confirmPassword: string;
}): RegisterFieldErrors {
  const errors: RegisterFieldErrors = {};
  const trimmedName = fullName.trim();
  const trimmedEmail = email.trim();

  if (trimmedName.length < NAME_MIN_LENGTH) {
    errors.fullName = "El nombre debe tener al menos 2 caracteres.";
  } else if (trimmedName.length > NAME_MAX_LENGTH) {
    errors.fullName = "El nombre no puede superar los 80 caracteres.";
  }

  if (!trimmedEmail) {
    errors.email = "El correo electrónico es obligatorio.";
  } else if (trimmedEmail.length > EMAIL_MAX_LENGTH) {
    errors.email = "El correo electrónico no puede superar los 254 caracteres.";
  } else if (!EMAIL_PATTERN.test(trimmedEmail)) {
    errors.email = "Ingresa un correo electrónico válido.";
  }

  if (!password) {
    errors.password = "La contraseña es obligatoria.";
  } else if (password.length < PASSWORD_MIN_LENGTH) {
    errors.password = "La contraseña debe tener al menos 8 caracteres.";
  } else if (password.length > PASSWORD_MAX_LENGTH) {
    errors.password = "La contraseña no puede superar los 72 caracteres.";
  }

  if (!confirmPassword) {
    errors.confirmPassword = "Confirma tu contraseña.";
  } else if (password && password !== confirmPassword) {
    errors.confirmPassword = "Las contraseñas no coinciden.";
  }

  return errors;
}
