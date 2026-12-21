// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { LandingPage } from "@/components/landing/LandingPage";
import { FAQ, PRICING, TESTIMONIALS } from "@/components/landing/content";
import { APP_NAME } from "@/lib/brand";

const push = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));

beforeEach(() => {
  sessionStorage.clear();
  localStorage.clear();
  push.mockClear();
  HTMLFormElement.prototype.requestSubmit = vi.fn();
});
afterEach(cleanup);

describe("LandingPage (one screen)", () => {
  it("shows the app name and a Login button at the top right", () => {
    render(<LandingPage signInAction={vi.fn()} />);
    expect(screen.getAllByText(APP_NAME).length).toBeGreaterThan(0);
    expect(screen.getByRole("button", { name: "Login" })).toBeTruthy();
  });

  it("has no login or sign-up form fields", () => {
    render(<LandingPage signInAction={vi.fn()} />);
    expect(screen.queryByLabelText(/email|password/i)).toBeNull();
  });

  it("offers the two start buttons, the URL or description choice and the create button", () => {
    render(<LandingPage signInAction={vi.fn()} />);
    expect(screen.getByRole("button", { name: "Upload CV to match job description" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Create new CV to match job description" })).toBeTruthy();
    expect(screen.getByRole("radio", { name: "Job application URL" })).toBeTruthy();
    expect(screen.getByRole("radio", { name: "Job description" })).toBeTruthy();
    expect((screen.getByRole("button", { name: "Create job-matched CV" }) as HTMLButtonElement).disabled).toBe(true);
  });

  it("hides the job list while it is empty and says so", () => {
    render(<LandingPage signInAction={vi.fn()} />);
    expect(screen.queryByRole("region", { name: "Your jobs" })).toBeNull();
    expect(screen.getByText(/The job list appears here once you add a job/)).toBeTruthy();
  });

  it("shows the product video slot and a marked testimonial", () => {
    render(<LandingPage signInAction={vi.fn()} />);
    expect(screen.getByText(/Product walkthrough · YouTube video/)).toBeTruthy();
    expect(screen.getByText("Placeholder testimonial")).toBeTruthy();
  });

  it("enables the open link and create button once a job URL is typed", () => {
    render(<LandingPage signInAction={vi.fn()} />);
    fireEvent.change(screen.getByRole("textbox", { name: "Job application URL" }), { target: { value: "jobs.example.com/1" } });
    expect(screen.getByRole("link", { name: "Open job application link" }).getAttribute("href")).toBe("https://jobs.example.com/1");
    expect((screen.getByRole("button", { name: "Create job-matched CV" }) as HTMLButtonElement).disabled).toBe(false);
  });

  it("keeps the typed URL and the chosen action, then opens the workspace", () => {
    render(<LandingPage signInAction={vi.fn()} />);
    fireEvent.change(screen.getByRole("textbox", { name: "Job application URL" }), { target: { value: "https://jobs.example.com/9" } });
    fireEvent.click(screen.getByRole("button", { name: "Upload CV to match job description" }));
    expect(JSON.parse(sessionStorage.getItem("cvtailor.pendingAction") ?? "null")).toEqual({
      action: "upload",
      url: "https://jobs.example.com/9",
      jd: "",
    });
    expect(push).toHaveBeenCalledWith("/work");
  });

  it("keeps a pasted job description when the job is described by text", () => {
    render(<LandingPage signInAction={vi.fn()} />);
    fireEvent.click(screen.getByRole("radio", { name: "Job description" }));
    fireEvent.change(screen.getByRole("textbox", { name: "Job description" }), { target: { value: "Backend engineer, Go" } });
    fireEvent.click(screen.getByRole("button", { name: "Create job-matched CV" }));
    expect(JSON.parse(sessionStorage.getItem("cvtailor.pendingAction") ?? "null")).toEqual({
      action: "matched",
      url: "",
      jd: "Backend engineer, Go",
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
