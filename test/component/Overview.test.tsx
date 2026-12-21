// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { Overview } from "@/components/Overview";
import { type AppRecord, initialSession } from "@/lib/applications";

afterEach(cleanup);

const app = (over: Partial<AppRecord> = {}): AppRecord => ({
  id: "a1",
  label: "Senior Engineer",
  url: "",
  createdAt: 1,
  updatedAt: 1,
  session: initialSession(),
  ...over,
});

const handlers = () => ({ onOpen: vi.fn(), onNew: vi.fn(), onDelete: vi.fn(), onEdit: vi.fn() });

describe("Overview (one row per CV)", () => {
  it("shows the three editable fields and Save is off until something changes", () => {
    const h = handlers();
    render(<Overview apps={[app()]} {...h} />);
    expect((screen.getByLabelText("Role name") as HTMLInputElement).value).toBe("Senior Engineer");
    expect(screen.getByLabelText("CV name")).toBeTruthy();
    expect(screen.getByLabelText(/Job application URL/)).toBeTruthy();
    const save = screen.getByRole("button", { name: "Save" });
    expect((save as HTMLButtonElement).disabled).toBe(true);
    fireEvent.change(screen.getByLabelText("Role name"), { target: { value: "Staff Engineer" } });
    expect((save as HTMLButtonElement).disabled).toBe(false);
    fireEvent.click(save);
    expect(h.onEdit).toHaveBeenCalledWith("a1", { label: "Staff Engineer", cvName: "", url: "" });
  });

  it("opens the create page and the editor from the row", () => {
    const h = handlers();
    render(<Overview apps={[app()]} {...h} />);
    fireEvent.click(screen.getByRole("button", { name: "+ Create CV" }));
    expect(h.onNew).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole("button", { name: "Edit CV" }));
    expect(h.onOpen).toHaveBeenCalledWith("a1");
  });

  it("shows Apply for job as a link only when a URL is saved", () => {
    const { unmount } = render(<Overview apps={[app({ url: "https://jobs.example.com/1" })]} {...handlers()} />);
    expect(screen.getByRole("link", { name: /Apply for job/ }).getAttribute("href")).toBe("https://jobs.example.com/1");
    unmount();
    render(<Overview apps={[app()]} {...handlers()} />);
    expect(screen.queryByRole("link", { name: /Apply for job/ })).toBeNull();
  });
});
