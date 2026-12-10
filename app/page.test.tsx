import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import Home from "./page";

describe("Home", () => {
  it("見出しにCookShareを表示する", () => {
    render(<Home />);
    expect(screen.getByRole("heading", { name: "CookShare" })).toBeInTheDocument();
  });
});
