// @vitest-environment jsdom
import { AxiosError, AxiosHeaders } from "axios";
import { cleanup, configure, render, screen, waitFor } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import userEvent from "@testing-library/user-event";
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

vi.mock("@/components/auth/AuthCard/AuthCard", () => ({
  default: ({
    title,
    children,
  }: {
    title: string;
    children: React.ReactNode;
  }) => (
    <section>
      <h1>{title}</h1>
      {children}
    </section>
  ),
}));

vi.mock("@/components/auth/AuthDivider/AuthDivider", () => ({
  default: ({ children }: { children: React.ReactNode }) => <hr aria-label={String(children)} />,
}));

vi.mock("@/components/auth/PasswordField/PasswordField", () => ({
  default: ({
    label,
    name,
    value,
    onChange,
    disabled,
    error,
  }: {
    label: string;
    name: string;
    value: string;
    onChange: (value: string) => void;
    disabled?: boolean;
    error?: string;
  }) => (
    <label>
      {label}
      <input
        name={name}
        aria-label={label}
        value={value}
        disabled={disabled}
        onChange={(event) => onChange(event.target.value)}
      />
      {error ? <span role="alert">{error}</span> : null}
    </label>
  ),
}));

vi.mock("@/components/ui/Button", () => ({
  default: ({
    label,
    submit,
    state,
    href,
  }: {
    label: string;
    submit?: boolean;
    state?: string;
    href?: string;
  }) =>
    href ? (
      <a href={href}>{label}</a>
    ) : (
      <button type={submit ? "submit" : "button"} disabled={state === "loading" || state === "disabled"}>
        {label}
      </button>
    ),
}));

vi.mock("@/components/ui/Checkbox", () => ({
  default: ({
    checked,
    onChange,
    children,
    disabled,
  }: {
    checked: boolean;
    onChange: (checked: boolean) => void;
    children: React.ReactNode;
    disabled?: boolean;
  }) => (
    <label>
      <input
        type="checkbox"
        checked={checked}
        disabled={disabled}
        onChange={(event) => onChange(event.target.checked)}
      />
      {children}
    </label>
  ),
}));

vi.mock("@/components/ui/Input", () => ({
  default: ({
    label,
    value,
    onChange,
    disabled,
    error,
  }: {
    label: string;
    value: string;
    onChange: (value: string) => void;
    disabled?: boolean;
    error?: string;
  }) => (
    <label>
      {label}
      <input
        aria-label={label}
        value={value}
        disabled={disabled}
        onChange={(event) => onChange(event.target.value)}
      />
      {error ? <span role="alert">{error}</span> : null}
    </label>
  ),
}));

vi.mock("@/components/icons/mail", () => ({ default: () => null }));

import LoginForm from "@/components/auth/LoginForm/LoginForm";
import RegisterForm from "@/components/auth/RegisterForm/RegisterForm";
import { AuthSubmissionProvider } from "@/components/auth/useAuthSubmission";
import { apiClient } from "@/lib/http-client";

function renderLoginForm() {
  return render(
    <AuthSubmissionProvider>
      <LoginForm />
    </AuthSubmissionProvider>
  );
}

function renderRegisterForm() {
  return render(
    <AuthSubmissionProvider>
      <RegisterForm />
    </AuthSubmissionProvider>
  );
}

function makeError(message: string, status = 401) {
  return new AxiosError(
    "Request failed",
    "ERR_BAD_REQUEST",
    { headers: new AxiosHeaders() },
    undefined,
    {
      data: { error: message },
      status,
      statusText: "Unauthorized",
      headers: new AxiosHeaders(),
      config: { headers: new AxiosHeaders() },
    }
  );
}

