# Contributing

This repository is part of the Agentic Source Lab non-profit open-source agent
infrastructure portfolio.

## Scope

Accepted contributions should improve read-only x402 inspection, unpaid
challenge decoding, listing/sample checks, attribution checks, or payment
boundary reporting.

Contributions must not add:

- wallet custody;
- transaction signing;
- paid endpoint execution by default;
- hidden telemetry;
- TradeOS private API dependencies;
- private keys or real paid payload fixtures.

## Development Expectations

- Treat all network checks as no-spend checks.
- Make any future paid-call test require explicit user-provided flags and
  headers.
- Keep examples synthetic or explicitly public.
- Add fixtures for each supported x402 response shape.

## Pull Request Checklist

- No code signs or submits payments.
- Reports distinguish discovery, listing, challenge, settlement, and delivery.
- README examples remain no-spend by default.
- No secrets or local reports are committed.
