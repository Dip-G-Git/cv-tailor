// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { Button, Card, ErrorBox, Field, Input } from "@/components/ui";

afterEach(cleanup);

describe("Button", () => {
  it("renders a button of type 'button' so it never submits a form by accident", () => {
    render(<Button>Save</Button>);
    expect(screen.getByRole("button", { name: "Save" }).getAttribute("type")).toBe("button");
  });

  it("calls onClick when clicked", () => {
    const onClick = vi.fn();
    render(<Button onClick={onClick}>Go</Button>);
    fireEvent.click(screen.getByRole("button", { name: "Go" }));
    expect(onClick).toHaveBeenCalledTimes(1);
  });

  it("does not fire when disabled", () => {
    const onClick = vi.fn();
    render(<Button disabled onClick={onClick}>Go</Button>);
    fireEvent.click(screen.getByRole("button", { name: "Go" }));
    expect(onClick).not.toHaveBeenCalled();
  });

  it("uses the primary style by default and the danger style on request", () => {
    const { unmount } = render(<Button>Primary</Button>);
    expect(screen.getByRole("button").className).toContain("bg-gradient-to-b");
    unmount();

    render(<Button variant="danger">Delete</Button>);
    expect(screen.getByRole("button").className).toContain("text-red-600");
  });

  it("adds extra class names", () => {
    render(<Button className="w-full">Wide</Button>);
    expect(screen.getByRole("button").className).toContain("w-full");
  });
});

describe("Field and Input", () => {
  it("labels an input so it can be found by its label", () => {
    render(
      <Field label="Job title">
        <Input placeholder="e.g. Engineer" />
      </Field>,
    );
    const input = screen.getByLabelText("Job title") as HTMLInputElement;
    expect(input.tagName).toBe("INPUT");
    expect(input.placeholder).toBe("e.g. Engineer");
  });
});

describe("ErrorBox", () => {
  it("renders nothing without a message", () => {
    const { container } = render(<ErrorBox message={null} />);
    expect(container.innerHTML).toBe("");
  });

  it("shows the message", () => {
    render(<ErrorBox message="Something broke" />);
    expect(screen.getByText("Something broke")).toBeTruthy();
  });
});

describe("Card", () => {
  it("shows its title, its actions and its content", () => {
    render(
      <Card title="Profile" actions={<button>Edit</button>}>
        <p>Body text</p>
      </Card>,
    );
    expect(screen.getByRole("heading", { name: "Profile" })).toBeTruthy();
    expect(screen.getByRole("button", { name: "Edit" })).toBeTruthy();
    expect(screen.getByText("Body text")).toBeTruthy();
  });
});
