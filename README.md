# OpenClaw x402 Boundary Inspector

Read-only x402 boundary inspector for catalogs, listings, samples, unpaid
challenges, and no-spend payment safety checks.

## Value Proposition

x402-style services need to be inspectable before an agent spends funds. A
builder, reviewer, or buyer agent should be able to confirm that listing,
sample, plan, and unpaid challenge flows are safe without trusting prose in a
README.

This inspector reads local fixtures or public URLs and reports whether an x402
service appears to keep no-spend and paid paths separate.

## Who Should Use This

Use this tool if you are:

- building an x402-style paid HTTP service;
- reviewing a public marketplace listing pack;
- checking generated x402 fixtures before publish;
- validating that samples and listings do not require payment;
- confirming that paid execution requires explicit authorization.

Do not use this tool to submit payments, sign transactions, custody wallet
keys, or certify seller quality.

## Current Status

Local release candidate implemented and E2E tested.

Public repo target:

```text
agenticsrclab/openclaw-x402-boundary-inspector
```

Package target:

```text
@agenticsrclab/openclaw-x402-boundary-inspector
```

The package has not been published from this local workspace yet. Use the local
source commands below until the public package exists.

## Install

From local source:

```bash
cd /Users/dtle/phoenix/non-profit-opensource/openclaw-x402-boundary-inspector
npm test
node ./bin/x402-boundary-inspector.js inspect ./examples/fixtures/x402 --json
```

After npm publication:

```bash
npm install -g @agenticsrclab/openclaw-x402-boundary-inspector
x402-boundary-inspector inspect ./x402 --json
```

## Quickstart

Inspect the built-in fixture:

```bash
node ./bin/x402-boundary-inspector.js inspect ./examples/fixtures/x402 --json
```

Inspect a generated x402 service:

```bash
tmpdir=$(mktemp -d)

node ../clawhub-agent-artifact-scaffolder/bin/agent-artifact-scaffold.js \
  create x402-service \
  --vertical demo \
  --sku-family public-intel \
  --owner agenticsrclab \
  --output "$tmpdir/demo-public-intel-x402-service"

node ./bin/x402-boundary-inspector.js \
  inspect "$tmpdir/demo-public-intel-x402-service/x402" --json
```

Expected result:

```json
{
  "ok": true,
  "no_spend": true,
  "summary": {
    "errors": 0,
    "warnings": 0,
    "info": 0
  }
}
```

## What It Checks

For local fixtures, the inspector looks for:

```text
.well-known/x402.json
listing.json
sample.json
challenge.json
```

For public URLs, it fetches:

```text
/.well-known/x402.json
listing URL from manifest, or /listing.json
sample URL from manifest, or /sample.json
challenge URL from manifest, or /challenge
```

Checks include:

- required manifest fields such as service ID, network, asset, price, and
  pay-to address;
- no-spend listing and sample boundaries;
- explicit paid execution authorization boundary;
- no custody and no automatic signing declarations;
- listing claim boundary;
- synthetic or safe sample provenance;
- unpaid challenge shape;
- obvious local wallet/signing secret patterns.

## Command Reference

```bash
x402-boundary-inspector inspect <path-or-url> [--json] [--out <reports-dir>]
```

When `--out` is provided, the inspector writes:

```text
x402-boundary-report.json
x402-boundary-report.md
```

Exit code:

- `0`: no errors;
- `1`: at least one error.

## Safety Boundary

The inspector is no-spend by design. It does not:

- sign payment material;
- submit paid calls;
- custody wallet keys;
- bypass payment requirements;
- certify seller trustworthiness;
- prove settlement, delivery, buyers, revenue, or quality;
- require TradeOS services.

## Development

```bash
npm test
node ./bin/x402-boundary-inspector.js inspect ./examples/fixtures/x402 --json
```
