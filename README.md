# OpenClaw x402 Boundary Inspector

Proposed public repo:

```text
agenticsrclab/openclaw-x402-boundary-inspector
```

Proposed package/plugin:

```text
@agenticsrclab/openclaw-x402-boundary-inspector
openclaw-x402-boundary-inspector
```

## Purpose

Inspect x402-style paid HTTP resources without spending funds. This helps
builders, agents, and reviewers confirm that listing, sample, plan, and unpaid
challenge flows are safe before any buyer payment is attempted.

## Initial Tools

- `x402_inspect_manifest`
- `x402_list_services`
- `x402_get_listing`
- `x402_get_sample`
- `x402_request_unpaid_challenge`
- `x402_decode_payment_requirement`
- `x402_boundary_report`

## First Milestone

Build a CLI and OpenClaw tool plugin that can:

```bash
x402-boundary-inspector inspect https://example.com --json
```

The report should show:

- catalog/listing/sample availability;
- payment requirement fields;
- no-spend endpoint behavior;
- attribution recommendations;
- safety warnings.

## Non-Goals

- It does not submit payments.
- It does not custody or sign wallet keys.
- It does not certify that a seller is trustworthy.
- It does not require TradeOS services.

## Current CLI

```bash
npm test
node ./bin/x402-boundary-inspector.js inspect ./examples/fixtures/x402 --json
node ./bin/x402-boundary-inspector.js inspect https://example.com --json
```

The MVP supports local x402 fixture folders and public URLs. It only fetches or
reads metadata, listings, samples, and unpaid challenge information. It never
signs payment material or submits a paid call.
