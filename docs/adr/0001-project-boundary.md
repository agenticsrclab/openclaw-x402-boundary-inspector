# ADR-0001: Project Boundary

Date: 2026-06-12

Status: Proposed

## Context

x402-style paid HTTP resources need safer discovery and inspection flows.
Builders and agents should be able to understand catalogs, listings, samples,
and payment challenges without spending funds or trusting a seller's prose.

## Decision

Build `openclaw-x402-boundary-inspector` as a no-spend CLI and OpenClaw tool
plugin that inspects x402 metadata, listing endpoints, sample endpoints, and
unpaid challenge responses.

The project does not custody wallets, sign payments, submit transactions, or
certify commercial trust.

## Public Interfaces

- CLI: `x402-boundary-inspector inspect <base-url> --json`
- Report: `x402-boundary-report.json`
- Future OpenClaw tools for manifest, listing, sample, challenge, and payment
  requirement inspection

## Boundaries

Allowed:

- public catalog and listing fetches;
- sample endpoint checks;
- unpaid `402 Payment Required` challenge requests;
- metadata decoding;
- attribution recommendations.

Not allowed:

- signing payment headers;
- submitting paid requests;
- storing wallet keys;
- proving settlement without caller-provided ledger evidence;
- claiming seller quality or buyer demand.

## Consequences

The inspector gives agents and builders a neutral way to verify payment
boundaries before paid integrations are attempted.
