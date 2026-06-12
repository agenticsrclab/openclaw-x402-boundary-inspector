# Security Policy

Report vulnerabilities privately through GitHub Security Advisories once the
public repository exists. Until then, send a minimal report to
agenticsrclab@gmail.com.

Do not include secrets, wallet keys, private customer payloads, paid data, or
full exploit chains in public issues.

## In Scope

- behavior that submits payment material unexpectedly;
- behavior that leaks headers, keys, or paid responses;
- parser behavior that executes untrusted remote content;
- unsafe defaults around endpoint probing.

## Out of Scope

- requests to bypass x402 payments;
- requests to certify seller trustworthiness;
- vulnerabilities in third-party paid services being inspected.
