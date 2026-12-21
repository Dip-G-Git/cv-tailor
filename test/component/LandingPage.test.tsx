// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { LandingPage } from "@/components/landing/LandingPage";
import { FAQ, PRICING, TESTIMONIALS } from "@/components/landing/content";
import { APP_NAME } from "@/lib/brand";

beforeEach(() => {
  sessionStorage.clear();
  // jsdom does not submit forms; the row actions call requestSubmit to start Google sign-in.
  HTMLFormElement.prototype.requestSubmit = vi.fn();
});
afterEach(cleanup);

describe("LandingPage (one screen)", () => {
  it("shows the app name and a Google log in button at the top right", () => {
    render(<LandingPage signInAction={vi.fn()} />);
    expect(screen.getAllByText(APP_NAME).length).toBeGreaterThan(0);
    expect(screen.getByRole("button", { name: "Log in with Google" })).toBeTruthy();
  });

  it("has no login or sign-up form fields", () => {
    render(<LandingPage signInAction={vi.fn()} />);
    expect(screen.queryByLabelText(/email|password/i)).toBeNull();
  });

  it("shows the centre table with an empty row of actions", () => {
    render(<LandingPage signInAction={vi.fn()} />);
    expect(screen.getByRole("button", { name: "Upload my CV to match job description" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Create new CV" })).toBeTruthy();
    expect((screen.getByRole("button", { name: "Apply for job" }) as HTMLButtonElement).disabled).toBe(true);
    expect((screen.getByRole("button", { name: "Word" }) as HTMLButtonElement).disabled).toBe(true);
  });

  it("enables Apply and the open link once a job URL is typed", () => {
    render(<LandingPage signInAction={vi.fn()} />);
    fireEvent.change(screen.getByLabelText("Job application URL"), { target: { value: "jobs.example.com/1" } });
    expect((screen.getByRole("button", { name: "Apply for job" }) as HTMLButtonElement).disabled).toBe(false);
    expect(screen.getByRole("link", { name: "Open job application link" }).getAttribute("href")).toBe("https://jobs.example.com/1");
  });

  it("keeps the typed URL and the chosen action for after sign-in", () => {
    render(<LandingPage signInAction={vi.fn()} />);
    fireEvent.change(screen.getByLabelText("Job application URL"), { target: { value: "https://jobs.example.com/9" } });
    fireEvent.click(screen.getByRole("button", { name: "Upload my CV to match job description" }));
    expect(HTMLFormElement.prototype.requestSubmit).toHaveBeenCalled();
    expect(JSON.parse(sessionStorage.getItem("cvtailor.pendingAction") ?? "null")).toEqual({
      action: "upload",
      url: "https://jobs.example.com/9",
    });
  });

  it("puts pricing, testimonials and FAQ in dialogs with their content", () => {
    render(<LandingPage signInAction={vi.fn()} />);
    expect(screen.getByRole("button", { name: "Pricing" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Testimonials" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "FAQ" })).toBeTruthy();
    expect(PRICING.map((p) => p.price)).toEqual(["$7", "$19", "$149"]);
    expect(screen.getByText(/₹999 per month/)).toBeTruthy();
    for (const q of FAQ) expect(screen.getByText(q.q)).toBeTruthy();
    for (const t of TESTIMONIALS) expect(t.quote.startsWith("[Placeholder]")).toBe(true);
    expect(screen.getByText(/Placeholder quotes\. Not from real users/)).toBeTruthy();
  });
});
