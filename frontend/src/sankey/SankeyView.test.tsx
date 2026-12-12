import { describe, it, expect, vi } from "vitest";
import { render, fireEvent } from "@testing-library/react";
import type { Deduction } from "../types";
import SankeyView from "./SankeyView";
import { buildSankeyData } from "./domain";
import { formatDollars } from "../data";

function makeDeduction(overrides: Partial<Deduction> = {}): Deduction {
  return {
    deduction_id: "DED-001",
    deduction_type: "short_ship",
    amount: 100,
    deduction_date: "2025-06-15",
    dispute_deadline: "2026-09-15",
    is_post_audit: false,
    remittance_id: null,
    retailer: { id: "R1", name: "Walmart", channel_type: "national" },
    code: null,
    order: null,
    pack_record: {
      label_scannable: true,
      pack_verification: "digital_log",
      evidence_format: "digital",
      units_picked: 100,
      units_packed: 100,
    },
    shipment: null,
    dispute: null,
    post_audit: null,
    ...overrides,
  };
}

const deductions = [
  makeDeduction({ deduction_id: "D1", amount: 500 }),
  makeDeduction({ deduction_id: "D2", amount: 1200, deduction_type: "pricing" }),
  makeDeduction({ deduction_id: "D3", amount: 300, deduction_type: "slotting" }),
];

describe("SankeyView phone version", () => {
  it("lists every node and every band with its dollars", () => {
    const { container } = render(
      <SankeyView deductions={deductions} selection={null} onSelect={() => {}} />
    );
    const phone = container.querySelector(".sankey-phone")!;
    expect(phone).toBeInTheDocument();
    const { nodes, links } = buildSankeyData(
      deductions.filter((d) => d.deduction_type !== "slotting")
    );
    const nodeButtons = phone.querySelectorAll(".sankey-phone-node");
    const flowButtons = phone.querySelectorAll(".sankey-phone-flow");
    expect(nodeButtons).toHaveLength(nodes.length);
    expect(flowButtons).toHaveLength(links.length);
    const flowText = [...flowButtons].map((b) => b.textContent);
    for (const l of links) {
      const target = nodes.find((n) => n.id === l.target)!;
      expect(flowText).toContain(`→ ${target.label}${formatDollars(l.value)}`);
    }
  });

  it("selects the same node and band as the SVG", () => {
    const onSelect = vi.fn();
    const { container } = render(
      <SankeyView deductions={deductions} selection={null} onSelect={onSelect} />
    );
    const phone = container.querySelector(".sankey-phone")!;
    fireEvent.click(phone.querySelector(".sankey-phone-node")!);
    expect(onSelect).toHaveBeenLastCalledWith(
      expect.objectContaining({ kind: "node" })
    );
    fireEvent.click(phone.querySelector(".sankey-phone-flow")!);
    expect(onSelect).toHaveBeenLastCalledWith(
      expect.objectContaining({ kind: "link" })
    );
  });
});
