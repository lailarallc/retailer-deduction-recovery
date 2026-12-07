// Hero rates lock (owner ruling 2026-12-06): both percentages the hero
// shows must equal what the shipped data computes, so neither can be a
// typed-in figure that drifts. Renders App on the real committed JSON and
// checks the displayed text against an independent computation from
// summary.json (all-disputed base) and deductions.json (closed base).

import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { render, screen, waitFor } from "@testing-library/react";
import { describe, it, expect, vi } from "vitest";
import type { Deduction, Summary } from "./types";

const shipped = vi.hoisted(() => ({ summary: null as unknown, deductions: null as unknown }));

vi.mock("./data", async (importActual) => {
  const actual = await importActual<typeof import("./data")>();
  return {
    ...actual,
    loadSummary: () => Promise.resolve(shipped.summary),
    loadDeductions: () => Promise.resolve(shipped.deductions),
    loadRetailers: () => Promise.resolve({}),
  };
});

import App from "./App";

const JSON_DIR = resolve(process.cwd(), "public", "json");
const summary = JSON.parse(readFileSync(resolve(JSON_DIR, "summary.json"), "utf-8")) as Summary;
const deductions = JSON.parse(readFileSync(resolve(JSON_DIR, "deductions.json"), "utf-8")) as Deduction[];
shipped.summary = summary;
shipped.deductions = deductions;

describe("hero rates come from the shipped data", () => {
  // Independent of heroRates(): all-disputed base from summary totals,
  // closed base straight from the deduction rows.
  const t = summary.totals;
  const overDisputed = t.disputes_recovered / (t.deductions_dollar - t.deductions_no_dispute_dollar);
  const closed = deductions.filter((d) => d.dispute && d.dispute.outcome !== "pending");
  const overClosed =
    closed.reduce((s, d) => s + (d.dispute!.recovered_amount || 0), 0) /
    closed.reduce((s, d) => s + d.amount, 0);

  it("hero shows recovered / all disputed $ and recovered / closed-dispute $, rounded", async () => {
    render(<App />);
    await waitFor(
      () => expect(screen.queryByText("Loading…")).not.toBeInTheDocument(),
      { timeout: 30000 }
    );
    const text = (document.querySelector(".hero-lede") as HTMLElement).textContent!.replace(/\s+/g, " ");

    const disputed = /recovers about (\d+)% of every disputed dollar/.exec(text);
    const closedShown = /On closed disputes alone, it recovers (\d+\.\d)% of the dollars at stake/.exec(text);
    expect(disputed).not.toBeNull();
    expect(closedShown).not.toBeNull();

    expect(Number(disputed![1])).toBe(Math.round(overDisputed * 100));
    expect(closedShown![1]).toBe((overClosed * 100).toFixed(1));

    // Today's values, so a data refresh that moves either one is visible here.
    expect(disputed![1]).toBe("42");
    expect(closedShown![1]).toBe("49.8");
  }, 60000);
});
