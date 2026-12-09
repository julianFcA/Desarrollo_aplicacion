// @vitest-environment jsdom
import { cleanup, configure, render, screen } from "@testing-library/react";
import "@testing-library/jest-dom/vitest";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

configure({ asyncUtilTimeout: 10000 });
vi.setConfig({ testTimeout: 30000 });

const { getCurrentUser } = vi.hoisted(() => ({
  getCurrentUser: vi.fn(),
}));

vi.mock("@/lib/auth/current-user", () => ({ getCurrentUser }));
vi.mock("@/components/dashboard/DashboardHeader/DashboardHeader", () => ({
  default: ({ name }: { name: string }) => <h1>Hola, {name}</h1>,
}));
vi.mock("@/components/dashboard/DashboardHero/DashboardHero", () => ({
  default: () => <div data-testid="dashboard-hero" />,
}));
vi.mock("@/components/dashboard/DashboardStats/DashboardStats", () => ({
  default: () => <div data-testid="dashboard-stats" />,
}));
vi.mock("@/components/dashboard/MyPets/MyPets", () => ({
  default: () => <div data-testid="dashboard-pets" />,
}));
vi.mock(
  "@/components/dashboard/RecommendedServices/RecommendedServices",
  () => ({ default: () => <div data-testid="recommended-services" /> })
);
vi.mock(
  "@/components/dashboard/UpcomingAppointment/UpcomingAppointment",
  () => ({ default: () => <div data-testid="upcoming-appointment" /> })
);

import DashboardPage from "@/app/(app)/dashboard/page";

describe("DashboardPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it("renders nothing when the session has no current user", async () => {
    getCurrentUser.mockResolvedValue(null);

    const page = await DashboardPage();
    const { container } = render(page);

    expect(container.firstChild).toBeNull();
  });

  it("renders the dashboard sections and the authenticated user's name", async () => {
    getCurrentUser.mockResolvedValue({ name: "Juliana" });

    render(await DashboardPage());

    expect(screen.getByRole("heading", { name: "Hola, Juliana" })).toBeTruthy();
    expect(screen.getByTestId("dashboard-hero")).toBeTruthy();
    expect(screen.getByTestId("dashboard-stats")).toBeTruthy();
    expect(screen.getByTestId("upcoming-appointment")).toBeTruthy();
    expect(screen.getByTestId("recommended-services")).toBeTruthy();
    expect(screen.getByTestId("dashboard-pets")).toBeTruthy();
    expect(getCurrentUser).toHaveBeenCalledOnce();
  });
});
