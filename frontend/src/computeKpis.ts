import type { Deduction } from "./types";

export function computeKpis(ds: Deduction[]) {
  let dollar = 0;
  let recovered = 0;
  let disputedCount = 0;
  let noDisputeCount = 0;
  let noDisputeDollar = 0;
  let laborHours = 0;
  for (const d of ds) {
    dollar += d.amount;
    if (d.dispute) {
      disputedCount++;
      recovered += d.dispute.recovered_amount || 0;
      laborHours += d.dispute.labor_hours || 0;
    } else {
      noDisputeCount++;
      noDisputeDollar += d.amount;
    }
  }
  return {
    count: ds.length,
    dollar,
    recovered,
    disputedCount,
    noDisputeCount,
    noDisputeDollar,
    laborHours,
  };
}

// The two recovery rates the hero states, each on its own base (dollars):
//   recoveredOverDisputed = recovered / all disputed dollars, open and closed
//   recoveredOverClosed   = recovered on closed disputes / dollars in closed
//                           disputes (pending excluded)
export function heroRates(ds: Deduction[]) {
  const k = computeKpis(ds);
  let closedDollar = 0;
  let closedRecovered = 0;
  for (const d of ds) {
    if (d.dispute && d.dispute.outcome !== "pending") {
      closedDollar += d.amount;
      closedRecovered += d.dispute.recovered_amount || 0;
    }
  }
  return {
    recoveredOverDisputed: k.recovered / (k.dollar - k.noDisputeDollar),
    recoveredOverClosed: closedRecovered / closedDollar,
  };
}
