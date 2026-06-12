import { inspectBoundary, markdownReport } from "./cli.js";

export async function x402_boundary_inspect({ target } = {}) {
  if (!target) throw new Error("target is required");
  return inspectBoundary(target);
}

export async function x402_boundary_markdown_report({ target } = {}) {
  if (!target) throw new Error("target is required");
  const report = await inspectBoundary(target);
  return {
    ok: report.ok,
    markdown: markdownReport(report)
  };
}