describe("LoginForm", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it("renders fields and reports client-side validation errors", async () => {
    const user = userEvent.setup();
    const post = vi.spyOn(apiClient, "post");
    renderLoginForm();

    expect(screen.getByRole("heading", { name: "Iniciar sesión" })).toBeVisible();
    expect(screen.getByLabelText("Correo electrónico")).toBeVisible();
    expect(screen.getByLabelText("Contraseña")).toBeVisible();

    await user.click(screen.getByRole("button", { name: "Ingresar" }));

    expect(screen.getByText("El correo electrónico es obligatorio.")).toBeVisible();
    expect(screen.getByText("La contraseña es obligatoria.")).toBeVisible();
    expect(post).not.toHaveBeenCalled();
  });

  it("submits valid credentials, honors remember-me, and navigates to dashboard", async () => {
    const user = userEvent.setup();
    const post = vi.spyOn(apiClient, "post").mockResolvedValue({ data: {} } as never);
    renderLoginForm();

    await user.type(screen.getByLabelText("Correo electrónico"), "  user@example.com  ");
    await user.type(screen.getByLabelText("Contraseña"), "secure-pass");
    await user.click(screen.getByRole("checkbox"));
    await user.click(screen.getByRole("button", { name: "Ingresar" }));

    await waitFor(() => expect(replace).toHaveBeenCalledWith("/dashboard"));
    expect(refresh).toHaveBeenCalledOnce();
    expect(post).toHaveBeenCalledWith("/api/auth/login", {
      email: "user@example.com",
      password: "secure-pass",
      remember: true,
    });
  });

  it("shows API failures and clears the error after editing", async () => {
    const user = userEvent.setup();
    vi.spyOn(apiClient, "post").mockRejectedValue(makeError("Credenciales incorrectas"));
    renderLoginForm();

    await user.type(screen.getByLabelText("Correo electrónico"), "user@example.com");
    await user.type(screen.getByLabelText("Contraseña"), "wrong-pass");
    await user.click(screen.getByRole("button", { name: "Ingresar" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Credenciales incorrectas"
    );
    await user.type(screen.getByLabelText("Contraseña"), "x");
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  });

  it("disables fields and submit while the request is pending", async () => {
    const user = userEvent.setup();
    let resolveRequest!: (value: { data: object }) => void;
    vi.spyOn(apiClient, "post").mockReturnValue(
      new Promise((resolve) => {
        resolveRequest = resolve;
      }) as never
    );
    renderLoginForm();

    await user.type(screen.getByLabelText("Correo electrónico"), "user@example.com");
    await user.type(screen.getByLabelText("Contraseña"), "secure-pass");
    await user.click(screen.getByRole("button", { name: "Ingresar" }));

    expect(screen.getByLabelText("Correo electrónico")).toBeDisabled();
    expect(screen.getByRole("button", { name: "Ingresar" })).toBeDisabled();
    resolveRequest({ data: {} });
    await waitFor(() => expect(replace).toHaveBeenCalledWith("/dashboard"));
  });

  it("validates password confirmation and terms acceptance before registering", async () => {
    const user = userEvent.setup();
    const post = vi.spyOn(apiClient, "post");
    renderRegisterForm();

    await user.type(screen.getByLabelText("Nombre Completo"), " Ana Pérez ");
    await user.type(screen.getByLabelText("Correo electrónico"), "ana@example.com");
    await user.type(screen.getByLabelText("Contraseña"), "first-pass");
    await user.type(screen.getByLabelText("Confirmar contraseña"), "different");
    await user.click(screen.getByRole("button", { name: "Crear cuenta" }));
    expect(screen.getByRole("alert").textContent).toContain(
      "Las contraseñas no coinciden."
    );
    expect(post).not.toHaveBeenCalled();

    await user.clear(screen.getByLabelText("Confirmar contraseña"));
    await user.type(screen.getByLabelText("Confirmar contraseña"), "first-pass");
    await user.click(screen.getByRole("button", { name: "Crear cuenta" }));
    expect(screen.getByRole("alert").textContent).toContain(
      "Debes aceptar los Términos y Condiciones"
    );
    expect(post).not.toHaveBeenCalled();
  });

  it("registers after acceptance and navigates; server errors remain visible", async () => {
    const user = userEvent.setup();
    const post = vi.spyOn(apiClient, "post").mockResolvedValue({ data: {} } as never);
    renderRegisterForm();

    await user.type(screen.getByLabelText("Nombre Completo"), " Ana Pérez ");
    await user.type(screen.getByLabelText("Correo electrónico"), " ana@example.com ");
    await user.type(screen.getByLabelText("Contraseña"), "secure-pass");
    await user.type(screen.getByLabelText("Confirmar contraseña"), "secure-pass");
    await user.click(screen.getByRole("checkbox"));
    await user.click(screen.getByRole("button", { name: "Crear cuenta" }));

    await waitFor(() => expect(replace).toHaveBeenCalledWith("/dashboard"));
    expect(post).toHaveBeenCalledWith("/api/auth/register", {
      name: "Ana Pérez",
      email: "ana@example.com",
      password: "secure-pass",
    });

    cleanup();
    vi.restoreAllMocks();
    vi.spyOn(apiClient, "post").mockRejectedValue(makeError("Ese correo ya existe", 409));
    renderRegisterForm();
    await user.type(screen.getByLabelText("Nombre Completo"), "Ana Pérez");
    await user.type(screen.getByLabelText("Correo electrónico"), "ana@example.com");
    await user.type(screen.getByLabelText("Contraseña"), "secure-pass");
    await user.type(screen.getByLabelText("Confirmar contraseña"), "secure-pass");
    await user.click(screen.getByRole("checkbox"));
    await user.click(screen.getByRole("button", { name: "Crear cuenta" }));

    await waitFor(() =>
      expect(screen.getByRole("alert").textContent).toContain("Ese correo ya existe")
    );
  });
});
