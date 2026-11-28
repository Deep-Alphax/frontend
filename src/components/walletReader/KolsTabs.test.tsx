import { describe, expect, it, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";

import { KolsTabs } from "./KolsTabs";

const pathname = vi.hoisted(() => ({ current: "/wallet-reader" }));
vi.mock("next/navigation", () => ({ usePathname: () => pathname.current }));

describe("KolsTabs", () => {
  it("ordem KOLs · Leaderboard · Deep Ranking, com as rotas certas", () => {
    render(<KolsTabs />);
    const links = within(screen.getByRole("navigation", { name: "KOLs sections" })).getAllByRole("link");
    expect(links.map((l) => l.textContent)).toEqual(["KOLs", "Leaderboard", "Deep Ranking"]);
    expect(links.map((l) => l.getAttribute("href"))).toEqual([
      "/wallet-reader",
      "/wallet-reader/leaderboard",
      "/wallet-reader/ranking",
    ]);
  });

  it("marca a aba do Leaderboard na rota dele", () => {
    pathname.current = "/wallet-reader/leaderboard";
    render(<KolsTabs />);
    expect(screen.getByRole("link", { name: "Leaderboard" })).toHaveAttribute("aria-current", "page");
    expect(screen.getByRole("link", { name: "KOLs" })).not.toHaveAttribute("aria-current");
  });
});
