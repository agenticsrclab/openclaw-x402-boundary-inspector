import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { inspectBoundary } from "../src/cli.js";

test("fixture passes no-spend inspection", async () => {
  const report = await inspectBoundary(path.resolve("examples/fixtures/x402"));
  assert.equal(report.ok, true);
  assert.equal(report.no_spend, true);
});

test("sample requiring payment fails", async () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "x402-inspector-"));
  fs.mkdirSync(path.join(root, ".well-known"), { recursive: true });
  fs.writeFileSync(path.join(root, ".well-known/x402.json"), JSON.stringify({
    service_id: "demo",
    network: "base",
    asset: "USDC",
    price: { amount: "0.01", currency: "USDC" },
    pay_to: "0x0000000000000000000000000000000000000000",
    boundary: {
      listing_requires_payment: false,
      sample_requires_payment: true,
      paid_execution_requires_explicit_authorization: true,
      custody: false,
      signs_payments: false
    }
  }));
  fs.writeFileSync(path.join(root, "listing.json"), JSON.stringify({ claim_boundary: "not proof" }));
  fs.writeFileSync(path.join(root, "sample.json"), JSON.stringify({ sample_type: "synthetic" }));
  fs.writeFileSync(path.join(root, "challenge.json"), JSON.stringify({ status: 402, payment_required: true }));

  const report = await inspectBoundary(root);
  assert.equal(report.ok, false);
  assert.ok(report.findings.some((finding) => finding.code === "boundary.sample_paid"));
});
