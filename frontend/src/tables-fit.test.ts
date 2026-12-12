// tables-fit.css repeats, once per table and inside a container query, the
// stacked-table rules App.css applies to every table at 640px and below.
// The two copies must say the same thing: this test fails when they drift.
import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";

const src = (f: string) => readFileSync(resolve(process.cwd(), "src", f), "utf-8");

type Rule = { selector: string; decls: string[] };

// Rules (selector + sorted declarations) inside one {...} block body.
function rules(body: string): Rule[] {
  const out: Rule[] = [];
  const re = /([^{}]+)\{([^{}]*)\}/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(body))) {
    // A selector list, with table.data-table.<class> reduced to table.data-table,
    // so a block covering one or several tables compares to App.css's rule.
    const selector = [
      ...new Set(
        m[1]
          .replace(/\/\*[\s\S]*?\*\//g, "")
          .replace(/table\.data-table\.[\w-]+/g, "table.data-table")
          .split(",")
          .map((p) => p.replace(/\s+/g, " ").trim()),
      ),
    ].join(", ");
    const decls = m[2]
      .split(";")
      .map((d) => d.replace(/\s+/g, " ").trim())
      .filter(Boolean)
      .sort();
    out.push({ selector, decls });
  }
  return out;
}

// Body of the at-rule block that starts at `start` (balanced braces).
function blockBody(css: string, start: number): string {
  const open = css.indexOf("{", start);
  let depth = 0;
  for (let i = open; i < css.length; i++) {
    if (css[i] === "{") depth++;
    if (css[i] === "}" && --depth === 0) return css.slice(open + 1, i);
  }
  throw new Error("unbalanced braces");
}

// App.css: the 640px block that stacks every data table.
const app = src("App.css");
const appStart = [...app.matchAll(/@media \(max-width: 640px\)/g)]
  .map((m) => m.index!)
  .find((i) => blockBody(app, i).includes("table.data-table td[data-label]::before"));
const appRules = rules(blockBody(app, appStart!)).filter((r) =>
  r.selector.includes("table.data-table"),
);

// tables-fit.css: one container block per table class.
const fit = src("tables-fit.css");
const fitBlocks = [...fit.matchAll(/@container \(max-width: [\d.]+px\)/g)].map((m) =>
  blockBody(fit, m.index!),
);

describe("tables-fit.css stays in sync with App.css's stacked tables", () => {
  it("finds the App.css block and at least one container block", () => {
    expect(appRules.length).toBeGreaterThan(5);
    expect(fitBlocks.length).toBeGreaterThan(0);
  });

  it.each(fitBlocks.map((b, i) => [i, b] as const))(
    "container block %i matches App.css rule for rule",
    (_i, body) => {
      expect(body).toMatch(/table\.data-table\.[\w-]+/);
      expect(rules(body)).toEqual(appRules);
    },
  );
});
