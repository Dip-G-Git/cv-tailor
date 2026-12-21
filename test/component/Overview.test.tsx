// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { Overview } from "@/components/Overview";
import { type AppRecord, initialSession } from "@/lib/applications";

afterEach(cleanup);

const app = (over: Partial<AppRecord> = {}): AppRecord => ({
  id: "a1",
  label: "Senior Engineer",
  company: "Acme",
  url: "",
  createdAt: 1,
  updatedAt: 1,
  session: initialSession(),
  ...over,
});

const handlers = () => ({
  onOpenCv: vi.fn(),
  onTailor: vi.fn(),
  onNew: vi.fn(),
  onEdit: vi.fn(),
  onRenameCv: vi.fn(),
  onDuplicateCv: vi.fn(),
  onDeleteCv: vi.fn(),
});

describe("Overview (one row per CV)", () => {
  it("shows role, company, CV name and URL fields, and Save is off until something changes", () => {
    const h = handlers();
    render(<Overview apps={[app()]} {...h} />);
    expect((screen.getByLabelText("Role") as HTMLInputElement).value).toBe("Senior Engineer");
    expect((screen.getByLabelText("Company name") as HTMLInputElement).value).toBe("Acme");
    expect(screen.getByLabelText("CV name")).toBeTruthy();
    expect(screen.getByLabelText(/Job application URL/)).toBeTruthy();
    const save = screen.getByRole("button", { name: "Save" }) as HTMLButtonElement;
    expect(save.disabled).toBe(true);
    fireEvent.change(screen.getByLabelText("Company name"), { target: { value: "Globex" } });
    expect(save.disabled).toBe(false);
    fireEvent.click(save);
    expect(h.onEdit).toHaveBeenCalledWith("a1", { label: "Senior Engineer", company: "Globex", url: "" });
  });

  it("renames the CV only when its name changed", () => {
    const h = handlers();
    render(<Overview apps={[app()]} {...h} />);
    fireEvent.change(screen.getByLabelText("CV name"), { target: { value: "Backend v2" } });
    fireEvent.click(screen.getByRole("button", { name: "Save" }));
    expect(h.onRenameCv).toHaveBeenCalledWith("a1", expect.any(String), "Backend v2");
  });

  it("creates, opens, duplicates and deletes CVs from the row", () => {
    const h = handlers();
    render(<Overview apps={[app()]} {...h} />);
    fireEvent.click(screen.getByRole("button", { name: "+ Create CV" }));
    expect(h.onNew).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole("button", { name: "Edit CV" }));
    expect(h.onOpenCv).toHaveBeenCalledWith("a1", expect.any(String));
    fireEvent.click(screen.getByRole("button", { name: "Duplicate" }));
    expect(h.onDuplicateCv).toHaveBeenCalledWith("a1", expect.any(String));
    fireEvent.click(screen.getByRole("button", { name: "Delete CV" }));
    expect(h.onDeleteCv).toHaveBeenCalledWith("a1", expect.any(String));
  });

  it("starts a job-matched CV for the record from its row", () => {
    const h = handlers();
    render(<Overview apps={[app()]} {...h} />);
    fireEvent.click(screen.getByRole("button", { name: "Create job-matched CV" }));
    expect(h.onTailor).toHaveBeenCalledWith("a1");
  });

  it("lists the company, role, CV name and URL fields in that order", () => {
    render(<Overview apps={[app()]} {...handlers()} />);
    const labels = Array.from(document.querySelectorAll("label")).map((l) => l.textContent?.trim() ?? "");
    const order = ["Company name", "Role", "CV name", "Job application URL"].map((name) => labels.findIndex((t) => t.startsWith(name)));
    expect(order.every((i) => i >= 0)).toBe(true);
    expect([...order].sort((a, b) => a - b)).toEqual(order);
  });

  it("shows a row for each CV of a record and notes that the role is shared", () => {
    const session = initialSession();
    const two = { ...session, otherCvs: [{ id: "c2", name: "Frontend CV", history: [], historyIndex: -1, chat: [], warnings: [], scoreAfter: null }] };
    render(<Overview apps={[app({ session: two })]} {...handlers()} />);
    expect(screen.getAllByRole("button", { name: "Edit CV" })).toHaveLength(2);
    expect(screen.getAllByText(/shared by the 2 CVs/)).toHaveLength(2);
  });

  it("shows Apply job as a link only when a URL is saved", () => {
    const { unmount } = render(<Overview apps={[app({ url: "https://jobs.example.com/1" })]} {...handlers()} />);
    expect(screen.getByRole("link", { name: /Apply job/ }).getAttribute("href")).toBe("https://jobs.example.com/1");
    unmount();
    render(<Overview apps={[app()]} {...handlers()} />);
    expect(screen.queryByRole("link", { name: /Apply job/ })).toBeNull();
  });
});
