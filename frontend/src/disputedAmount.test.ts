import { describe, it, expect } from "vitest";
import type { Deduction } from "./types";
import { computeKpis, heroRates } from "./computeKpis";

const row = (amount: number, dispute: object | null) => ({ amount, dispute }) as unknown as Deduction;

describe("disputed dollars", () => {
  it("are what the dispute argues over, where the export has it", () => {
    const ds = [row(100, { outcome: "won", recovered_amount: 20, disputed_amount: 40 }), row(50, null)];
    expect(computeKpis(ds).disputedDollar).toBe(40);
    expect(heroRates(ds)).toEqual({ recoveredOverDisputed: 0.5, recoveredOverClosed: 0.5 });
  });

  it("are the whole deduction where it does not", () => {
    const ds = [row(100, { outcome: "won", recovered_amount: 20 })];
    expect(heroRates(ds)).toEqual({ recoveredOverDisputed: 0.2, recoveredOverClosed: 0.2 });
  });
});
