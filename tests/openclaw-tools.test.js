import test from "node:test";
import assert from "node:assert/strict";
import path from "node:path";
import { x402_boundary_inspect, x402_boundary_markdown_report } from "../src/openclaw-tools.js";

test("OpenClaw adapter inspects x402 fixture", async () => {
  const report = await x402_boundary_inspect({ target: path.resolve("examples/fixtures/x402") });
  assert.equal(report.ok, true);
});

test("OpenClaw adapter returns markdown", async () => {
  const result = await x402_boundary_markdown_report({ target: path.resolve("examples/fixtures/x402") });
  assert.equal(result.ok, true);
  assert.match(result.markdown, /x402 Boundary Report/);
});
