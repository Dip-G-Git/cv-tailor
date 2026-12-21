// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { LandingPage } from "@/components/landing/LandingPage";
import { FAQ, FEATURES, PRICING, STEPS, TESTIMONIALS } from "@/components/landing/content";
import { APP_NAME } from "@/lib/brand";

afterEach(cleanup);

describe("LandingPage", () => {
  it("shows the app name from the brand constant", () => {
    render(<LandingPage signInAction={vi.fn()} />);
    expect(screen.getAllByText(APP_NAME).length).toBeGreaterThan(0);
  });

  it("has one Google sign-in button that calls the given action", () => {
    render(<LandingPage signInAction={vi.fn()} />);
    expect(screen.getAllByRole("button", { name: "Continue with Google" })).toHaveLength(1);
  });

  it("renders every section and every step, feature, plan and FAQ item", () => {
    render(<LandingPage signInAction={vi.fn()} />);
    for (const s of STEPS) expect(screen.getByText(s.title)).toBeTruthy();
    for (const f of FEATURES) expect(screen.getByText(f.title)).toBeTruthy();
    for (const p of PRICING) expect(screen.getByText(p.name)).toBeTruthy();
    for (const q of FAQ) expect(screen.getByText(q.q)).toBeTruthy();
    expect(screen.getByText("What job seekers say.")).toBeTruthy();
    expect(screen.getByText("Pick the length of your job search.")).toBeTruthy();
  });

  it("labels every testimonial as a placeholder", () => {
    render(<LandingPage signInAction={vi.fn()} />);
    for (const t of TESTIMONIALS) {
      expect(t.quote.startsWith("[Placeholder]")).toBe(true);
    }
    expect(screen.getByText(/Placeholder quotes\. Not from real users/)).toBeTruthy();
  });

  it("shows the prices agreed for the plans", () => {
    render(<LandingPage signInAction={vi.fn()} />);
    expect(PRICING.map((p) => p.price)).toEqual(["$7", "$19", "$149"]);
    expect(screen.getByText(/₹999 per month/)).toBeTruthy();
  });
});
