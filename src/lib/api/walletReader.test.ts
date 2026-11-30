import { beforeEach, describe, expect, it, vi } from "vitest";

import { api } from "@/lib/api/client";
import { exportKolBackup, getKolIndex } from "@/lib/api/walletReader";

vi.mock("@/lib/api/client", () => ({ api: { get: vi.fn() } }));

const get = vi.mocked(api.get);

/** Parâmetros de query da última chamada. */
const lastParams = () => get.mock.calls.at(-1)![1]!.params as Record<string, unknown>;

/**
 * Contrato da consulta `GET /kols` com os filtros do radar: `risks` viaja como
 * lista separada por vírgula, `view` ganha `researched` e `sort` ganha `pnl` e
 * `winRate`. Vazio some da query — é o que mantém a URL igual à de antes para
 * quem não usa os filtros novos.
 */
describe("getKolIndex — filtros do radar", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    get.mockResolvedValue({ data: {} });
  });

  it("manda `risks` como csv, `view=researched` e `sort=pnl`", async () => {
    await getKolIndex({ risks: ["high", "unrated"], view: "researched", sort: "pnl" });

    expect(get).toHaveBeenCalledWith("/api/v1/wallet-reader/kols", expect.anything());
    expect(lastParams()).toMatchObject({
      risks: "high,unrated",
      view: "researched",
      sort: "pnl",
    });
  });

  it("aceita a ordenação por taxa de acerto", async () => {
    await getKolIndex({ sort: "winRate" });
    expect(lastParams().sort).toBe("winRate");
  });

  it("sem filtro de risco, `risks` não entra na query", async () => {
    await getKolIndex({ risks: [], view: "all" });
    expect(lastParams().risks).toBeUndefined();
    expect(lastParams().view).toBeUndefined();

    await getKolIndex({});
    expect(lastParams().risks).toBeUndefined();
  });

  it("o export leva o mesmo recorte de risco da tela", async () => {
    await exportKolBackup({ risks: ["low"], view: "researched", sort: "winRate" });

    expect(get).toHaveBeenCalledWith("/api/v1/wallet-reader/kols/backup", expect.anything());
    expect(lastParams()).toMatchObject({ risks: "low", view: "researched", sort: "winRate" });
  });
});
